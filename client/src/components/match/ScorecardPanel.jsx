import { Fragment, useState, useEffect } from 'react';
import TeamCrest from '../common/TeamCrest.jsx';

export default function ScorecardPanel({ match, scoreboard }) {
  const inningsList = match?.inningsState || [];
  const [selectedInnings, setSelectedInnings] = useState(match?.currentInnings || 1);
  const [expandedBatterId, setExpandedBatterId] = useState(null);

  useEffect(() => {
    if (match?.currentInnings && inningsList.length >= match.currentInnings) {
      setSelectedInnings(match.currentInnings);
    }
  }, [match?.cycleId, match?.currentInnings, inningsList.length]);

  const innings = inningsList[selectedInnings - 1] || inningsList[0];

  if (!innings) {
    return (
      <div className="bg-surface border border-line rounded-xl p-6 text-sm text-ink-muted">
        Scorecard is loading…
      </div>
    );
  }

  const battersToShow = (innings.batters || []).filter(
    (b) => b.balls > 0 || b.runs > 0 || b.out || b.dismissal === 'not out',
  );
  const yetToBat = (innings.batters || []).filter(
    (b) => b.balls === 0 && b.runs === 0 && !b.out && b.dismissal !== 'not out',
  );
  const bowlersToShow = (innings.bowlers || []).filter(
    (bw) => bw.legalBalls > 0 || bw.runsConceded > 0 || bw.wickets > 0,
  );

  const activeBatterIds = new Set(
    innings.innings === scoreboard?.currentInnings
      ? [scoreboard?.currentBatter?.id, scoreboard?.nonStriker?.id].filter(Boolean)
      : [],
  );
  const activeBowlerId =
    innings.innings === scoreboard?.currentInnings ? scoreboard?.currentBowler?.id : null;

  return (
    <section aria-label="Detailed scorecard" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        {inningsList.map((inn) => {
          const active = selectedInnings === inn.innings;
          return (
            <button
              key={inn.innings}
              type="button"
              onClick={() => setSelectedInnings(inn.innings)}
              className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold border transition-colors ${
                active
                  ? 'bg-navy text-white border-navy shadow-sm'
                  : 'bg-surface text-ink border-line hover:bg-canvas'
              }`}
            >
              <TeamCrest team={inn.battingTeam} size={22} />
              <span>{inn.battingTeam?.shortName} Inn {inn.innings}</span>
              <span className={`font-display-num text-base tabular-nums ${active ? 'text-gold' : 'text-stadium'}`}>
                {inn.totalRuns}/{inn.wickets}
              </span>
            </button>
          );
        })}
      </div>

      {/* Batting Table */}
      <div className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
        <div className="px-5 py-3.5 bg-canvas border-b border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TeamCrest team={innings.battingTeam} size={26} />
            <h3 className="font-display text-lg font-bold uppercase text-navy">
              {innings.battingTeam?.name} Batting
            </h3>
          </div>
          <span className="font-display-num text-xl font-extrabold text-stadium tabular-nums">
            {innings.totalRuns}/{innings.wickets}{' '}
            <span className="text-xs font-sans font-medium text-ink-muted">
              ({Math.floor((innings.legalBalls || 0) / 6)}.{(innings.legalBalls || 0) % 6} ov)
            </span>
          </span>
        </div>

        <div className="overflow-x-auto subtle-scrollbar">
          <table className="w-full text-sm text-left min-w-[440px]">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
              <tr>
                <th className="py-2.5 px-5 font-semibold">Batter</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">R</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">B</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">4s</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">6s</th>
                <th className="py-2.5 px-5 text-right font-semibold">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {battersToShow.map((b) => {
                const isAtCrease = activeBatterIds.has(b.id) && !b.out;
                const isStriker = scoreboard?.currentBatter?.id === b.id && isAtCrease;
                const isExpanded = expandedBatterId === b.id;
                const boundaryRuns = (b.fours || 0) * 4 + (b.sixes || 0) * 6;
                const runningRuns = Math.max(0, (b.runs || 0) - boundaryRuns);
                const denom = Math.max(1, b.runs || 0);
                return (
                  <Fragment key={b.id}>
                    <tr
                      onClick={() => setExpandedBatterId(isExpanded ? null : b.id)}
                      className={`cursor-pointer transition-colors ${
                        isAtCrease ? 'bg-stadium-soft/45 hover:bg-stadium-soft/65' : 'hover:bg-canvas/60'
                      }`}
                    >
                      <td className="py-2.5 px-5">
                        <div className="font-semibold text-navy flex items-center gap-1.5">
                          <span>{b.name}</span>
                          {isStriker && (
                            <span className="text-gold-deep font-extrabold" title="On strike">
                              *
                            </span>
                          )}
                          {isAtCrease && (
                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-stadium text-white">
                              Batting
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-ink-muted">{b.dismissal}</div>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-display-num text-lg font-extrabold text-navy tabular-nums">
                        {b.runs}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-ink-muted tabular-nums">
                        {b.balls}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-stadium font-medium tabular-nums">
                        {b.fours}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-gold-deep font-medium tabular-nums">
                        {b.sixes}
                      </td>
                      <td className="py-2.5 px-5 text-right tabular-nums text-xs font-semibold">
                        {Number(b.strikeRate || 0).toFixed(1)}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-canvas/80">
                        <td colSpan={6} className="px-5 py-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-1.5 tabular-nums">
                            <span className="font-semibold text-navy">
                              Match Run Split ({b.runs} runs)
                            </span>
                            <span className="text-ink-muted">
                              4s: {(b.fours || 0) * 4}r · 6s: {(b.sixes || 0) * 6}r · Running:{' '}
                              {runningRuns}r
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden flex">
                            <div
                              className="bg-electric h-full"
                              style={{ width: `${(runningRuns / denom) * 100}%` }}
                            />
                            <div
                              className="bg-stadium h-full"
                              style={{ width: `${(((b.fours || 0) * 4) / denom) * 100}%` }}
                            />
                            <div
                              className="bg-gold h-full"
                              style={{ width: `${(((b.sixes || 0) * 6) / denom) * 100}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 bg-canvas border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted tabular-nums">
          <span>
            Extras: <strong className="text-navy">{innings.extras?.total || 0}</strong> (wd{' '}
            {innings.extras?.wides || 0}, nb {innings.extras?.noBalls || 0})
          </span>
          <span>
            Current Partnership:{' '}
            <strong className="text-navy">
              {innings.partnership?.runs || 0} runs ({innings.partnership?.balls || 0} balls)
            </strong>
          </span>
        </div>

        {yetToBat.length > 0 && (
          <div className="px-5 py-2.5 border-t border-line text-xs text-ink-muted">
            <span className="font-bold text-navy">Yet to bat: </span>
            {yetToBat.map((b) => b.name).join(', ')}
          </div>
        )}
      </div>

      {/* Bowling Table */}
      <div className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
        <div className="px-5 py-3.5 bg-canvas border-b border-line flex items-center gap-2.5">
          <TeamCrest team={innings.bowlingTeam} size={26} />
          <h3 className="font-display text-lg font-bold uppercase text-navy">
            {innings.bowlingTeam?.name} Bowling
          </h3>
        </div>
        <div className="overflow-x-auto subtle-scrollbar">
          <table className="w-full text-sm text-left min-w-[440px]">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
              <tr>
                <th className="py-2.5 px-5 font-semibold">Bowler</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">O</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">R</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">W</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">WD</th>
                <th className="py-2.5 px-2.5 text-right font-semibold">NB</th>
                <th className="py-2.5 px-5 text-right font-semibold">Econ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {bowlersToShow.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-5 px-5 text-xs text-ink-muted text-center">
                    No bowling figures recorded yet.
                  </td>
                </tr>
              ) : (
                bowlersToShow.map((bw) => {
                  const isCurrent = activeBowlerId === bw.id;
                  return (
                    <tr
                      key={bw.id}
                      className={isCurrent ? 'bg-electric-soft/50' : 'hover:bg-canvas/60'}
                    >
                      <td className="py-2.5 px-5 font-semibold text-navy flex items-center gap-1.5">
                        <span>{bw.name}</span>
                        {isCurrent && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-electric text-white">
                            Bowling
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">{bw.overs}</td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">{bw.runsConceded}</td>
                      <td className="py-2.5 px-2.5 text-right font-display-num text-lg font-extrabold text-live tabular-nums">
                        {bw.wickets}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-ink-muted tabular-nums">
                        {bw.wides}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-ink-muted tabular-nums">
                        {bw.noBalls}
                      </td>
                      <td className="py-2.5 px-5 text-right tabular-nums text-xs font-semibold">
                        {Number(bw.economy || 0).toFixed(2)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {innings.fallOfWickets?.length > 0 && (
        <div className="bg-surface border border-line rounded-xl p-5 shadow-card">
          <h3 className="font-display text-base font-bold uppercase text-navy mb-2.5">
            Fall of Wickets
          </h3>
          <div className="flex flex-wrap gap-2">
            {innings.fallOfWickets.map((fow) => (
              <span
                key={`${fow.wicket}-${fow.overs}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50/70 border border-red-200 text-xs tabular-nums"
              >
                <strong className="text-live font-bold">
                  {fow.score}-{fow.wicket}
                </strong>
                <span className="font-semibold text-navy">{fow.batter}</span>
                <span className="text-ink-muted">({fow.overs} ov)</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
