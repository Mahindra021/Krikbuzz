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
      const res = await api.post(
        '/matches/demo/simulate',
        outcome ? { outcome } : {},
      );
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-pitch mb-1">
            <Shield className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Admin Console</span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-ink">
            Match Simulator Control
          </h1>
        </div>
        <button
          type="button"
          onClick={loadStatus}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-line bg-surface text-xs font-semibold hover:bg-slate-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {loading || !status ? (
        <div className="bg-surface border border-line rounded-lg p-8 text-sm text-ink-muted">
          Loading system status…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-surface border border-line rounded-lg p-4">
              <div className="text-xs text-ink-muted">Simulator</div>
              <div className="text-lg font-bold text-ink mt-0.5">
                {status.simulator?.running ? 'Running' : 'Stopped'}
              </div>
              <div className="text-[11px] text-ink-muted tabular-nums">
                {status.simulator?.intervalMs}ms · {status.simulator?.ticksCount} ticks
              </div>
            </div>
            <div className="bg-surface border border-line rounded-lg p-4">
              <div className="text-xs text-ink-muted">Current Match</div>
              <div className="text-lg font-bold text-pitch-deep mt-0.5 tabular-nums">
                Seq #{status.match?.lastSeq ?? 0}
              </div>
              <div className="text-[11px] text-ink-muted">
                Cycle {status.match?.cycleNumber} · Inn {status.match?.currentInnings}
              </div>
            </div>
            <div className="bg-surface border border-line rounded-lg p-4">
              <div className="text-xs text-ink-muted">Database / WS</div>
              <div className="text-lg font-bold text-ink mt-0.5 capitalize">
                {status.database?.state}
              </div>
              <div className="text-[11px] text-ink-muted tabular-nums">
                {status.wsClients} connected WS clients
              </div>
            </div>
            <div className="bg-surface border border-line rounded-lg p-4">
              <div className="text-xs text-ink-muted">AI Provider</div>
              <div className="text-lg font-bold text-ink mt-0.5 capitalize">
                {status.ai?.provider}
              </div>
              <div className="text-[11px] text-ink-muted truncate">{status.ai?.model}</div>
            </div>
          </div>

          <div className="bg-surface border border-line rounded-lg p-5 space-y-3">
            <h2 className="font-display font-bold text-sm text-ink">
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
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border transition-colors disabled:opacity-50 ${
                    outcome === ''
                      ? 'bg-pitch text-white border-pitch hover:bg-pitch-deep'
                      : 'bg-surface text-ink border-line hover:bg-slate-50'
                  }`}
                >
                  <Play className="w-3 h-3" />
                  {outcome ? outcome.toUpperCase() : 'Simulate Random Ball'}
                </button>
              ))}
            </div>
          </div>

          {status.commentaryStats && (
            <div className="bg-surface border border-line rounded-lg p-5">
              <h2 className="font-display font-bold text-sm text-ink mb-3">
                Commentary Pipeline Status
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
                <div className="bg-slate-50 rounded p-3">
                  <div className="text-lg font-bold">{status.commentaryStats.totalBalls}</div>
                  <div className="text-[11px] text-ink-muted">Total Balls</div>
                </div>
                <div className="bg-pitch-soft rounded p-3">
                  <div className="text-lg font-bold text-pitch-deep">
                    {status.commentaryStats.aiBalls}
                  </div>
                  <div className="text-[11px] text-ink-muted">AI Generated</div>
                </div>
                <div className="bg-amber-50 rounded p-3">
                  <div className="text-lg font-bold text-amber-900">
                    {status.commentaryStats.pendingBalls}
                  </div>
                  <div className="text-[11px] text-ink-muted">Pending</div>
                </div>
                <div className="bg-slate-100 rounded p-3">
                  <div className="text-lg font-bold">{status.commentaryStats.fallbackBalls}</div>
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
