import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Activity, Flame, ChevronDown, ChevronUp } from 'lucide-react';
import BallChip from '../common/BallChip.jsx';

export default function MatchPulsePanel({ analytics }) {
  const [selectedOver, setSelectedOver] = useState(null);

  if (!analytics) {
    return null;
  }

  const oversData = (analytics.currentInningsOvers || []).map((ov) => ({
    name: `O${ov.over}`,
    over: ov.over,
    runs: ov.runs,
    wickets: ov.wickets,
    balls: ov.balls || [],
  }));

  const pulse = analytics.pulse || {};
  const moments = analytics.moments || [];

  return (
    <div className="space-y-4">
      <section className="bg-surface border border-line rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-pitch" aria-hidden="true" />
            <h2 className="font-display font-bold text-sm text-ink">Match Pulse</h2>
          </div>
          <div className="flex flex-wrap gap-3 text-xs tabular-nums text-ink-muted">
            <span>
              Last {pulse.oversSampled || 0} ov:{' '}
              <strong className="text-ink">
                {pulse.recentRuns || 0}/{pulse.recentWickets || 0}
              </strong>
            </span>
            <span>
              RR <strong className="text-pitch-deep">{pulse.recentRunRate || 0}</strong>
            </span>
            <span>
              Boundaries/ov <strong className="text-ink">{pulse.boundaryFrequency || 0}</strong>
            </span>
          </div>
        </div>

        {oversData.length === 0 ? (
          <p className="text-xs text-ink-muted py-6 text-center">
            Momentum chart updates automatically as overs are bowled.
          </p>
        ) : (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={oversData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: '#EBF3F0' }}
                  contentStyle={{
                    borderRadius: 6,
                    border: '1px solid #E2E8E5',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="runs" fill="#176B52" radius={[3, 3, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {oversData.length > 0 && (
        <section className="bg-surface border border-line rounded-lg p-4">
          <h3 className="font-display font-bold text-sm text-ink mb-3">Over Explorer</h3>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {oversData
              .slice()
              .reverse()
              .map((ov) => {
                const isOpen = selectedOver === ov.over;
                return (
                  <button
                    key={ov.over}
                    type="button"
                    onClick={() => setSelectedOver(isOpen ? null : ov.over)}
                    className={`shrink-0 px-3 py-2 rounded border text-left transition-colors ${
                      isOpen
                        ? 'bg-pitch-soft border-pitch text-pitch-deep'
                        : 'bg-slate-50 border-line hover:bg-slate-100 text-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[11px] font-semibold">
                      <span>Over {ov.over}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </div>
                    <div className="text-sm font-bold tabular-nums mt-0.5">
                      {ov.runs} run{ov.runs === 1 ? '' : 's'}
                      {ov.wickets > 0 && (
                        <span className="text-danger ml-1">· {ov.wickets}W</span>
                      )}
                    </div>
                  </button>
                );
              })}
          </div>

          {selectedOver !== null && (
            <div className="mt-3 pt-3 border-t border-line space-y-2">
              {(oversData.find((o) => o.over === selectedOver)?.balls || []).map((b) => (
                <div key={b.seq} className="flex items-start gap-2.5 text-xs">
                  <BallChip ball={b} size="sm" />
                  <div className="min-w-0">
                    <span className="font-semibold tabular-nums mr-1.5">{b.ballLabel}</span>
                    <span className="text-ink">{b.commentary}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {moments.length > 0 && (
        <section className="bg-surface border border-line rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Flame className="w-4 h-4 text-amber-accent" aria-hidden="true" />
            <h3 className="font-display font-bold text-sm text-ink">Match Moments</h3>
          </div>
          <ul className="space-y-2">
            {moments.slice(0, 6).map((m) => (
              <li
                key={`${m.type}-${m.seq}`}
                className="flex items-start justify-between gap-3 text-xs border-b border-line last:border-b-0 pb-2 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-ink">{m.title}</div>
                  <div className="text-ink-muted">{m.detail}</div>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded bg-slate-100 text-ink-muted font-medium tabular-nums">
                  {m.label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
