import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Award, Radio, ClipboardList, MessageSquareText, Target, Users, Sparkles, BarChart3, ArrowRight } from 'lucide-react';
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
import Avatar from '../components/common/Avatar.jsx';

const TABS = [
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'scorecard', label: 'Scorecard', icon: ClipboardList },
  { id: 'commentary', label: 'Commentary', icon: MessageSquareText },
  { id: 'predictions', label: 'Predictions', icon: Target },
  { id: 'fanzone', label: 'Fan Zone', icon: Users },
  { id: 'ask', label: 'Ask the Match', icon: Sparkles },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
];

export default function MatchCentrePage() {
  const { id = 'demo' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get('tab') || 'live';
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === paramTab) ? paramTab : 'live',
  );

  useEffect(() => {
    const nextTab = searchParams.get('tab') || 'live';
    if (TABS.some((t) => t.id === nextTab)) {
      setActiveTab(nextTab);
    }
  }, [searchParams]);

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
        <div className="h-52 bg-navy/10 border border-line rounded-xl animate-pulse" />
        <div className="h-14 bg-surface border border-line rounded-xl animate-pulse" />
        <div className="h-96 bg-surface border border-line rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error && !scoreboard) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <div role="alert" className="bg-surface border border-red-200 rounded-xl p-8 space-y-3 shadow-card">
          <h1 className="font-display text-2xl font-bold uppercase text-navy">
            Unable to load match
          </h1>
          <p className="text-sm text-ink-muted">{error}</p>
          <button
            type="button"
            onClick={fetchAll}
            className="px-5 py-2.5 rounded-lg bg-stadium text-white text-sm font-bold hover:bg-stadium-deep"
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
        <div className="bg-surface border border-line rounded-xl p-8 space-y-3 shadow-card">
          <h1 className="font-display text-2xl font-bold uppercase text-navy">
            No match data available
          </h1>
          <p className="text-sm text-ink-muted">
            The backend responded without scoreboard data for this match.
          </p>
          <button
            type="button"
            onClick={fetchAll}
            className="px-5 py-2.5 rounded-lg bg-stadium text-white text-sm font-bold hover:bg-stadium-deep"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const latestBall = balls[0] || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
      <ScoreboardHeader scoreboard={scoreboard} latestBall={latestBall} />
      <RecentBallsStrip balls={balls} />

      {inningsSummaries.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {inningsSummaries.map((sum) => (
            <div
              key={`${sum.cycleId}-${sum.innings}`}
              className="bg-surface border border-line rounded-xl p-4 shadow-card"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-gold-deep" aria-hidden="true" />
                  <span className="font-display text-sm font-bold uppercase tracking-wide text-navy">
                    Innings {sum.innings} Summary · {sum.battingTeam?.shortName} {sum.totalRuns}/
                    {sum.wickets}
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase text-ink-muted">
                  {sum.status === 'ai' ? 'AI Summary' : 'Verified'}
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

      {/* Sticky Match Centre Navigation */}
      <div
        role="tablist"
        aria-label="Match centre sections"
        className="sticky top-16 z-30 flex items-center gap-1 overflow-x-auto subtle-scrollbar bg-surface border border-line rounded-xl px-2 py-1.5 shadow-card"
      >
        {TABS.map(({ id: tabId, label, icon: Icon }) => {
          const active = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleTabChange(tabId)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-navy text-white shadow-sm'
                  : 'text-ink-muted hover:text-navy hover:bg-canvas'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-gold' : ''}`} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Overview — balanced 12-col with sticky sidebar */}
      {activeTab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <CommentaryFeed balls={balls} compact />
            <div className="space-y-2">
              <MatchPulsePanel analytics={analytics} compact />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleTabChange('insights')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-electric hover:underline"
                >
                  Open full Worm Chart, Phase Breakdown &amp; Replay
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-[128px] space-y-5">
            <PredictionPanel matchId={id} scoreboard={scoreboard} />
            <FanChatPanel matchId={id} />
            <div className="bg-navy text-white rounded-xl p-4 border border-navy-line flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-gold inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Ask the Match
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Instant grounded answers from live match data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleTabChange('ask')}
                className="px-3 py-1.5 rounded-md bg-gold text-navy text-xs font-bold hover:bg-amber-300 shrink-0 active:scale-[0.98] transition-all"
              >
                Ask AI
              </button>
            </div>
          </aside>
        </div>
      )}

      {activeTab === 'scorecard' && <ScorecardPanel match={activeMatch} scoreboard={scoreboard} />}

      {activeTab === 'commentary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8">
            <CommentaryFeed balls={balls} />
          </div>
          <aside className="lg:col-span-4 lg:sticky lg:top-[128px] space-y-4">
            <div className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
              <div className="px-4 py-3 bg-navy text-white text-xs font-bold uppercase tracking-wider">
                Live Context
              </div>
              <div className="p-4 space-y-3 text-xs">
                {scoreboard.currentBatter && (
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-navy">
                      {scoreboard.currentBatter.name}*
                    </span>
                    <span className="font-bold tabular-nums text-stadium">
                      {scoreboard.currentBatter.runs} ({scoreboard.currentBatter.balls})
                    </span>
                  </div>
                )}
                {scoreboard.nonStriker && (
                  <div className="flex items-center justify-between text-ink-muted">
                    <span>{scoreboard.nonStriker.name}</span>
                    <span className="tabular-nums">
                      {scoreboard.nonStriker.runs} ({scoreboard.nonStriker.balls})
                    </span>
                  </div>
                )}
                {scoreboard.currentBowler && (
                  <div className="pt-2.5 border-t border-line flex items-center justify-between">
                    <span className="font-semibold text-navy">
                      {scoreboard.currentBowler.name}
                    </span>
                    <span className="tabular-nums font-bold text-live">
                      {scoreboard.currentBowler.wickets}/{scoreboard.currentBowler.runsConceded}{' '}
                      <span className="text-ink-muted font-normal">
                        ({scoreboard.currentBowler.overs})
                      </span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {analytics?.moments?.length > 0 && (
              <div className="bg-surface border border-line rounded-xl shadow-card p-4 space-y-2.5">
                <h3 className="font-display text-base font-bold text-navy">Key Moments</h3>
                <ul className="divide-y divide-line text-xs">
                  {analytics.moments.slice(0, 6).map((m) => (
                    <li key={`${m.type}-${m.seq}`} className="py-2 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-navy truncate">{m.title}</p>
                        <p className="text-ink-muted truncate">{m.detail}</p>
                      </div>
                      <span className="shrink-0 font-bold text-ink-muted tabular-nums">
                        {m.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}

      {activeTab === 'predictions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5">
            <PredictionPanel matchId={id} scoreboard={scoreboard} />
          </div>
          <div className="lg:col-span-7 bg-surface border border-line rounded-xl shadow-card overflow-hidden">
            <div className="px-5 py-3.5 bg-canvas border-b border-line flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase text-navy">
                Leaderboard Preview
              </h2>
              <Link to="/leaderboard" className="text-xs font-bold text-electric hover:underline">
                Full board →
              </Link>
            </div>
            {leaderboard.length === 0 ? (
              <p className="p-8 text-xs text-ink-muted text-center">
                Rankings appear once the first predicted over completes.
              </p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-[11px] uppercase text-ink-muted border-b border-line">
                  <tr>
                    <th className="py-2.5 px-5">Rank</th>
                    <th className="py-2.5 px-4">Fan</th>
                    <th className="py-2.5 px-4 text-right">Pts</th>
                    <th className="py-2.5 px-5 text-right">Acc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {leaderboard.slice(0, 10).map((row) => (
                    <tr key={row.userId} className="hover:bg-canvas/60">
                      <td className="py-2.5 px-5 font-display-num text-lg font-extrabold text-navy">
                        #{row.rank}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <Avatar name={row.name} size="sm" highlight={row.rank === 1} />
                          <span className="font-semibold text-navy">{row.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-display-num text-lg font-extrabold text-stadium tabular-nums">
                        {row.totalPoints}
                      </td>
                      <td className="py-2.5 px-5 text-right text-ink-muted tabular-nums">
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8">
            <FanChatPanel matchId={id} tall />
          </div>
          <aside className="lg:col-span-4 lg:sticky lg:top-[128px] space-y-4">
            <div className="bg-surface border border-line rounded-xl shadow-card p-4 space-y-3">
              <h3 className="font-display text-base font-bold text-navy">Community Guidelines</h3>
              <ul className="space-y-2 text-xs text-ink-muted leading-relaxed">
                <li>• Cheer loudly, critique plays fairly, and enjoy healthy cricket banter.</li>
                <li>• Harassment, hate speech, threats, and abuse are blocked automatically (HTTP 422).</li>
                <li>• Limit: 5 messages per rolling 10-second window (HTTP 429).</li>
                <li>• Emails are never shown publicly in chat.</li>
              </ul>
            </div>

            {analytics?.moments?.length > 0 && (
              <div className="bg-surface border border-line rounded-xl shadow-card p-4 space-y-2.5">
                <h3 className="font-display text-base font-bold text-navy">Trending Moments</h3>
                <ul className="divide-y divide-line text-xs">
                  {analytics.moments.slice(0, 5).map((m) => (
                    <li key={`${m.type}-${m.seq}`} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-semibold text-navy truncate">{m.title}</span>
                      <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                        {m.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}

      {activeTab === 'ask' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8">
            <AskMatchPanel matchId={id} suggestedQuestions={suggestedQuestions} tall />
          </div>
          <aside className="lg:col-span-4 lg:sticky lg:top-[128px] space-y-4">
            <div className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
              <div className="px-4 py-3 bg-navy text-white text-xs font-bold uppercase tracking-wider">
                Live Grounded Facts
              </div>
              <div className="p-4 space-y-3 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Top Scorer</span>
                  <span className="font-bold text-navy">
                    {analytics?.topScorer
                      ? `${analytics.topScorer.name} (${analytics.topScorer.runs})`
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Best Bowler</span>
                  <span className="font-bold text-navy">
                    {analytics?.bestBowler
                      ? `${analytics.bestBowler.name} (${analytics.bestBowler.wickets}/${analytics.bestBowler.runsConceded})`
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Boundaries</span>
                  <span className="font-bold text-stadium">
                    {analytics?.boundaries?.fours || 0}×4 · {analytics?.boundaries?.sixes || 0}×6
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Current Run Rate</span>
                  <span className="font-bold text-navy">
                    {Number(scoreboard?.runRate || 0).toFixed(2)}
                  </span>
                </div>
                {scoreboard?.requiredRunRate !== null && (
                  <div className="flex items-center justify-between">
                    <span className="text-ink-muted">Required Run Rate</span>
                    <span className="font-bold text-gold-deep">
                      {Number(scoreboard.requiredRunRate).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-line">
                  <span className="text-ink-muted">Snapshot Seq</span>
                  <span className="font-semibold text-electric">#{scoreboard?.lastSeq || 0}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {activeTab === 'insights' && <MatchPulsePanel analytics={analytics} />}
    </div>
  );
}
