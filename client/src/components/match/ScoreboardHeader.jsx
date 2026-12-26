import { Radio } from 'lucide-react';

export default function ScoreboardHeader({ scoreboard }) {
  if (!scoreboard) {
    return (
      <div className="bg-pitch-deep text-white rounded-lg p-6 animate-pulse">
        <div className="h-4 w-40 bg-white/15 rounded mb-3" />
        <div className="h-10 w-56 bg-white/20 rounded mb-2" />
        <div className="h-4 w-72 bg-white/15 rounded" />
      </div>
    );
  }

  const isCompleted = scoreboard.status === 'completed';

  return (
    <section
      aria-label="Live scoreboard"
      className="bg-pitch-deep text-white rounded-lg border border-pitch-deep overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-2.5 bg-black/15 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {!isCompleted ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <span className="w-2 h-2 rounded-full bg-live animate-pulse" aria-hidden="true" />
              LIVE
            </span>
          ) : (
            <span className="font-semibold text-amber-accent uppercase">Match Complete</span>
          )}
          <span className="text-white/40">|</span>
          <span className="text-white/80 truncate">{scoreboard.venue}</span>
        </div>
        <div className="flex items-center gap-2 text-white/75 shrink-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 text-[11px] font-medium">
            <Radio className="w-3 h-3 text-amber-accent" aria-hidden="true" />
            Simulated T20 · Cycle {scoreboard.cycleNumber || 1}
          </span>
          <span className="tabular-nums text-[11px] text-white/60">
            Seq #{scoreboard.lastSeq || 0}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-6 space-y-2">
          <div className="flex items-center gap-2 text-sm text-white/80">
            <span className="px-1.5 py-0.5 rounded bg-white/15 text-[11px] font-bold tracking-wide">
              {scoreboard.battingTeam?.shortName}
            </span>
            <span className="font-semibold text-white">{scoreboard.battingTeam?.name}</span>
            <span className="text-white/50 text-xs">vs {scoreboard.bowlingTeam?.shortName}</span>
          </div>

          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
              {scoreboard.score}/{scoreboard.wickets}
            </span>
            <span className="text-lg sm:text-xl font-medium text-white/80 tabular-nums">
              ({scoreboard.displayOvers} ov)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-white/80 tabular-nums">
            <span>
              Innings <strong className="text-white">{scoreboard.currentInnings}</strong>/2
            </span>
            <span>
              CRR <strong className="text-white">{Number(scoreboard.runRate || 0).toFixed(2)}</strong>
            </span>
            {scoreboard.target !== null && (
              <span>
                Target <strong className="text-amber-accent">{scoreboard.target}</strong>
              </span>
            )}
            {scoreboard.requiredRunRate !== null && !isCompleted && (
              <span>
                RRR <strong className="text-white">{Number(scoreboard.requiredRunRate).toFixed(2)}</strong>
              </span>
            )}
          </div>

          {isCompleted && scoreboard.result ? (
            <p className="text-sm font-semibold text-amber-accent pt-1">{scoreboard.result}</p>
          ) : scoreboard.currentInnings === 2 && scoreboard.runsRequired !== null ? (
            <p className="text-sm text-amber-accent font-medium pt-1 tabular-nums">
              Need {scoreboard.runsRequired} run{scoreboard.runsRequired === 1 ? '' : 's'} from{' '}
              {scoreboard.remainingBalls} ball{scoreboard.remainingBalls === 1 ? '' : 's'}
            </p>
          ) : null}
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="bg-white/10 rounded-md p-3 space-y-1.5">
            <div className="text-[11px] uppercase tracking-wider text-white/60 font-semibold">
              Batters at crease
            </div>
            {scoreboard.currentBatter && (
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold truncate">
                  {scoreboard.currentBatter.name}
                  <span className="text-amber-accent ml-1">*</span>
                </span>
                <span className="tabular-nums shrink-0 font-semibold">
                  {scoreboard.currentBatter.runs}{' '}
                  <span className="text-white/65 font-normal">
                    ({scoreboard.currentBatter.balls})
                  </span>
                </span>
              </div>
            )}
            {scoreboard.nonStriker && (
              <div className="flex items-center justify-between gap-2 text-white/80">
                <span className="truncate">{scoreboard.nonStriker.name}</span>
                <span className="tabular-nums shrink-0">
                  {scoreboard.nonStriker.runs}{' '}
                  <span className="text-white/60">({scoreboard.nonStriker.balls})</span>
                </span>
              </div>
            )}
            {scoreboard.partnership && (
              <div className="pt-1 border-t border-white/10 text-[11px] text-white/70 tabular-nums">
                Partnership: {scoreboard.partnership.runs} ({scoreboard.partnership.balls})
              </div>
            )}
          </div>

          <div className="bg-white/10 rounded-md p-3 space-y-1.5">
            <div className="text-[11px] uppercase tracking-wider text-white/60 font-semibold">
              Current bowler
            </div>
            {scoreboard.currentBowler ? (
              <>
                <div className="font-semibold truncate">{scoreboard.currentBowler.name}</div>
                <div className="flex items-center justify-between text-white/85 tabular-nums">
                  <span>
                    {scoreboard.currentBowler.wickets}/{scoreboard.currentBowler.runsConceded}
                  </span>
                  <span className="text-white/65">
                    {scoreboard.currentBowler.overs} ov · Econ{' '}
                    {Number(scoreboard.currentBowler.economy || 0).toFixed(2)}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-white/65">Waiting for bowler</div>
            )}
            <div className="pt-1 border-t border-white/10 text-[11px] text-white/70 tabular-nums">
              Extras: {scoreboard.extras?.total || 0} (wd {scoreboard.extras?.wides || 0}, nb{' '}
              {scoreboard.extras?.noBalls || 0})
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
