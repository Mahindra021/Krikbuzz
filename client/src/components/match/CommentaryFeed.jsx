import { useState, useMemo, useRef } from 'react';
import { Sparkles, Clock, FileText, ArrowUp } from 'lucide-react';
import BallChip from '../common/BallChip.jsx';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'boundaries', label: 'Boundaries' },
  { id: 'wickets', label: 'Wickets' },
  { id: 'moments', label: 'Key Moments' },
];

function CommentaryStatusTag({ status }) {
  if (status === 'ai') {
    return (
      <span
        className="inline-flex items-center gap-1 text-[10px] font-bold text-electric bg-electric-soft border border-blue-200 px-1.5 py-0.5 rounded"
        title="Generated asynchronously by Google Gemini"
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
        title="Live deterministic note while AI commentary is queued"
      >
        <Clock className="w-2.5 h-2.5" aria-hidden="true" />
        Live
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded"
      title="Standard factual commentary (AI fallback)"
    >
      <FileText className="w-2.5 h-2.5" aria-hidden="true" />
      Standard
    </span>
  );
}

export default function CommentaryFeed({ balls = [], compact = false }) {
  const [filter, setFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(compact ? 10 : 25);
  const topRef = useRef(null);

  const filtered = useMemo(() => {
    if (filter === 'boundaries') {
      return balls.filter((b) => b.deliveryType === 'four' || b.deliveryType === 'six');
    }
    if (filter === 'wickets') {
      return balls.filter((b) => b.isWicket || b.deliveryType === 'wicket');
    }
    if (filter === 'moments') {
      return balls.filter(
        (b) =>
          b.isWicket ||
          b.deliveryType === 'six' ||
          b.deliveryType === 'four' ||
          b.overCompleted ||
          b.inningsCompleted ||
          b.matchCompleted,
      );
    }
    return balls;
  }, [balls, filter]);

  const shown = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  return (
    <section
      aria-label="Ball-by-ball commentary"
      className="bg-surface border border-line rounded-xl shadow-card overflow-hidden"
    >
      <div
        ref={topRef}
        className="px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-2.5"
      >
        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-navy leading-none">
            Ball-by-Ball Commentary
          </h2>
          <p className="text-[11px] text-ink-muted mt-0.5">
            Instant live notes enhanced asynchronously by AI
          </p>
        </div>

        <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Filter commentary">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFilter(f.id);
                setVisibleCount(compact ? 10 : 25);
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                filter === f.id
                  ? 'bg-navy text-white'
                  : 'bg-canvas text-ink-muted hover:text-ink hover:bg-slate-200/70'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="p-8 text-center text-sm text-ink-muted">
          {balls.length === 0
            ? 'Waiting for deliveries to begin…'
            : `No ${filter} recorded in recent deliveries yet.`}
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {shown.map((ball) => {
            const isSix = ball.deliveryType === 'six';
            const isFour = ball.deliveryType === 'four';
            const rowClass = ball.isWicket
              ? 'bg-red-50/65 border-l-4 border-l-live'
              : isSix
                ? 'bg-gold-soft/65 border-l-4 border-l-gold'
                : isFour
                  ? 'bg-stadium-soft/55 border-l-4 border-l-stadium'
                  : 'border-l-4 border-l-transparent';

            return (
              <li key={ball.seq} className={`px-4 py-3 ${rowClass}`}>
                {ball.overCompleted && (
                  <div className="mb-2.5 px-3 py-1.5 rounded-lg bg-navy text-white text-[11px] font-semibold flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    <span className="uppercase tracking-wider">
                      End of Over {ball.over} · Innings {ball.innings}
                    </span>
                    <span className="text-gold font-bold">
                      {ball.scoreSnapshot?.score}/{ball.scoreSnapshot?.wickets} · CRR{' '}
                      {Number(ball.scoreSnapshot?.runRate || 0).toFixed(2)}
                    </span>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center gap-1 shrink-0 w-11 pt-0.5">
                    <BallChip ball={ball} size="sm" />
                    <span className="text-[11px] font-bold text-navy tabular-nums">
                      {ball.ballLabel}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-navy truncate">
                        {ball.bowler?.name} to {ball.batter?.name}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-bold text-ink-muted tabular-nums">
                          {ball.scoreSnapshot?.score}/{ball.scoreSnapshot?.wickets}
                        </span>
                        <CommentaryStatusTag status={ball.commentaryStatus} />
                      </div>
                    </div>
                    <p className="text-sm text-ink leading-snug">{ball.commentary}</p>
                    {ball.isWicket && ball.wicketDetails && (
                      <p className="text-xs font-bold text-danger mt-1">
                        OUT · {ball.wicketDetails.batterName} ({ball.wicketDetails.kind} b{' '}
                        {ball.wicketDetails.bowlerName})
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {(hasMore || (!compact && visibleCount > 25)) && (
        <div className="px-4 py-3 bg-canvas border-t border-line flex items-center justify-between gap-2">
          {hasMore ? (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 20)}
              className="text-xs font-bold text-stadium hover:underline"
            >
              Load older deliveries ({filtered.length - visibleCount} more)
            </button>
          ) : (
            <span className="text-xs text-ink-muted">Showing all loaded deliveries</span>
          )}
          <button
            type="button"
            onClick={() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="inline-flex items-center gap-1 text-xs font-semibold text-electric hover:underline"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            Jump to latest
          </button>
        </div>
      )}
    </section>
  );
}
