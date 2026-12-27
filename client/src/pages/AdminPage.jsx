import { useEffect, useState, useCallback } from 'react';
import { Shield, Play, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../services/api.js';

const OUTCOMES = ['', 'dot', 'single', 'four', 'six', 'wide', 'noball', 'wicket'];

export default function AdminPage() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const res = await api.get('/admin/status');
      setStatus(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to load admin status'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleSimulate = async (outcome = '') => {
    setSimulating(true);
    try {
      const res = await api.post('/matches/demo/simulate', outcome ? { outcome } : {});
      toast.success(
        `Simulated seq #${res.data.ball.seq}: ${res.data.ball.deliveryType.toUpperCase()}`,
      );
      await loadStatus();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Simulation failed'));
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <section className="broadcast-grid text-white rounded-xl border border-navy-line shadow-broadcast p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold mb-1">
            <Shield className="w-4 h-4" />
            Admin Diagnostics
          </div>
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight">
            Match Simulator Control
          </h1>
        </div>
        <button
          type="button"
          onClick={loadStatus}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Status
        </button>
      </section>

      {loading || !status ? (
        <div className="bg-surface border border-line rounded-xl p-8 text-sm text-ink-muted shadow-card">
          Loading system status…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-surface border border-line rounded-xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-ink-muted">Simulator</div>
              <div className="font-display text-2xl font-extrabold text-navy mt-1">
                {status.simulator?.running ? 'Running' : 'Stopped'}
              </div>
              <div className="text-[11px] text-ink-muted tabular-nums">
                {status.simulator?.intervalMs}ms · {status.simulator?.ticksCount} ticks
              </div>
            </div>
            <div className="bg-surface border border-line rounded-xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-ink-muted">Current Match</div>
              <div className="font-display-num text-2xl font-extrabold text-stadium mt-1">
                Seq #{status.match?.lastSeq ?? 0}
              </div>
              <div className="text-[11px] text-ink-muted">
                Cycle {status.match?.cycleNumber} · Inn {status.match?.currentInnings}
              </div>
            </div>
            <div className="bg-surface border border-line rounded-xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-ink-muted">Database / WS</div>
              <div className="font-display text-2xl font-extrabold text-navy mt-1 capitalize">
                {status.database?.state}
              </div>
              <div className="text-[11px] text-ink-muted tabular-nums">
                {status.wsClients} connected WS clients
              </div>
            </div>
            <div className="bg-surface border border-line rounded-xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-ink-muted">AI Provider</div>
              <div className="font-display text-2xl font-extrabold text-electric mt-1 capitalize">
                {status.ai?.provider}
              </div>
              <div className="text-[11px] text-ink-muted truncate">{status.ai?.model}</div>
            </div>
          </div>

          <div className="bg-surface border border-line rounded-xl p-5 shadow-card space-y-3">
            <h2 className="font-display text-lg font-bold uppercase text-navy">
              Manual Delivery Trigger (Admin Only)
            </h2>
            <p className="text-xs text-ink-muted">
              Uses the exact same scoring engine, persistence path, and WebSocket broadcast as the
              automatic simulator.
            </p>
            <div className="flex flex-wrap gap-2">
              {OUTCOMES.map((outcome) => (
                <button
                  key={outcome || 'random'}
                  type="button"
                  disabled={simulating}
                  onClick={() => handleSimulate(outcome)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${
                    outcome === ''
                      ? 'bg-stadium text-white border-stadium hover:bg-stadium-deep'
                      : 'bg-canvas text-navy border-line hover:bg-slate-200/70'
                  }`}
                >
                  <Play className="w-3 h-3" />
                  {outcome ? outcome.toUpperCase() : 'Simulate Random Ball'}
                </button>
              ))}
            </div>
          </div>

          {status.ai?.lastError && (
            <div
              role="alert"
              className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-1"
            >
              <div className="font-bold uppercase tracking-wider text-amber-900">
                Latest AI Provider Diagnostic ({status.ai.lastError.category} · HTTP{' '}
                {status.ai.lastError.status})
              </div>
              <div className="break-words">
                [{status.ai.lastError.context}] model={status.ai.lastError.model}:{' '}
                {status.ai.lastError.message}
              </div>
            </div>
          )}

          {status.commentaryStats && (
            <div className="bg-surface border border-line rounded-xl p-5 shadow-card">
              <h2 className="font-display text-lg font-bold uppercase text-navy mb-3">
                Commentary Pipeline Status
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
                <div className="bg-canvas rounded-lg p-3">
                  <div className="font-display-num text-3xl font-extrabold text-navy">
                    {status.commentaryStats.totalBalls}
                  </div>
                  <div className="text-[11px] text-ink-muted">Total Balls</div>
                </div>
                <div className="bg-electric-soft rounded-lg p-3">
                  <div className="font-display-num text-3xl font-extrabold text-electric">
                    {status.commentaryStats.aiBalls}
                  </div>
                  <div className="text-[11px] text-ink-muted">AI Generated</div>
                </div>
                <div className="bg-gold-soft rounded-lg p-3">
                  <div className="font-display-num text-3xl font-extrabold text-gold-deep">
                    {status.commentaryStats.pendingBalls}
                  </div>
                  <div className="text-[11px] text-ink-muted">Pending</div>
                </div>
                <div className="bg-slate-100 rounded-lg p-3">
                  <div className="font-display-num text-3xl font-extrabold text-slate-600">
                    {status.commentaryStats.fallbackBalls}
                  </div>
                  <div className="text-[11px] text-ink-muted">Fallback</div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
