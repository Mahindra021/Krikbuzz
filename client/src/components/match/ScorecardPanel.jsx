import { useState, useEffect } from 'react';

export default function ScorecardPanel({ match }) {
  const inningsList = match?.inningsState || [];
  const [selectedInnings, setSelectedInnings] = useState(match?.currentInnings || 1);

  useEffect(() => {
    if (match?.currentInnings && inningsList.length >= match.currentInnings) {
      setSelectedInnings(match.currentInnings);
    }
  }, [match?.cycleId, match?.currentInnings, inningsList.length]);

  const innings = inningsList[selectedInnings - 1] || inningsList[0];

  if (!innings) {
    return (
      <div className="bg-surface border border-line rounded-lg p-6 text-sm text-ink-muted">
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

  return (
    <section aria-label="Detailed scorecard" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {inningsList.map((inn) => (
          <button
            key={inn.innings}
            type="button"
            onClick={() => setSelectedInnings(inn.innings)}
            className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border transition-colors ${
              selectedInnings === inn.innings
                ? 'bg-pitch text-white border-pitch'
                : 'bg-surface text-ink border-line hover:bg-slate-50'
            }`}
          >
            {inn.battingTeam?.shortName} Innings {inn.innings} · {inn.totalRuns}/{inn.wickets}
          </button>
        ))}
      </div>

      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-ink">
            {innings.battingTeam?.name} Batting
          </h3>
          <span className="text-xs font-semibold text-pitch-deep tabular-nums">
            {innings.totalRuns}/{innings.wickets} ({Math.floor((innings.legalBalls || 0) / 6)}.
            {(innings.legalBalls || 0) % 6} ov)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Batter</th>
                <th className="py-2.5 px-2 text-right font-semibold">R</th>
                <th className="py-2.5 px-2 text-right font-semibold">B</th>
                <th className="py-2.5 px-2 text-right font-semibold">4s</th>
                <th className="py-2.5 px-2 text-right font-semibold">6s</th>
                <th className="py-2.5 px-4 text-right font-semibold">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {battersToShow.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-ink">{b.name}</div>
                    <div className="text-xs text-ink-muted">{b.dismissal}</div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-bold tabular-nums">{b.runs}</td>
                  <td className="py-2.5 px-2 text-right text-ink-muted tabular-nums">{b.balls}</td>
                  <td className="py-2.5 px-2 text-right text-ink-muted tabular-nums">{b.fours}</td>
                  <td className="py-2.5 px-2 text-right text-ink-muted tabular-nums">{b.sixes}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums">
                    {Number(b.strikeRate || 0).toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="tabular-nums">
            Extras: <strong className="text-ink">{innings.extras?.total || 0}</strong> (wd{' '}
            {innings.extras?.wides || 0}, nb {innings.extras?.noBalls || 0})
          </span>
          <span className="tabular-nums">
            Partnership:{' '}
            <strong className="text-ink">
              {innings.partnership?.runs || 0} ({innings.partnership?.balls || 0})
            </strong>
          </span>
        </div>

        {yetToBat.length > 0 && (
          <div className="px-4 py-2.5 border-t border-line text-xs text-ink-muted">
            <span className="font-semibold text-ink">Yet to bat: </span>
            {yetToBat.map((b) => b.name).join(', ')}
          </div>
        )}
      </div>

      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-line">
          <h3 className="font-display font-bold text-sm text-ink">
            {innings.bowlingTeam?.name} Bowling
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Bowler</th>
                <th className="py-2.5 px-2 text-right font-semibold">O</th>
                <th className="py-2.5 px-2 text-right font-semibold">R</th>
                <th className="py-2.5 px-2 text-right font-semibold">W</th>
                <th className="py-2.5 px-2 text-right font-semibold">WD</th>
                <th className="py-2.5 px-2 text-right font-semibold">NB</th>
                <th className="py-2.5 px-4 text-right font-semibold">Econ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {bowlersToShow.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-4 px-4 text-xs text-ink-muted text-center">
                    No bowling figures recorded yet.
                  </td>
                </tr>
              ) : (
                bowlersToShow.map((bw) => (
                  <tr key={bw.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-semibold text-ink">{bw.name}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{bw.overs}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{bw.runsConceded}</td>
                    <td className="py-2.5 px-2 text-right font-bold text-pitch-deep tabular-nums">
                      {bw.wickets}
                    </td>
                    <td className="py-2.5 px-2 text-right text-ink-muted tabular-nums">
                      {bw.wides}
                    </td>
                    <td className="py-2.5 px-2 text-right text-ink-muted tabular-nums">
                      {bw.noBalls}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums">
                      {Number(bw.economy || 0).toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {innings.fallOfWickets?.length > 0 && (
        <div className="bg-surface border border-line rounded-lg p-4">
          <h3 className="font-display font-bold text-sm text-ink mb-2">Fall of wickets</h3>
          <div className="flex flex-wrap gap-2">
            {innings.fallOfWickets.map((fow) => (
              <span
                key={`${fow.wicket}-${fow.overs}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 border border-line text-xs tabular-nums"
              >
                <strong className="text-danger">
                  {fow.score}-{fow.wicket}
                </strong>
                <span className="text-ink">{fow.batter}</span>
                <span className="text-ink-muted">({fow.overs})</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
