export function getBallChipMeta(ball) {
  if (!ball) {
    return { label: '-', title: 'Pending', cls: 'bg-slate-100 text-ink-muted border-line' };
  }
  if (ball.isWicket || ball.deliveryType === 'wicket') {
    return {
      label: 'W',
      title: 'Wicket',
      cls: 'bg-live text-white border-live shadow-sm',
    };
  }
  if (ball.deliveryType === 'six') {
    return {
      label: '6',
      title: 'Six',
      cls: 'bg-gold text-navy border-gold-deep/40 shadow-sm',
    };
  }
  if (ball.deliveryType === 'four') {
    return {
      label: '4',
      title: 'Four',
      cls: 'bg-stadium text-white border-stadium shadow-sm',
    };
  }
  if (ball.deliveryType === 'wide') {
    return {
      label: 'WD',
      title: 'Wide (1 extra, not a legal ball)',
      cls: 'bg-amber-50 text-amber-900 border-amber-300',
    };
  }
  if (ball.deliveryType === 'noball') {
    return {
      label: 'NB',
      title: 'No ball (1 extra, not a legal ball)',
      cls: 'bg-amber-50 text-amber-900 border-amber-300',
    };
  }
  if (ball.totalRuns === 0) {
    return {
      label: '•',
      title: 'Dot ball (0 runs)',
      cls: 'bg-slate-100 text-slate-500 border-slate-200',
    };
  }
  return {
    label: String(ball.totalRuns),
    title: `${ball.totalRuns} run${ball.totalRuns === 1 ? '' : 's'}`,
    cls: 'bg-white text-navy border-slate-300',
  };
}

export default function BallChip({ ball, size = 'md', highlight = false }) {
  const { label, title, cls } = getBallChipMeta(ball);
  const sizeClass =
    size === 'sm'
      ? 'min-w-[26px] h-[26px] text-[11px] px-1'
      : size === 'lg'
        ? 'min-w-[36px] h-[36px] text-sm px-2'
        : 'min-w-[30px] h-[30px] text-xs px-1.5';

  return (
    <span
      title={title}
      className={`inline-flex items-center justify-center rounded-md font-bold tabular-nums border shrink-0 transition-transform ${sizeClass} ${cls} ${
        highlight ? 'ring-2 ring-gold ring-offset-1 animate-event-flash' : ''
      }`}
      aria-label={title}
    >
      {label}
    </span>
  );
}
