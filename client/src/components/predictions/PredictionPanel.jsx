import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Target, Lock, CheckCircle2, Flame, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api.js';

const BUCKETS = [
  { value: '0-5', label: '0–5', unit: 'runs', hint: 'Tight over', tone: 'text-electric' },
  { value: '6-10', label: '6–10', unit: 'runs', hint: 'Balanced over', tone: 'text-stadium' },
  { value: '11+', label: '11+', unit: 'runs', hint: 'Big over', tone: 'text-gold-deep' },
];

export default function PredictionPanel({ matchId = 'demo', scoreboard, onPredictionSaved }) {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [selectedBucket, setSelectedBucket] = useState('6-10');
  const [submitting, setSubmitting] = useState(false);
  const [myData, setMyData] = useState({ predictions: [], stats: null, lockedDistribution: null });

  const currentInnings = scoreboard?.currentInnings || 1;
  const legalBalls = scoreboard?.legalBalls || 0;
  const completedOvers = Math.floor(legalBalls / 6);
  const ballsInCurrentOver = legalBalls % 6;
  const ballsUntilLock = 6 - ballsInCurrentOver;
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
      toast.success(`Locked ${selectedBucket} runs for Innings ${currentInnings}, Over ${targetOver}`);
      await loadMine();
      onPredictionSaved?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not submit prediction'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Over predictions"
      className="bg-surface border border-line rounded-xl shadow-card overflow-hidden"
    >
      <div className="px-4 py-3 bg-navy text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-gold" aria-hidden="true" />
          <h2 className="font-display text-base font-bold uppercase tracking-wide">
            Predict Next Over
          </h2>
        </div>
        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-gold text-navy tabular-nums">
          Inn {currentInnings} · Over {targetOver}
        </span>
      </div>

      <div className="p-4 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span>
              Exact: <strong className="text-stadium">10 pts</strong> · Adjacent:{' '}
              <strong className="text-gold-deep">3 pts</strong>
            </span>
            {!isCompleted && currentOver < totalOvers && (
              <span
                className="inline-flex items-center gap-1 font-semibold text-navy tabular-nums"
                title="Server enforces lock when the first delivery of the target over begins"
              >
                <Clock className="w-3 h-3 text-electric" />
                {ballsUntilLock} legal ball{ballsUntilLock === 1 ? '' : 's'} to lock
              </span>
            )}
          </div>
          {!isCompleted && currentOver < totalOvers && (
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  ballsUntilLock <= 2 ? 'bg-gold' : 'bg-stadium'
                }`}
                style={{ width: `${(ballsInCurrentOver / 6) * 100}%` }}
              />
            </div>
          )}
        </div>

        {!isAuthenticated ? (
          <div className="bg-canvas border border-line rounded-lg p-3.5 text-xs text-ink-muted flex flex-col gap-3">
            <span>Sign in to predict upcoming overs, earn points, and climb the live rankings.</span>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/login"
                className="text-center px-3 py-2 rounded-md border border-line bg-surface text-navy font-bold hover:bg-slate-50"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="text-center px-3 py-2 rounded-md bg-stadium text-white font-bold hover:bg-stadium-deep"
              >
                Join Now
              </Link>
            </div>
          </div>
        ) : existingPrediction ? (
          <div className="bg-stadium-soft border border-emerald-200 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-stadium-deep">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-stadium" aria-hidden="true" />
            <div>
              <div className="font-bold">
                Locked: {existingPrediction.bucket} runs for Over {targetOver}
              </div>
              <div className="text-[11px] opacity-85 mt-0.5">
                Points settle automatically when Over {targetOver} completes.
              </div>
            </div>
          </div>
        ) : isCompleted || currentOver >= totalOvers ? (
          <div className="bg-canvas border border-line rounded-lg p-3.5 flex items-center gap-2 text-xs text-ink-muted">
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
                    className={`rounded-lg border-2 p-2.5 text-center transition-all ${
                      active
                        ? 'border-stadium bg-stadium-soft shadow-sm scale-[1.02]'
                        : 'border-line bg-surface hover:border-slate-300'
                    }`}
                  >
                    <div className={`font-display-num text-2xl font-extrabold leading-none ${active ? 'text-stadium-deep' : b.tone}`}>
                      {b.label}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-ink-muted mt-0.5">
                      {b.unit}
                    </div>
                    <div className="text-[10px] text-ink-muted mt-0.5">{b.hint}</div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-stadium text-white text-sm font-bold hover:bg-stadium-deep disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Locking pick…' : `Lock ${selectedBucket} runs · Over ${targetOver}`}
            </button>
          </>
        )}

        {myData.stats && (
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-line text-center">
            <div className="bg-canvas rounded-lg p-2">
              <div className="font-display-num text-2xl font-extrabold text-stadium leading-none">
                {myData.stats.totalPoints}
              </div>
              <div className="text-[10px] text-ink-muted uppercase font-semibold mt-1">Points</div>
            </div>
            <div className="bg-canvas rounded-lg p-2">
              <div
                className="font-display-num text-2xl font-extrabold text-navy leading-none"
                title="Percentage of settled predictions that hit the exact bucket"
              >
                {myData.stats.accuracy}%
              </div>
              <div className="text-[10px] text-ink-muted uppercase font-semibold mt-1">Exact Acc</div>
            </div>
            <div className="bg-canvas rounded-lg p-2">
              <div className="font-display-num text-2xl font-extrabold text-gold-deep leading-none inline-flex items-center justify-center gap-0.5">
                <Flame className="w-4 h-4" />
                {myData.stats.currentStreak}
              </div>
              <div className="text-[10px] text-ink-muted uppercase font-semibold mt-1">Streak</div>
            </div>
          </div>
        )}

        {myData.lockedDistribution && myData.lockedDistribution.total > 0 && (
          <div className="pt-3 border-t border-line space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-ink-muted">
              <span>Community picks · Locked Over {myData.lockedDistribution.over}</span>
              <span className="tabular-nums">{myData.lockedDistribution.total} votes</span>
            </div>
            <div className="space-y-1.5">
              {BUCKETS.map((b) => {
                const count = myData.lockedDistribution.counts?.[b.value] || 0;
                const pct = Math.round((count / myData.lockedDistribution.total) * 100);
                return (
                  <div key={b.value} className="flex items-center gap-2 text-[11px] tabular-nums">
                    <span className="w-9 font-semibold text-ink-muted">{b.value}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-stadium rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right font-bold text-navy">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {myData.predictions.length > 0 && (
          <div className="pt-3 border-t border-line">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Recent Picks
              </span>
              <Link to="/dashboard" className="text-[11px] font-semibold text-electric hover:underline">
                View all
              </Link>
            </div>
            <ul className="space-y-1.5 max-h-40 overflow-y-auto subtle-scrollbar">
              {myData.predictions.slice(0, 5).map((p) => (
                <li
                  key={p._id}
                  className="flex items-center justify-between gap-2 text-xs bg-canvas rounded-md px-2.5 py-1.5 tabular-nums"
                >
                  <span className="truncate">
                    <strong className="text-navy">
                      I{p.innings} O{p.over}
                    </strong>{' '}
                    · {p.bucket}
                  </span>
                  {p.status === 'settled' ? (
                    <span
                      className={`font-bold shrink-0 ${
                        p.points === 10
                          ? 'text-stadium'
                          : p.points === 3
                            ? 'text-gold-deep'
                            : 'text-ink-muted'
                      }`}
                    >
                      {p.actualRuns}r · +{p.points} pts
                    </span>
                  ) : p.status === 'void' ? (
                    <span className="text-ink-muted shrink-0">Void</span>
                  ) : (
                    <span className="text-electric font-semibold shrink-0">Pending</span>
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
