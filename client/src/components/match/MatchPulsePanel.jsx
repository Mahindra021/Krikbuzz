import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  Legend,
} from 'recharts';
import { Activity, Flame, TrendingUp, History, RotateCcw } from 'lucide-react';
import BallChip from '../common/BallChip.jsx';

export default function MatchPulsePanel({ analytics, compact = false }) {
  const [selectedOver, setSelectedOver] = useState(null);
  const [replayIndex, setReplayIndex] = useState(null);

  if (!analytics) return null;

  const oversData = (analytics.currentInningsOvers || []).map((ov) => ({
    name: `O${ov.over}`,
    over: ov.over,
    runs: ov.runs,
    wickets: ov.wickets,
    dotBalls: ov.dotBalls || 0,
    fours: ov.fours || 0,
    sixes: ov.sixes || 0,
    cumulativeScore: ov.cumulativeScore || 0,
    cumulativeWickets: ov.cumulativeWickets || 0,
    balls: ov.balls || [],
  }));

  const pulse = analytics.pulse || {};
  const moments = analytics.moments || [];
  const wormData = analytics.wormData || [];
  const phaseStats = analytics.phaseStats || [];
  const boundarySplit = analytics.boundarySplit || [];
  const totalSplitRuns = Math.max(
    1,
    boundarySplit.reduce((s, item) => s + (item.value || 0), 0),
  );

  const activeReplayOver =
    replayIndex !== null && oversData[replayIndex] ? oversData[replayIndex] : null;

  return (
    <div className="space-y-5">
      {/* Runs per over momentum chart */}
      <section className="bg-surface border border-line rounded-xl p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-stadium" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold uppercase text-navy leading-none">
                Match Momentum
              </h2>
              <p className="text-[11px] text-ink-muted mt-0.5">
                Runs per over (bars highlighted in gold scored 12+ runs, red denotes wickets)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs tabular-nums">
            <span className="px-2.5 py-1 rounded bg-canvas border border-line">
              Last {pulse.oversSampled || 0} ov:{' '}
              <strong className="text-navy">
                {pulse.recentRuns || 0}/{pulse.recentWickets || 0}
              </strong>
            </span>
            <span className="px-2.5 py-1 rounded bg-stadium-soft text-stadium-deep font-semibold">
              Recent RR {pulse.recentRunRate || 0}
            </span>
            <span className="px-2.5 py-1 rounded bg-canvas border border-line">
              Boundaries/ov <strong className="text-navy">{pulse.boundaryFrequency || 0}</strong>
            </span>
          </div>
        </div>

        {oversData.length === 0 ? (
          <p className="text-xs text-ink-muted py-8 text-center">
            Momentum chart updates automatically as overs are bowled.
          </p>
        ) : (
          <div className={`${compact ? 'h-48' : 'h-60'} w-full`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={oversData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                onClick={(state) => {
                  const clicked = state?.activePayload?.[0]?.payload;
                  if (clicked) {
                    setSelectedOver((prev) => (prev === clicked.over ? null : clicked.over));
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5B6B7F' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5B6B7F' }} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: '#F5F7FA' }}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8E5',
                    fontSize: 12,
                  }}
                  formatter={(value, _name, item) => [
                    `${value} runs · ${item.payload.wickets} wkt(s)`,
                    `Over ${item.payload.over}`,
                  ]}
                />
                <Bar dataKey="runs" radius={[4, 4, 0, 0]} maxBarSize={36} cursor="pointer">
                  {oversData.map((entry) => {
                    const fill =
                      entry.wickets > 0
                        ? '#DC3545'
                        : entry.runs >= 12
                          ? '#F4B942'
                          : '#087F5B';
                    return <Cell key={entry.over} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {!compact && (
        <>
          {/* Worm chart + Run source split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 bg-surface border border-line rounded-xl p-5 shadow-card">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-electric" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-lg font-bold uppercase text-navy leading-none">
                    Innings Worm Chart
                  </h3>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    Cumulative score progression over by over
                  </p>
                </div>
              </div>

              {wormData.length === 0 ? (
                <p className="text-xs text-ink-muted py-10 text-center">
                  Worm comparison populates as overs complete.
                </p>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={wormData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5B6B7F' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#5B6B7F' }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 8,
                          border: '1px solid #E2E8E5',
                          fontSize: 12,
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line
                        type="monotone"
                        dataKey="inn1"
                        name="Innings 1"
                        stroke="#087F5B"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                        connectNulls
                      />
                      {wormData.some((d) => d.inn2 !== null) && (
                        <Line
                          type="monotone"
                          dataKey="inn2"
                          name="Innings 2"
                          stroke="#2563EB"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                          connectNulls
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="lg:col-span-5 bg-surface border border-line rounded-xl p-5 shadow-card space-y-5">
              <div>
                <h3 className="font-display text-lg font-bold uppercase text-navy leading-none">
                  Run Source Breakdown
                </h3>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  Where the current innings total has come from
                </p>
                <div className="mt-3 h-4 rounded-full overflow-hidden flex bg-slate-100">
                  {boundarySplit.map((item) => (
                    <div
                      key={item.name}
                      style={{
                        width: `${(item.value / totalSplitRuns) * 100}%`,
                        backgroundColor: item.color,
                      }}
                      title={`${item.name}: ${item.value} runs`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  {boundarySplit.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between text-xs bg-canvas rounded-md px-2.5 py-1.5 tabular-nums"
                    >
                      <span className="inline-flex items-center gap-1.5 text-ink-muted truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <strong className="text-navy ml-2">{item.value}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-line space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-navy">
                  Phase Comparison (Current Innings)
                </h4>
                <div className="space-y-2">
                  {phaseStats.map((phase) => {
                    const maxBalls = phase.key === 'powerplay' ? 36 : phase.key === 'middle' ? 54 : 30;
                    const phaseState =
                      phase.legalBalls >= maxBalls
                        ? 'Completed'
                        : phase.legalBalls > 0
                          ? 'Ongoing'
                          : 'Upcoming';
                    return (
                      <div
                        key={phase.key}
                        className="flex items-center justify-between gap-2 text-xs bg-canvas rounded-lg px-3 py-2 tabular-nums"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-navy">{phase.label}</span>
                            <span
                              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                phaseState === 'Completed'
                                  ? 'bg-stadium-soft text-stadium-deep'
                                  : phaseState === 'Ongoing'
                                    ? 'bg-electric-soft text-electric'
                                    : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {phaseState}
                            </span>
                          </div>
                          <div className="text-[10px] text-ink-muted">{phase.range}</div>
                        </div>
                        {phase.legalBalls > 0 ? (
                          <div className="text-right">
                            <div className="font-bold text-navy">
                              {phase.runs}/{phase.wickets}{' '}
                              <span className="text-ink-muted font-normal">
                                ({phase.oversBowled} ov)
                              </span>
                            </div>
                            <div className="text-[10px] text-stadium font-semibold">
                              RR {phase.runRate} · {phase.fours}×4 · {phase.sixes}×6
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-ink-muted">Not started</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* Interactive Historical Match Replay (client-side read-only view) */}
          {oversData.length > 0 && (
            <section className="bg-surface border border-line rounded-xl p-5 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-navy" />
                  <div>
                    <h3 className="font-display text-lg font-bold uppercase text-navy leading-none">
                      Historical Over Replay
                    </h3>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      Inspect any previous over without affecting live updates
                    </p>
                  </div>
                </div>
                {replayIndex !== null && (
                  <button
                    type="button"
                    onClick={() => setReplayIndex(null)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-electric hover:underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Exit replay
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-ink-muted tabular-nums shrink-0">O1</span>
                <input
                  type="range"
                  min={0}
                  max={oversData.length - 1}
                  value={replayIndex !== null ? replayIndex : oversData.length - 1}
                  onChange={(e) => setReplayIndex(Number(e.target.value))}
                  aria-label="Select over to replay"
                  className="flex-1 accent-stadium"
                />
                <span className="text-xs font-bold text-navy tabular-nums shrink-0">
                  O{oversData[oversData.length - 1].over}
                </span>
              </div>

              {activeReplayOver && (
                <div className="bg-navy text-white rounded-xl p-4 space-y-3 animate-event-flash">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-gold text-navy text-[10px] font-extrabold uppercase tracking-wider">
                      Replay Snapshot · Over {activeReplayOver.over}
                    </span>
                    <span className="font-display-num text-2xl font-extrabold tabular-nums">
                      Score after over: {activeReplayOver.cumulativeScore}/
                      {activeReplayOver.cumulativeWickets}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeReplayOver.balls.map((b) => (
                      <div key={b.seq} className="flex items-center gap-1.5 bg-white/10 rounded-md px-2 py-1 text-xs">
                        <BallChip ball={b} size="sm" />
                        <span className="text-slate-200">{b.batter?.split(' ')[0]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Over Explorer */}
      {oversData.length > 0 && (
        <section className="bg-surface border border-line rounded-xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-bold uppercase text-navy">Over Explorer</h3>
            <span className="text-[11px] text-ink-muted">Select an over to inspect deliveries</span>
          </div>
          <div className="flex gap-2 overflow-x-auto subtle-scrollbar pb-2">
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
                    className={`shrink-0 w-28 p-2.5 rounded-lg border text-left transition-all ${
                      isOpen
                        ? 'bg-navy text-white border-navy shadow-sm'
                        : 'bg-canvas border-line hover:border-stadium/50 text-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                      <span className={isOpen ? 'text-gold' : 'text-ink-muted'}>
                        Over {ov.over}
                      </span>
                      {ov.wickets > 0 && (
                        <span className={isOpen ? 'text-red-300' : 'text-live'}>
                          {ov.wickets}W
                        </span>
                      )}
                    </div>
                    <div className="font-display-num text-2xl font-extrabold leading-tight mt-0.5 tabular-nums">
                      {ov.runs}
                      <span className={`text-xs font-sans font-normal ml-1 ${isOpen ? 'text-slate-300' : 'text-ink-muted'}`}>
                        runs
                      </span>
                    </div>
                    <div className={`text-[10px] tabular-nums mt-0.5 ${isOpen ? 'text-slate-300' : 'text-ink-muted'}`}>
                      {ov.fours}×4 · {ov.sixes}×6
                    </div>
                  </button>
                );
              })}
          </div>

          {selectedOver !== null && (
            <div className="mt-3 pt-3 border-t border-line space-y-2 animate-event-flash">
              {(oversData.find((o) => o.over === selectedOver)?.balls || []).map((b) => (
                <div key={b.seq} className="flex items-start gap-2.5 text-xs bg-canvas rounded-md p-2">
                  <BallChip ball={b} size="sm" />
                  <div className="min-w-0">
                    <span className="font-bold text-navy tabular-nums mr-1.5">{b.ballLabel}</span>
                    <span className="text-ink">{b.commentary}</span>
                    {b.scoreAfter && (
                      <span className="ml-2 text-ink-muted font-semibold tabular-nums">
                        ({b.scoreAfter})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Match Moments timeline */}
      {moments.length > 0 && (
        <section className="bg-surface border border-line rounded-xl p-5 shadow-card">
          <div className="flex items-center gap-2 mb-3">
            <Flame className="w-4 h-4 text-gold-deep" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold uppercase text-navy">Match Moments</h3>
          </div>
          <ul className="divide-y divide-line">
            {moments.slice(0, compact ? 4 : 12).map((m) => {
              const badgeTone =
                m.type === 'wicket'
                  ? 'bg-red-50 text-live border-red-200'
                  : m.type === 'six' || m.type === 'milestone'
                    ? 'bg-gold-soft text-gold-deep border-amber-200'
                    : 'bg-stadium-soft text-stadium-deep border-emerald-200';
              return (
                <li
                  key={`${m.type}-${m.seq}`}
                  className="py-2.5 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-navy">{m.title}</div>
                    <div className="text-ink-muted mt-0.5">{m.detail}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded border font-bold tabular-nums ${badgeTone}`}
                  >
                    {m.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
