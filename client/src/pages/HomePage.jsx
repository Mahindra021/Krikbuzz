import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  Radio,
  Target,
  MessageSquare,
  Sparkles,
  Trophy,
  RefreshCw,
  AlertCircle,
  BarChart3,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { setMatches, setLeaderboard } from '../features/matches/matchSlice.js';
import RecentBallsStrip from '../components/match/RecentBallsStrip.jsx';
import TeamCrest from '../components/common/TeamCrest.jsx';
import StadiumArtwork from '../components/common/StadiumArtwork.jsx';
import Avatar from '../components/common/Avatar.jsx';
import { getTeamIdentity } from '../utils/teamIdentity.js';

export default function HomePage() {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { matches, scoreboard, balls, leaderboard } = useSelector((state) => state.match);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchHomeData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [matchRes, lbRes] = await Promise.all([
        api.get('/matches'),
        api.get('/matches/demo/leaderboard').catch(() => ({ data: { leaderboard: [] } })),
      ]);
      if (Array.isArray(matchRes.data?.matches)) {
        dispatch(setMatches(matchRes.data.matches));
      }
      if (Array.isArray(lbRes.data?.leaderboard)) {
        dispatch(setLeaderboard(lbRes.data.leaderboard));
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Unable to reach the Krikbuzz Live backend. Ensure the server is running and try again.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    fetchHomeData();
  }, [fetchHomeData]);

  const demoMatch = matches.find((m) => m.id === 'demo') || matches[0];
  const displayScoreboard = scoreboard || demoMatch?.scoreboard;
  const previousMatches = demoMatch?.previousMatches || [];
  const battingId = displayScoreboard ? getTeamIdentity(displayScoreboard.battingTeam) : null;
  const bowlingId = displayScoreboard ? getTeamIdentity(displayScoreboard.bowlingTeam) : null;
  const topFans = leaderboard.slice(0, 5);

  return (
    <div className="space-y-12 pb-6">
      {/* Broadcast Hero */}
      <section className="relative broadcast-grid text-white overflow-hidden border-b border-navy-line">
        <StadiumArtwork className="absolute inset-0 w-full h-full opacity-55" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-gold tracking-wide uppercase">
              <span className="w-2 h-2 rounded-full bg-live animate-pulse" aria-hidden="true" />
              Always-Live Simulated T20 Centre
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold uppercase tracking-tight leading-[0.98] text-white">
              Every Ball. Every Battle.{' '}
              <span className="text-gold">Every Prediction.</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Follow ball-by-ball simulated T20 cricket over native WebSockets, predict upcoming
              overs before they lock, chat safely with AI moderation, and ask grounded statistical
              questions straight from live match data.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/match/demo"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-stadium text-white text-sm font-bold hover:bg-stadium-deep active:scale-[0.98] transition-all shadow-sm"
              >
                <Radio className="w-4 h-4" aria-hidden="true" />
                <span>Watch Live Match</span>
              </Link>
              <Link
                to={isAuthenticated ? '/dashboard' : '/signup'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-gold text-navy text-sm font-bold hover:bg-amber-300 active:scale-[0.98] transition-all"
              >
                <span>{isAuthenticated ? 'Open Fan Hub' : 'Enter Prediction Arena'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Embedded live match preview card */}
          <div className="lg:col-span-5">
            {!displayScoreboard && error ? (
              <div
                role="alert"
                className="bg-navy-deep/85 border border-red-400/40 rounded-xl p-6 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-display font-bold text-lg text-white uppercase">
                      Live match feed is currently unreachable
                    </h2>
                    <p className="text-xs text-slate-300 mt-1">{error}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={fetchHomeData}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-gold text-navy text-xs font-bold hover:bg-amber-300 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>{loading ? 'Retrying…' : 'Retry'}</span>
                </button>
              </div>
            ) : !displayScoreboard && !loading ? (
              <div className="bg-navy-deep/80 border border-white/15 rounded-xl p-6 text-center space-y-3">
                <p className="text-sm text-slate-200">No live match data available yet.</p>
                <button
                  type="button"
                  onClick={fetchHomeData}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white/10 text-white text-xs font-semibold hover:bg-white/15"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>
            ) : !displayScoreboard ? (
              <div className="bg-navy-deep/75 border border-white/10 rounded-xl p-6 animate-pulse space-y-4">
                <div className="h-3.5 w-32 bg-white/15 rounded" />
                <div className="h-12 w-44 bg-white/20 rounded" />
                <div className="h-4 w-60 bg-white/10 rounded" />
              </div>
            ) : (
              <div className="bg-navy-deep/80 border border-white/15 rounded-xl overflow-hidden shadow-broadcast">
                <div
                  className="h-1 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${battingId.primary} 0%, ${battingId.primary} 50%, ${bowlingId.primary} 50%, ${bowlingId.primary} 100%)`,
                  }}
                />
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-live animate-pulse" />
                      {displayScoreboard.status === 'completed' ? 'Result' : 'Live Now · T20'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {displayScoreboard.venue}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <TeamCrest team={displayScoreboard.battingTeam} size={46} />
                      <div className="min-w-0">
                        <div className="font-display text-lg font-bold uppercase text-white truncate">
                          {battingId.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          vs {bowlingId.name} · Inn {displayScoreboard.currentInnings}/2
                        </div>
                      </div>
                    </div>
                    <TeamCrest team={displayScoreboard.bowlingTeam} size={34} className="opacity-85" />
                  </div>

                  <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-white/10">
                    <div>
                      <span className="font-display-num text-5xl font-extrabold text-white leading-none">
                        {displayScoreboard.score}/{displayScoreboard.wickets}
                      </span>
                      <span className="font-display-num text-lg text-slate-300 ml-2">
                        ({displayScoreboard.displayOvers})
                      </span>
                    </div>
                    <div className="text-right text-xs tabular-nums">
                      <div className="text-slate-400">CRR</div>
                      <div className="font-bold text-gold text-sm">
                        {Number(displayScoreboard.runRate || 0).toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {displayScoreboard.currentInnings === 2 &&
                    displayScoreboard.runsRequired !== null &&
                    displayScoreboard.status !== 'completed' && (
                      <p className="text-xs font-semibold text-gold tabular-nums">
                        Need {displayScoreboard.runsRequired} off {displayScoreboard.remainingBalls}{' '}
                        balls (Target {displayScoreboard.target})
                      </p>
                    )}

                  {displayScoreboard.result && (
                    <p className="text-xs font-bold text-gold">{displayScoreboard.result}</p>
                  )}

                  <Link
                    to="/match/demo"
                    className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Enter Match Centre</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Live Delivery Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 relative z-10">
        <RecentBallsStrip balls={balls} />
      </div>

      {/* How to Play */}
      <section id="how-to-play" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-stadium mb-1">
              Over Prediction League
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-navy">
              How to Play
            </h2>
          </div>
          <span className="text-xs text-ink-muted">Free to play · Zero real-money wagering</span>
        </div>

        <div className="relative bg-surface border border-line rounded-2xl p-6 sm:p-8 shadow-card">
          <div
            className="hidden md:block absolute top-[52px] left-24 right-24 h-0.5 bg-gradient-to-r from-navy/25 via-stadium/40 to-gold/60"
            aria-hidden="true"
          />
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-7">
            {[
              {
                step: '01',
                icon: Radio,
                accent: 'bg-navy text-gold ring-4 ring-surface',
                title: 'Watch the Live Match',
                desc: 'Follow real-time T20 overs, wickets, run rates, and momentum swings streamed instantaneously over WebSockets.',
              },
              {
                step: '02',
                icon: Target,
                accent: 'bg-stadium text-white ring-4 ring-surface',
                title: 'Predict the Next Over',
                desc: 'Pick 0–5, 6–10, or 11+ total runs before the first ball of the upcoming over begins. Locks are strictly enforced server-side.',
              },
              {
                step: '03',
                icon: Trophy,
                accent: 'bg-gold text-navy ring-4 ring-surface',
                title: 'Earn Points & Climb',
                desc: 'Exact bucket earns 10 points, adjacent earns 3, non-adjacent earns 0. Standings settle live after every completed over.',
              },
            ].map(({ step, icon: Icon, accent, title, desc }) => (
              <div key={step} className="space-y-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`w-11 h-11 rounded-xl inline-flex items-center justify-center shrink-0 ${accent}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="font-display-num text-sm font-extrabold tracking-wider text-ink-muted">
                    STEP {step}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-navy">{title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Discovery + Live Leaderboard Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-electric mb-1">
              Built for Cricket Fans
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-navy">
              More Than a Scoreboard
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/match/demo?tab=ask"
              className="sm:col-span-2 bg-navy text-white rounded-xl p-6 border border-navy-line hover:border-gold/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold">
                  <Sparkles className="w-3.5 h-3.5" />
                  Ask the Match AI
                </span>
                <h3 className="font-display text-2xl font-bold uppercase">
                  Grounded Cricket Intelligence
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md">
                  Ask who leads scoring, best bowling figures, partnership totals, or chase targets
                  — backed strictly by persisted match statistics.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-gold shrink-0">
                Ask now <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            <Link
              to="/match/demo?tab=insights"
              className="bg-surface border border-line rounded-xl p-5 shadow-card hover:border-electric/50 transition-colors space-y-2"
            >
              <BarChart3 className="w-5 h-5 text-electric" />
              <h3 className="font-display text-lg font-bold uppercase text-navy">
                Momentum &amp; Worm Charts
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                Explore phase breakdowns (Powerplay, Middle, Death), over-by-over scoring bursts,
                and historical replay.
              </p>
            </Link>

            <Link
              to="/match/demo?tab=fanzone"
              className="bg-surface border border-line rounded-xl p-5 shadow-card hover:border-stadium/50 transition-colors space-y-2"
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-stadium" />
                <ShieldCheck className="w-4 h-4 text-win" />
              </div>
              <h3 className="font-display text-lg font-bold uppercase text-navy">
                Moderated Fan Zone
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                Real-time match reactions protected by server rate limiting and AI-powered abuse
                moderation.
              </p>
            </Link>
          </div>
        </div>

        {/* Live Leaderboard preview */}
        <div className="lg:col-span-5 bg-surface border border-line rounded-xl shadow-card overflow-hidden">
          <div className="px-5 py-4 bg-navy text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-gold" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold uppercase tracking-wide">
                Top Predictors
              </h2>
            </div>
            <Link
              to="/leaderboard"
              className="text-xs font-semibold text-gold hover:underline inline-flex items-center gap-1"
            >
              Full board <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {topFans.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-navy">No ranked fans yet</p>
              <p className="text-xs text-ink-muted">
                Be the first to lock an over prediction and claim the #1 spot on the leaderboard.
              </p>
              <Link
                to={isAuthenticated ? '/match/demo?tab=predictions' : '/signup'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-stadium text-white text-xs font-bold hover:bg-stadium-deep"
              >
                {isAuthenticated ? 'Make a Prediction' : 'Join & Predict'}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {topFans.map((fan) => (
                <li key={fan.userId} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 text-center font-display-num text-lg font-extrabold ${
                        fan.rank === 1
                          ? 'text-gold-deep'
                          : fan.rank === 2
                            ? 'text-slate-500'
                            : fan.rank === 3
                              ? 'text-amber-700'
                              : 'text-ink-muted'
                      }`}
                    >
                      #{fan.rank}
                    </span>
                    <Avatar name={fan.name} size="sm" highlight={fan.rank === 1} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{fan.name}</p>
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {fan.correctPredictions} exact · {fan.accuracy}% accuracy
                      </p>
                    </div>
                  </div>
                  <span className="font-display-num text-xl font-extrabold text-stadium tabular-nums shrink-0">
                    {fan.totalPoints}
                    <span className="text-[10px] font-sans font-semibold text-ink-muted ml-1">
                      pts
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Recent Completed Simulated Matches */}
      {previousMatches.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-1">
              Archive
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-navy">
              Recent Simulated Results
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {previousMatches.slice(0, 4).map((pm) => (
              <div
                key={pm.cycleId}
                className="bg-surface border border-line rounded-xl p-5 shadow-card space-y-3"
              >
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span className="font-semibold uppercase tracking-wider text-stadium">
                    Completed · Simulated T20
                  </span>
                  <span className="truncate max-w-[180px]">{pm.venue}</span>
                </div>

                <div className="space-y-2">
                  {(pm.innings || []).map((inn) => {
                    const id = getTeamIdentity(inn);
                    const isWinner =
                      pm.result &&
                      (pm.result.toLowerCase().includes(id.name.toLowerCase()) ||
                        pm.result.toLowerCase().includes(id.shortName.toLowerCase()));
                    return (
                      <div
                        key={inn.shortName}
                        className={`flex items-center justify-between gap-3 rounded-lg px-2 py-1 ${
                          isWinner ? 'bg-stadium-soft/55' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <TeamCrest team={inn} size={28} />
                          <span
                            className={`text-sm truncate ${
                              isWinner ? 'font-bold text-navy' : 'font-medium text-ink-muted'
                            }`}
                          >
                            {id.name}
                          </span>
                        </div>
                        <span className="font-display-num text-xl font-bold text-navy tabular-nums shrink-0">
                          {inn.score}/{inn.wickets}{' '}
                          <span className="text-xs font-sans font-normal text-ink-muted">
                            ({inn.overs})
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-stadium">{pm.result}</span>
                  <Link
                    to="/match/demo?tab=scorecard"
                    className="font-semibold text-electric hover:underline shrink-0"
                  >
                    View Scorecard →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Final CTA */}
      {!isAuthenticated && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="broadcast-grid rounded-2xl border border-navy-line px-6 sm:px-10 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-white">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
                Ready to Call the Next Over?
              </h2>
              <p className="text-sm text-slate-300">
                Create a free fan account in seconds to unlock your Fan Hub, streaks, and chat.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/signup"
                className="px-5 py-2.5 rounded-lg bg-gold text-navy text-sm font-bold hover:bg-amber-300 transition-colors"
              >
                Create Free Account
              </Link>
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                Log in
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
