import { createSlice } from '@reduxjs/toolkit';

const SCORECARD_CACHE_KEY = 'krikbuzz_cached_scorecard';

function saveCachedScorecard(payload) {
  try {
    localStorage.setItem(
      SCORECARD_CACHE_KEY,
      JSON.stringify({ savedAt: new Date().toISOString(), data: payload }),
    );
  } catch {
    // Ignore storage quota errors.
  }
}

export function readCachedScorecard() {
  try {
    const raw = localStorage.getItem(SCORECARD_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const matchSlice = createSlice({
  name: 'match',
  initialState: {
    matches: [],
    activeMatch: null,
    scoreboard: null,
    analytics: null,
    balls: [],
    inningsSummaries: [],
    suggestedQuestions: [],
    leaderboard: [],
    chatMessages: [],
    lastSeq: 0,
    connectionStatus: 'connecting',
    recoveredCount: 0,
    lastUpdatedAt: null,
    isOfflineSnapshot: false,
    loading: false,
    error: null,
  },
  reducers: {
    setMatches(state, action) {
      state.matches = action.payload;
    },
    setMatchLoading(state, action) {
      state.loading = action.payload;
    },
    setMatchError(state, action) {
      state.error = action.payload;
    },
    hydrateMatchDetail(state, action) {
      const { match, scoreboard, analytics, recentBalls, inningsSummaries, suggestedQuestions } =
        action.payload;
      state.activeMatch = match;
      state.scoreboard = scoreboard;
      state.analytics = analytics;
      state.balls = recentBalls || [];
      state.inningsSummaries = inningsSummaries || [];
      state.suggestedQuestions = suggestedQuestions || [];
      state.lastSeq = Math.max(state.lastSeq, scoreboard?.lastSeq || 0);
      state.lastUpdatedAt = new Date().toISOString();
      state.isOfflineSnapshot = Boolean(action.payload.isOfflineSnapshot);
      state.error = null;
      if (!action.payload.isOfflineSnapshot) {
        saveCachedScorecard({
          match,
          scoreboard,
          analytics,
          recentBalls,
          inningsSummaries,
          suggestedQuestions,
        });
      }
    },
    applyBallEvent(state, action) {
      const ball = action.payload;
      if (!ball || !Number.isFinite(ball.seq)) return;

      // Deduplicate by monotonic sequence number.
      const exists = state.balls.some((b) => b.seq === ball.seq);
      if (!exists) {
        state.balls = [ball, ...state.balls].sort((a, b) => b.seq - a.seq).slice(0, 80);
      }

      if (ball.seq >= state.lastSeq) {
        state.lastSeq = ball.seq;
        if (ball.scoreSnapshot) {
          state.scoreboard = ball.scoreSnapshot;
        }
        state.lastUpdatedAt = new Date().toISOString();
        state.isOfflineSnapshot = false;
      }
    },
    applyCommentaryUpdate(state, action) {
      const { seq, commentary, commentaryStatus, commentaryProvider } = action.payload;
      const idx = state.balls.findIndex((b) => b.seq === seq);
      if (idx !== -1) {
        state.balls[idx] = {
          ...state.balls[idx],
          commentary,
          commentaryStatus,
          commentaryProvider,
        };
      }
    },
    setLeaderboard(state, action) {
      state.leaderboard = action.payload || [];
    },
    setChatMessages(state, action) {
      state.chatMessages = action.payload || [];
    },
    addChatMessage(state, action) {
      const msg = action.payload;
      if (!msg?.id) return;
      if (!state.chatMessages.some((m) => m.id === msg.id)) {
        state.chatMessages = [...state.chatMessages, msg].slice(-100);
      }
    },
    addInningsSummary(state, action) {
      const summary = action.payload;
      if (!summary) return;
      const exists = state.inningsSummaries.some(
        (s) => s.cycleId === summary.cycleId && s.innings === summary.innings,
      );
      if (!exists) {
        state.inningsSummaries = [...state.inningsSummaries, summary];
      }
    },
    setConnectionStatus(state, action) {
      state.connectionStatus = action.payload;
    },
    setRecoveredCount(state, action) {
      state.recoveredCount = action.payload;
    },
    resetMatchStream(state) {
      state.lastSeq = 0;
      state.recoveredCount = 0;
    },
  },
});

export const {
  setMatches,
  setMatchLoading,
  setMatchError,
  hydrateMatchDetail,
  applyBallEvent,
  applyCommentaryUpdate,
  setLeaderboard,
  setChatMessages,
  addChatMessage,
  addInningsSummary,
  setConnectionStatus,
  setRecoveredCount,
  resetMatchStream,
} = matchSlice.actions;

export default matchSlice.reducer;
