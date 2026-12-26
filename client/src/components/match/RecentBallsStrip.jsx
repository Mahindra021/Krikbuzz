import BallChip from '../common/BallChip.jsx';

export default function RecentBallsStrip({ balls = [] }) {
  const recent = balls.slice(0, 14).reverse();

  return (
    <div className="bg-surface border border-line rounded-lg px-4 py-2.5 flex items-center gap-3 overflow-x-auto">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted shrink-0">
        Recent
      </span>
      <div className="flex items-center gap-1.5 min-w-0">
        {recent.length === 0 ? (
          <span className="text-xs text-ink-muted">Waiting for the next delivery…</span>
        ) : (
          recent.map((ball) => (
            <div
              key={ball.seq}
              className="flex flex-col items-center gap-0.5 shrink-0"
              title={`Over ${ball.ballLabel}: ${ball.commentary}`}
            >
              <BallChip ball={ball} size="sm" />
              <span className="text-[10px] text-ink-muted tabular-nums">{ball.ballLabel}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
