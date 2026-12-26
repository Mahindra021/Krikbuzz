import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Award } from 'lucide-react';
import { api } from '../services/api.js';
import {
  hydrateMatchDetail,
  readCachedScorecard,
  setChatMessages,
  setLeaderboard,
  setMatchError,
  setMatchLoading,
} from '../features/matches/matchSlice.js';
import ScoreboardHeader from '../components/match/ScoreboardHeader.jsx';
import RecentBallsStrip from '../components/match/RecentBallsStrip.jsx';
import CommentaryFeed from '../components/match/CommentaryFeed.jsx';
import ScorecardPanel from '../components/match/ScorecardPanel.jsx';
import MatchPulsePanel from '../components/match/MatchPulsePanel.jsx';
import PredictionPanel from '../components/predictions/PredictionPanel.jsx';
import FanChatPanel from '../components/chat/FanChatPanel.jsx';
import AskMatchPanel from '../components/ai/AskMatchPanel.jsx';

const TABS = [
  { id: 'live', label: 'Live' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'commentary', label: 'Commentary' },
  { id: 'predictions', label: 'Predictions' },
  { id: 'fanzone', label: 'Fan Zone' },
  { id: 'ask', label: 'Ask the Match' },
];

export default function MatchCentrePage() {
  const { id = 'demo' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'live';
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'live',
  );

  const dispatch = useDispatch();
  const {
    activeMatch,
    scoreboard,
    analytics,
    balls,
    inningsSummaries,
    suggestedQuestions,
    leaderboard,
    loading,
    error,
  } = useSelector((state) => state.match);

  const fetchAll = useCallback(async () => {
    dispatch(setMatchLoading(true));
    dispatch(setMatchError(null));
    try {
      const [detailRes, chatRes, lbRes] = await Promise.all([
        api.get(`/matches/${encodeURIComponent(id)}`),
        api.get(`/matches/${encodeURIComponent(id)}/chat`),
        api.get(`/matches/${encodeURIComponent(id)}/leaderboard`),
      ]);
      dispatch(hydrateMatchDetail(detailRes.data));
      dispatch(setChatMessages(chatRes.data?.messages || []));
      dispatch(setLeaderboard(lbRes.data?.leaderboard || []));
    } catch (err) {
      const cached = readCachedScorecard();
      if (cached?.data && id === 'demo') {
        dispatch(hydrateMatchDetail({ ...cached.data, isOfflineSnapshot: true }));
      } else {
        const message =
          err?.response?.data?.error ||
          'Cannot reach the Krikbuzz Live backend. Ensure the server is running and try again.';
        dispatch(setMatchError(message));
      }
    } finally {
      dispatch(setMatchLoading(false));
    }
  }, [dispatch, id]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const refreshHandler = () => {
      api
        .get(`/matches/${encodeURIComponent(id)}`)
        .then((res) => dispatch(hydrateMatchDetail(res.data)))
        .catch(() => {});
    };
    window.addEventListener('krikbuzz:refresh-match', refreshHandler);
    return () => window.removeEventListener('krikbuzz:refresh-match', refreshHandler);
  }, [dispatch, id]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === 'live' ? {} : { tab: tabId });
  };

  if (loading && !scoreboard) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="h-44 bg-surface border border-line rounded-lg animate-pulse" />
        <div className="h-12 bg-surface border border-line rounded-lg animate-pulse" />
        <div className="h-96 bg-surface border border-line rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error && !scoreboard) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <div role="alert" className="bg-surface border border-red-200 rounded-lg p-8 space-y-3">
          <h1 className="font-display font-bold text-lg text-ink">Unable to load match</h1>
          <p className="text-sm text-ink-muted">{error}</p>
          <button
            type="button"
            onClick={fetchAll}
            className="px-4 py-2 rounded-md bg-pitch text-white text-sm font-semibold hover:bg-pitch-deep"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!scoreboard) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <div className="bg-surface border border-line rounded-lg p-8 space-y-3">
          <h1 className="font-display font-bold text-lg text-ink">No match data available</h1>
          <p className="text-sm text-ink-muted">
            The backend responded without scoreboard data for this match.
          </p>
          <button
            type="button"
            onClick={fetchAll}
            className="px-4 py-2 rounded-md bg-pitch text-white text-sm font-semibold hover:bg-pitch-deep"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
      <ScoreboardHeader scoreboard={scoreboard} />
      <RecentBallsStrip balls={balls} />

      {inningsSummaries.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {inningsSummaries.map((sum) => (
            <div
              key={`${sum.cycleId}-${sum.innings}`}
              className="bg-surface border border-line rounded-lg p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-accent" aria-hidden="true" />
                  <span className="font-display font-bold text-xs uppercase tracking-wide text-pitch-deep">
                    Innings {sum.innings} Summary · {sum.battingTeam?.shortName} {sum.totalRuns}/
                    {sum.wickets}
                  </span>
                </div>
                <span className="text-[10px] text-ink-muted uppercase">
                  {sum.status === 'ai' ? 'AI summary' : 'Verified summary'}
                </span>
              </div>
              <ul className="space-y-1 text-xs text-ink list-disc list-inside">
                {(sum.highlights || []).map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div
        role="tablist"
        aria-label="Match centre sections"
        className="flex items-center gap-1 overflow-x-auto border-b border-line bg-surface rounded-t-lg px-2 pt-2"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleTabChange(tab.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                active
                  ? 'border-pitch text-pitch-deep'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-4">
            <CommentaryFeed balls={balls} compact />
            <MatchPulsePanel analytics={analytics} />
          </div>
          <div className="lg:col-span-4 space-y-4">
            <PredictionPanel matchId={id} scoreboard={scoreboard} />
            <FanChatPanel matchId={id} />
            <AskMatchPanel matchId={id} suggestedQuestions={suggestedQuestions} />
          </div>
        </div>
      )}

      {activeTab === 'scorecard' && <ScorecardPanel match={activeMatch} />}
      {activeTab === 'commentary' && <CommentaryFeed balls={balls} />}
      {activeTab === 'predictions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5">
            <PredictionPanel matchId={id} scoreboard={scoreboard} />
          </div>
          <div className="lg:col-span-7 bg-surface border border-line rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-line">
              <h2 className="font-display font-bold text-sm text-ink">Leaderboard Preview</h2>
            </div>
            {leaderboard.length === 0 ? (
              <p className="p-6 text-xs text-ink-muted text-center">
                Rankings appear once the first predicted over completes.
              </p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-[11px] uppercase text-ink-muted border-b border-line">
                  <tr>
                    <th className="py-2 px-4">Rank</th>
                    <th className="py-2 px-4">Fan</th>
                    <th className="py-2 px-4 text-right">Pts</th>
                    <th className="py-2 px-4 text-right">Acc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {leaderboard.slice(0, 10).map((row) => (
                    <tr key={row.userId}>
                      <td className="py-2 px-4 font-bold tabular-nums">#{row.rank}</td>
                      <td className="py-2 px-4 font-medium">{row.name}</td>
                      <td className="py-2 px-4 text-right font-bold text-pitch-deep tabular-nums">
                        {row.totalPoints}
                      </td>
                      <td className="py-2 px-4 text-right text-ink-muted tabular-nums">
                        {row.accuracy}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
      {activeTab === 'fanzone' && (
        <div className="max-w-3xl">
          <FanChatPanel matchId={id} />
        </div>
      )}
      {activeTab === 'ask' && (
        <div className="max-w-3xl">
          <AskMatchPanel matchId={id} suggestedQuestions={suggestedQuestions} />
        </div>
      )}
    </div>
  );
}
