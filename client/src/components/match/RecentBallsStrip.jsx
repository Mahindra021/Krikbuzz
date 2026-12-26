import { useState } from 'react';
import BallChip from '../common/BallChip.jsx';

export default function RecentBallsStrip({ balls = [] }) {
  const [selectedBall, setSelectedBall] = useState(null);

  // Take the latest 18 deliveries and group them chronologically by over.
  const chronological = balls.slice(0, 18).reverse();
  const latestSeq = chronological[chronological.length - 1]?.seq;

  const groups = [];
  for (const ball of chronological) {
    const key = `${ball.innings}-${ball.over}`;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = { key, innings: ball.innings, over: ball.over, runs: 0, balls: [] };
      groups.push(group);
    }
    group.runs += ball.totalRuns || 0;
    group.balls.push(ball);
  }

  return (
    <div className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
      <div className="px-4 py-2.5 flex items-center gap-3 overflow-x-auto subtle-scrollbar">
        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted shrink-0">
          This &amp; Recent Overs
        </span>
        {groups.length === 0 ? (
          <span className="text-xs text-ink-muted py-1">Waiting for the next delivery…</span>
        ) : (
          <div className="flex items-center gap-3 min-w-0">
            {groups.map((group) => (
              <div
                key={group.key}
                className="flex items-center gap-1.5 pr-3 border-r border-line last:border-r-0 shrink-0"
              >
                <div className="flex flex-col items-center mr-1">
                  <span className="text-[10px] font-bold text-navy tabular-nums">
                    OV {group.over}
                  </span>
                  <span className="text-[10px] text-ink-muted tabular-nums">{group.runs}r</span>
                </div>
                {group.balls.map((ball) => {
                  const isLatest = ball.seq === latestSeq;
                  const isSelected = selectedBall?.seq === ball.seq;
                  return (
                    <button
                      key={ball.seq}
                      type="button"
                      onClick={() => setSelectedBall(isSelected ? null : ball)}
                      className={`flex flex-col items-center gap-0.5 rounded-md p-0.5 transition-transform hover:-translate-y-0.5 ${
                        isSelected ? 'bg-electric-soft ring-1 ring-electric' : ''
                      }`}
                      title={`Over ${ball.ballLabel}: ${ball.commentary}`}
                    >
                      <BallChip ball={ball} size="sm" highlight={isLatest} />
                      <span className="text-[9px] text-ink-muted tabular-nums">
                        {ball.ballLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedBall && (
        <div className="px-4 py-2.5 bg-canvas border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs animate-event-flash">
          <div className="flex items-center gap-2.5 min-w-0">
            <BallChip ball={selectedBall} size="sm" />
            <div className="min-w-0">
              <span className="font-bold text-navy tabular-nums mr-1.5">
                {selectedBall.ballLabel}
              </span>
              <span className="font-semibold text-ink">
                {selectedBall.bowler?.name} to {selectedBall.batter?.name}:
              </span>{' '}
              <span className="text-ink-muted">{selectedBall.commentary}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedBall(null)}
            className="text-[11px] font-semibold text-electric hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
