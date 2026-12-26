import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Target, Lock, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api.js';

const BUCKETS = [
  { value: '0-5', label: '0–5 runs', hint: 'Tight over' },
  { value: '6-10', label: '6–10 runs', hint: 'Balanced over' },
  { value: '11+', label: '11+ runs', hint: 'Big over' },
];

export default function PredictionPanel({ matchId = 'demo', scoreboard }) {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [selectedBucket, setSelectedBucket] = useState('6-10');
  const [submitting, setSubmitting] = useState(false);
  const [myData, setMyData] = useState({ predictions: [], stats: null, lockedDistribution: null });

  const currentInnings = scoreboard?.currentInnings || 1;
  const completedOvers = Math.floor((scoreboard?.legalBalls || 0) / 6);
  const currentOver = completedOvers + 1;
  const totalOvers = scoreboard?.totalOvers || 20;
  const targetOver = currentOver < totalOvers ? currentOver + 1 : totalOvers;
  const isCompleted = scoreboard?.status === 'completed';

  const loadMine = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get(`/matches/${encodeURIComponent(matchId)}/predictions/me`);
      setMyData(res.data);
    } catch {
      // silent
    }
  }, [isAuthenticated, matchId]);

  useEffect(() => {
    loadMine();
  }, [loadMine, completedOvers, currentInnings]);

  const existingPrediction = myData.predictions.find(
    (p) =>
      p.cycleId === scoreboard?.cycleId &&
      p.innings === currentInnings &&
      p.over === targetOver,
  );

  const canPredict = !isCompleted && currentOver < totalOvers && !existingPrediction;

  const handleSubmit = async () => {
    if (!canPredict || !isAuthenticated) return;
    setSubmitting(true);
    try {
      await api.post(`/matches/${encodeURIComponent(matchId)}/predictions`, {
        innings: currentInnings,
        over: targetOver,
        bucket: selectedBucket,
      });
      toast.success(`Prediction locked for Over ${targetOver}: ${selectedBucket} runs`);
      await loadMine();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not submit prediction'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Over predictions"
      className="bg-surface border border-line rounded-lg overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-pitch" aria-hidden="true" />
          <h2 className="font-display font-bold text-sm text-ink">Predict Next Over</h2>
        </div>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-pitch-soft text-pitch-deep tabular-nums">
          Inn {currentInnings} · Over {targetOver}
        </span>
      </div>

      <div className="p-4 space-y-4">
        <p className="text-xs text-ink-muted">
          Exact match awards <strong className="text-ink">10 pts</strong>, adjacent bucket{' '}
          <strong className="text-ink">3 pts</strong>. Locks as soon as the first ball of Over{' '}
          {targetOver} begins.
        </p>

        {!isAuthenticated ? (
          <div className="bg-slate-50 border border-line rounded-md p-3 text-xs text-ink-muted flex items-center justify-between gap-2">
            <span>Sign in to predict upcoming overs and climb the leaderboard.</span>
            <Link
              to="/login"
              className="shrink-0 px-3 py-1.5 rounded bg-pitch text-white font-semibold hover:bg-pitch-deep"
            >
              Log in
            </Link>
          </div>
        ) : existingPrediction ? (
          <div className="bg-pitch-soft border border-emerald-200 rounded-md p-3 flex items-center gap-2.5 text-xs text-pitch-deep">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Your prediction for Over {targetOver}:{' '}
              <strong>{existingPrediction.bucket} runs</strong> (waiting for over to finish).
            </span>
          </div>
        ) : isCompleted || currentOver >= totalOvers ? (
          <div className="bg-slate-50 border border-line rounded-md p-3 flex items-center gap-2 text-xs text-ink-muted">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>No upcoming over open for prediction right now.</span>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Run buckets">
              {BUCKETS.map((b) => {
                const active = selectedBucket === b.value;
                return (
                  <button
                    key={b.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedBucket(b.value)}
                    className={`rounded-md border p-2.5 text-center transition-colors ${
                      active
                        ? 'border-pitch bg-pitch-soft text-pitch-deep'
                        : 'border-line bg-surface text-ink hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold tabular-nums">{b.label}</div>
                    <div className="text-[10px] text-ink-muted mt-0.5">{b.hint}</div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full py-2 rounded-md bg-pitch text-white text-sm font-semibold hover:bg-pitch-deep disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Submitting…' : `Lock ${selectedBucket} for Over ${targetOver}`}
            </button>
          </>
        )}

        {myData.stats && (
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-line text-center">
            <div className="bg-slate-50 rounded p-2">
              <div className="text-base font-bold tabular-nums text-pitch-deep">
                {myData.stats.totalPoints}
              </div>
              <div className="text-[10px] text-ink-muted uppercase font-medium">Points</div>
            </div>
            <div className="bg-slate-50 rounded p-2">
              <div className="text-base font-bold tabular-nums text-ink">
                {myData.stats.accuracy}%
              </div>
              <div className="text-[10px] text-ink-muted uppercase font-medium">Accuracy</div>
            </div>
            <div className="bg-slate-50 rounded p-2">
              <div className="text-base font-bold tabular-nums text-amber-accent">
                {myData.stats.currentStreak}
              </div>
              <div className="text-[10px] text-ink-muted uppercase font-medium">Streak</div>
            </div>
          </div>
        )}

        {myData.lockedDistribution && myData.lockedDistribution.total > 0 && (
          <div className="pt-3 border-t border-line space-y-1.5">
            <div className="text-[11px] font-semibold text-ink-muted">
              Fan picks · Locked Over {myData.lockedDistribution.over} (
              {myData.lockedDistribution.total} total)
            </div>
            <div className="space-y-1">
              {BUCKETS.map((b) => {
                const count = myData.lockedDistribution.counts?.[b.value] || 0;
                const pct = Math.round((count / myData.lockedDistribution.total) * 100);
                return (
                  <div key={b.value} className="flex items-center gap-2 text-[11px] tabular-nums">
                    <span className="w-10 text-ink-muted">{b.value}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded overflow-hidden">
                      <div className="h-full bg-pitch" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right font-medium">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {myData.predictions.length > 0 && (
          <div className="pt-3 border-t border-line">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-2">
              Recent predictions
            </div>
            <ul className="space-y-1.5 max-h-36 overflow-y-auto">
              {myData.predictions.slice(0, 5).map((p) => (
                <li
                  key={p._id}
                  className="flex items-center justify-between text-xs bg-slate-50 rounded px-2.5 py-1.5 tabular-nums"
                >
                  <span>
                    Inn {p.innings} · O{p.over} · <strong>{p.bucket}</strong>
                  </span>
                  {p.status === 'settled' ? (
                    <span
                      className={
                        p.points === 10
                          ? 'text-win font-semibold'
                          : p.points === 3
                            ? 'text-amber-700 font-semibold'
                            : 'text-ink-muted'
                      }
                    >
                      +{p.points} pts ({p.actualRuns})
                    </span>
                  ) : p.status === 'void' ? (
                    <span className="text-ink-muted">Void</span>
                  ) : (
                    <span className="text-ink-muted">Pending</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
