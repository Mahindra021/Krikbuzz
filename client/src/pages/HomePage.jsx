import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, Radio, Target, MessageSquare, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { setMatches } from '../features/matches/matchSlice.js';
import ScoreboardHeader from '../components/match/ScoreboardHeader.jsx';
import RecentBallsStrip from '../components/match/RecentBallsStrip.jsx';

export default function HomePage() {
  const dispatch = useDispatch();
  const { matches, scoreboard, balls } = useSelector((state) => state.match);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchMatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/matches');
      if (Array.isArray(res.data?.matches)) {
        dispatch(setMatches(res.data.matches));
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
    fetchMatches();
  }, [fetchMatches]);

  const demoMatch = matches.find((m) => m.id === 'demo') || matches[0];
  const displayScoreboard = scoreboard || demoMatch?.scoreboard;
  const previousMatches = demoMatch?.previousMatches || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-pitch mb-1">
            Featured Live Match
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            Every ball. Every moment.
          </h1>
        </div>
        <Link
          to="/match/demo"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-pitch text-white text-sm font-semibold hover:bg-pitch-deep transition-colors"
        >
          <span>Open Match Centre</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {!displayScoreboard && error ? (
        <div
          role="alert"
          className="bg-surface border border-red-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display font-bold text-sm text-ink">
                Live match feed is currently unreachable
              </h2>
              <p className="text-xs text-ink-muted mt-1">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchMatches}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-pitch text-white text-xs sm:text-sm font-semibold hover:bg-pitch-deep disabled:opacity-50 shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{loading ? 'Retrying…' : 'Retry'}</span>
          </button>
        </div>
      ) : !displayScoreboard && !loading ? (
        <div className="bg-surface border border-line rounded-lg p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-ink">No live match data available yet.</p>
          <button
            type="button"
            onClick={fetchMatches}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-line text-xs font-semibold text-ink hover:bg-slate-50"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>
      ) : (
        <ScoreboardHeader scoreboard={displayScoreboard} />
      )}
      <RecentBallsStrip balls={balls} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/match/demo"
          className="bg-surface border border-line rounded-lg p-4 hover:border-pitch/50 transition-colors"
        >
          <Radio className="w-5 h-5 text-pitch mb-2" aria-hidden="true" />
          <h2 className="font-display font-bold text-sm text-ink">Ball-by-Ball Live Stream</h2>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            Native WebSocket delivery stream with automatic reconnection and ordered missed-ball
            replay.
          </p>
        </Link>
        <Link
          to="/match/demo?tab=predictions"
          className="bg-surface border border-line rounded-lg p-4 hover:border-pitch/50 transition-colors"
        >
          <Target className="w-5 h-5 text-pitch mb-2" aria-hidden="true" />
          <h2 className="font-display font-bold text-sm text-ink">Over Run Predictions</h2>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            Pick 0–5, 6–10, or 11+ before each over begins. Earn 10 points for exact calls and
            climb the live leaderboard.
          </p>
        </Link>
        <Link
          to="/match/demo?tab=ask"
          className="bg-surface border border-line rounded-lg p-4 hover:border-pitch/50 transition-colors"
        >
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-pitch" aria-hidden="true" />
            <MessageSquare className="w-4 h-4 text-amber-accent" aria-hidden="true" />
          </div>
          <h2 className="font-display font-bold text-sm text-ink">AI Match Desk & Fan Zone</h2>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            Ask grounded statistical questions, read async AI commentary, and chat safely with
            AI-moderated fan banter.
          </p>
        </Link>
      </div>

      {previousMatches.length > 0 && (
        <section className="bg-surface border border-line rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <h2 className="font-display font-bold text-sm text-ink">
              Recent Completed Simulated Matches
            </h2>
          </div>
          <div className="divide-y divide-line">
            {previousMatches.slice(0, 4).map((pm) => (
              <div
                key={pm.cycleId}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <div>
                  <div className="font-semibold text-ink">
                    {(pm.innings || []).map((inn, idx) => (
                      <span key={inn.shortName} className="tabular-nums">
                        {idx > 0 && <span className="text-ink-muted mx-2">vs</span>}
                        {inn.shortName} {inn.score}/{inn.wickets} ({inn.overs})
                      </span>
                    ))}
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">{pm.venue}</div>
                </div>
                <span className="font-semibold text-pitch-deep">{pm.result}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
