import { Sparkles, Clock, AlertCircle } from 'lucide-react';
import BallChip from '../common/BallChip.jsx';

function CommentaryStatusTag({ status }) {
  if (status === 'ai') {
    return (
      <span
        className="inline-flex items-center gap-1 text-[10px] font-medium text-pitch bg-pitch-soft px-1.5 py-0.5 rounded"
        title="AI-generated commentary"
      >
        <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
        AI
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span
        className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-muted bg-slate-100 px-1.5 py-0.5 rounded"
        title="Awaiting AI commentary"
      >
        <Clock className="w-2.5 h-2.5" aria-hidden="true" />
        Live note
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-muted bg-slate-100 px-1.5 py-0.5 rounded"
      title="Deterministic factual fallback commentary"
    >
      <AlertCircle className="w-2.5 h-2.5" aria-hidden="true" />
      Standard
    </span>
  );
}

export default function CommentaryFeed({ balls = [], compact = false }) {
  const displayBalls = compact ? balls.slice(0, 12) : balls;

  return (
    <section
      aria-label="Ball-by-ball commentary"
      className="bg-surface border border-line rounded-lg overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-sm text-ink">Ball-by-ball commentary</h2>
          <p className="text-xs text-ink-muted">
            Instant factual updates enhanced asynchronously with AI
          </p>
        </div>
        <span className="text-[11px] font-medium text-ink-muted tabular-nums">
          {displayBalls.length} shown
        </span>
      </div>

      {displayBalls.length === 0 ? (
        <div className="p-8 text-center text-sm text-ink-muted">
          Waiting for deliveries to begin…
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {displayBalls.map((ball) => {
            const isBoundary = ball.deliveryType === 'four' || ball.deliveryType === 'six';
            const rowHighlight = ball.isWicket
              ? 'bg-red-50/40'
              : isBoundary
                ? 'bg-pitch-soft/35'
                : '';

            return (
              <li key={ball.seq} className={`px-4 py-3 ${rowHighlight}`}>
                {ball.overCompleted && (
                  <div className="mb-2 px-2.5 py-1 rounded bg-slate-100 border border-line text-[11px] font-semibold text-ink flex items-center justify-between tabular-nums">
                    <span>
                      End of Over {ball.over} (Innings {ball.innings})
                    </span>
                    <span>
                      {ball.scoreSnapshot?.score}/{ball.scoreSnapshot?.wickets} · CRR{' '}
                      {Number(ball.scoreSnapshot?.runRate || 0).toFixed(2)}
                    </span>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center gap-1 shrink-0 w-10">
                    <span className="text-xs font-bold text-ink tabular-nums">
                      {ball.ballLabel}
                    </span>
                    <BallChip ball={ball} size="sm" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-ink truncate">
                        {ball.bowler?.name} to {ball.batter?.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <CommentaryStatusTag status={ball.commentaryStatus} />
                        <span className="text-[10px] text-ink-muted tabular-nums">#{ball.seq}</span>
                      </div>
                    </div>
                    <p className="text-sm text-ink leading-snug">{ball.commentary}</p>
                    {ball.isWicket && ball.wicketDetails && (
                      <p className="text-xs font-medium text-danger mt-1">
                        Out: {ball.wicketDetails.batterName} ({ball.wicketDetails.kind})
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
