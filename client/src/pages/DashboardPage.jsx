import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Radio,
  Trophy,
  Target,
  MessageSquare,
  Sparkles,
  Flame,
  ArrowRight,
  TrendingUp,
  Award,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../services/api.js';
import { setLeaderboard, setMatches } from '../features/matches/matchSlice.js';
import PredictionPanel from '../components/predictions/PredictionPanel.jsx';
import TeamCrest from '../components/common/TeamCrest.jsx';
import { getFirstName, getTeamIdentity } from '../utils/teamIdentity.js';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { scoreboard, matches, leaderboard } = useSelector((state) => state.match);
  const [predData, setPredData] = useState({
    predictions: [],
    stats: null,
    pointsProgression: [],
  });
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const [matchRes, predRes, lbRes] = await Promise.all([
        api.get('/matches'),
        api.get('/matches/demo/predictions/me'),
        api.get('/matches/demo/leaderboard'),
      ]);
      if (Array.isArray(matchRes.data?.matches)) dispatch(setMatches(matchRes.data.matches));
      if (Array.isArray(lbRes.data?.leaderboard)) dispatch(setLeaderboard(lbRes.data.leaderboard));
      setPredData(predRes.data);
    } catch {
      // handled gracefully with empty states
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const demoMatch = matches.find((m) => m.id === 'demo') || matches[0];
  const liveSb = scoreboard || demoMatch?.scoreboard;
  const stats = predData.stats || {
    totalPoints: 0,
    totalSubmitted: 0,
    settledCount: 0,
    correctCount: 0,
    partialCount: 0,
    missCount: 0,
    accuracy: 0,
    partialSuccessRate: 0,
    currentStreak: 0,
    bestStreak: 0,
  };
  const myEntry = user ? leaderboard.find((r) => r.userId === user.id) : null;
  const battingId = liveSb ? getTeamIdentity(liveSb.battingTeam) : null;

  const outcomeTotal = Math.max(1, stats.correctCount + stats.partialCount + stats.missCount);

  const milestones = [
    {
      id: 'first-pick',
      label: 'First Prediction',
      detail: 'Lock 1 over prediction',
      unlocked: stats.totalSubmitted >= 1,
    },
    {
      id: 'first-exact',
      label: 'Bullseye (10 pts)',
      detail: 'Hit an exact run bucket',
      unlocked: stats.correctCount >= 1,
    },
    {
      id: 'streak-3',
      label: 'Hat-Trick Streak',
      detail: '3 exact hits in a row',
      unlocked: stats.bestStreak >= 3,
    },
    {
      id: 'pts-25',
      label: '25+ Points Club',
      detail: 'Score 25 total points',
      unlocked: stats.totalPoints >= 25,
    },
    {
      id: 'pts-50',
      label: '50+ Points Club',
      detail: 'Score 50 total points',
      unlocked: stats.totalPoints >= 50,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Personalized welcome band */}
      <section className="broadcast-grid text-white rounded-xl border border-navy-line shadow-broadcast p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold/20 text-gold font-bold uppercase tracking-wider">
              Fan Hub
            </span>
            {myEntry && (
              <span className="text-slate-300 tabular-nums">
                Rank <strong className="text-white">#{myEntry.rank}</strong> on live board
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
            Welcome back, <span className="text-gold">{getFirstName(user?.name)}</span>
          </h1>
          <p className="text-sm text-slate-300 max-w-xl">
            {stats.settledCount > 0
              ? `You have ${stats.totalPoints} points across ${stats.settledCount} settled over${stats.settledCount === 1 ? '' : 's'}. Lock your next pick before the over begins.`
              : 'Jump into the live match and submit your first over prediction to appear on the leaderboard.'}
          </p>
        </div>

        {liveSb && (
          <Link
            to="/match/demo"
            className="bg-navy-deep/80 hover:bg-navy-deep border border-white/15 rounded-xl p-4 flex items-center gap-4 shrink-0 transition-colors"
          >
            <TeamCrest team={liveSb.battingTeam} size={42} />
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-live animate-pulse" />
                Live · {battingId?.shortName}
              </div>
              <div className="font-display-num text-3xl font-extrabold text-white leading-none mt-0.5">
                {liveSb.score}/{liveSb.wickets}
                <span className="text-sm font-sans font-normal text-slate-400 ml-1.5">
                  ({liveSb.displayOvers})
                </span>
              </div>
              <div className="text-[11px] text-gold font-semibold mt-1 inline-flex items-center gap-1">
                Open Match Centre <ArrowRight className="w-3 h-3" />
              </div>
            </div>
          </Link>
        )}
      </section>

      {/* Cohesive performance summary strip (replaces repetitive standalone cards) */}
      <section
        aria-label="Your performance summary"
        className="bg-surface border border-line rounded-xl shadow-card grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-line overflow-hidden"
      >
        <div className="p-4 sm:p-5">
          <div className="text-xs font-semibold text-ink-muted">Total Points</div>
          <div className="font-display-num text-4xl font-extrabold text-stadium mt-0.5 leading-none">
            {stats.totalPoints}
          </div>
          <div className="text-[11px] text-ink-muted mt-1 tabular-nums">
            {stats.settledCount} settled · {stats.totalSubmitted} locked
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-semibold text-ink-muted">Live Rank</div>
          <div className="font-display-num text-4xl font-extrabold text-navy mt-0.5 leading-none">
            {myEntry ? `#${myEntry.rank}` : '—'}
          </div>
          <div className="text-[11px] text-ink-muted mt-1">
            {leaderboard.length > 0 ? `of ${leaderboard.length} fans` : 'Unranked yet'}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-semibold text-ink-muted">Exact Accuracy</div>
          <div className="font-display-num text-4xl font-extrabold text-navy mt-0.5 leading-none">
            {stats.accuracy}%
          </div>
          <div className="text-[11px] text-ink-muted mt-1 tabular-nums">
            {stats.correctCount} exact (10 pts)
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-semibold text-ink-muted">Any-Point Rate</div>
          <div className="font-display-num text-4xl font-extrabold text-electric mt-0.5 leading-none">
            {stats.partialSuccessRate}%
          </div>
          <div className="text-[11px] text-ink-muted mt-1 tabular-nums">
            {stats.partialCount} adjacent (3 pts)
          </div>
        </div>

        <div className="col-span-2 lg:col-span-1 p-4 sm:p-5">
          <div className="flex items-center gap-1 text-xs font-semibold text-ink-muted">
            <Flame className="w-3.5 h-3.5 text-gold-deep" />
            Current Streak
          </div>
          <div className="font-display-num text-4xl font-extrabold text-gold-deep mt-0.5 leading-none">
            {stats.currentStreak}
          </div>
          <div className="text-[11px] text-ink-muted mt-1 tabular-nums">
            Best streak: {stats.bestStreak}
          </div>
        </div>
      </section>

      {/* Prediction Opportunity + Personal Performance Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5">
          <PredictionPanel
            matchId="demo"
            scoreboard={liveSb}
            onPredictionSaved={loadDashboard}
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-surface border border-line rounded-xl p-5 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-stadium" />
                <h2 className="font-display text-lg font-bold uppercase text-navy">
                  Points Progression
                </h2>
              </div>
              <span className="text-[11px] text-ink-muted">Cumulative settled points</span>
            </div>

            {predData.pointsProgression?.length >= 2 ? (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={predData.pointsProgression}
                    margin={{ top: 6, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="ptsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#087F5B" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#087F5B" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5B6B7F' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5B6B7F' }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativePoints"
                      name="Total Points"
                      stroke="#087F5B"
                      strokeWidth={2.5}
                      fill="url(#ptsFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="bg-canvas rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center space-y-1.5">
                <p className="text-xs font-bold text-navy">
                  {stats.settledCount === 0
                    ? 'Make 2 settled predictions to unlock your points curve'
                    : '1 more settled prediction unlocks your points curve'}
                </p>
                <p className="text-[11px] text-ink-muted">
                  Lock your upcoming over pick on the left and points settle automatically once the
                  over completes.
                </p>
              </div>
            )}
          </div>

          {/* Derived Prediction Milestones */}
          <div className="bg-surface border border-line rounded-xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-gold-deep" aria-hidden="true" />
                <h3 className="font-display text-base font-bold uppercase text-navy">
                  Milestones
                </h3>
              </div>
              <span className="text-[11px] text-ink-muted tabular-nums">
                {milestones.filter((m) => m.unlocked).length}/{milestones.length} earned
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg border px-3 py-2.5 flex items-center gap-2.5 ${
                    m.unlocked
                      ? 'bg-stadium-soft/55 border-emerald-200 text-navy'
                      : 'bg-canvas border-line text-ink-muted opacity-75'
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      m.unlocked ? 'text-stadium' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{m.label}</div>
                    <div className="text-[10px] truncate">{m.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-line rounded-xl p-5 shadow-card space-y-3">
            <h3 className="font-display text-base font-bold uppercase text-navy">
              Prediction Outcome Breakdown
            </h3>
            {stats.settledCount === 0 ? (
              <p className="text-xs text-ink-muted">
                Your exact, adjacent, and missed prediction split will appear once your first over
                settles.
              </p>
            ) : (
              <>
                <div className="h-3.5 rounded-full overflow-hidden flex bg-slate-100">
                  <div
                    className="bg-stadium h-full"
                    style={{ width: `${(stats.correctCount / outcomeTotal) * 100}%` }}
                    title={`Exact: ${stats.correctCount}`}
                  />
                  <div
                    className="bg-gold h-full"
                    style={{ width: `${(stats.partialCount / outcomeTotal) * 100}%` }}
                    title={`Adjacent: ${stats.partialCount}`}
                  />
                  <div
                    className="bg-slate-300 h-full"
                    style={{ width: `${(stats.missCount / outcomeTotal) * 100}%` }}
                    title={`Miss: ${stats.missCount}`}
                  />
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-stadium" />
                    Exact (10 pts): <strong>{stats.correctCount}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-gold" />
                    Adjacent (3 pts): <strong>{stats.partialCount}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-slate-300" />
                    Missed (0 pts): <strong>{stats.missCount}</strong>
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { to: '/match/demo', icon: Radio, label: 'Watch Live Match', sub: 'Scoreboard & feed', tone: 'text-stadium' },
          { to: '/leaderboard', icon: Trophy, label: 'View Leaderboard', sub: 'Full fan rankings', tone: 'text-gold-deep' },
          { to: '/match/demo?tab=fanzone', icon: MessageSquare, label: 'Join Fan Chat', sub: 'Moderated live chat', tone: 'text-electric' },
          { to: '/match/demo?tab=ask', icon: Sparkles, label: 'Ask the Match', sub: 'Grounded AI answers', tone: 'text-navy' },
        ].map(({ to, icon: Icon, label, sub, tone }) => (
          <Link
            key={to}
            to={to}
            className="bg-surface border border-line rounded-xl p-4 shadow-card hover:border-stadium/50 transition-colors flex items-center gap-3"
          >
            <Icon className={`w-5 h-5 shrink-0 ${tone}`} aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-ink truncate">{label}</div>
              <div className="text-[11px] text-ink-muted truncate">{sub}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent predictions table */}
      <section className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-stadium" />
            <h2 className="font-display text-lg font-bold uppercase text-navy">
              My Recent Predictions
            </h2>
          </div>
          <Link to="/profile" className="text-xs font-semibold text-electric hover:underline">
            Full history →
          </Link>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-ink-muted">Loading your predictions…</div>
        ) : predData.predictions.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-muted">
            No predictions yet. Use the Predict Next Over panel above to start scoring points.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-canvas text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
                <tr>
                  <th className="py-2.5 px-5 font-semibold">Over</th>
                  <th className="py-2.5 px-4 font-semibold">Your Pick</th>
                  <th className="py-2.5 px-4 font-semibold">Actual Runs</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-5 text-right font-semibold">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                {predData.predictions.slice(0, 10).map((p) => (
                  <tr key={p._id} className="hover:bg-canvas/60">
                    <td className="py-2.5 px-5 font-semibold text-navy">
                      Inn {p.innings} · Over {p.over}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-canvas border border-line text-xs font-bold text-ink">
                        {p.bucket} runs
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-ink-muted">
                      {p.status === 'settled'
                        ? `${p.actualRuns} runs (${p.actualBucket})`
                        : p.status === 'void'
                          ? 'Incomplete over'
                          : 'Waiting'}
                    </td>
                    <td className="py-2.5 px-4">
                      {p.status === 'settled' ? (
                        <span
                          className={`text-xs font-bold ${
                            p.points === 10
                              ? 'text-stadium'
                              : p.points === 3
                                ? 'text-gold-deep'
                                : 'text-ink-muted'
                          }`}
                        >
                          {p.points === 10 ? 'Exact' : p.points === 3 ? 'Adjacent' : 'Missed'}
                        </span>
                      ) : p.status === 'void' ? (
                        <span className="text-xs text-ink-muted">Void</span>
                      ) : (
                        <span className="text-xs font-semibold text-electric">Pending</span>
                      )}
                    </td>
                    <td className="py-2.5 px-5 text-right font-display-num text-lg font-extrabold text-stadium">
                      {p.status === 'settled' ? `+${p.points}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
