export function getBallChipMeta(ball) {
  if (!ball) return { label: '-', cls: 'bg-slate-100 text-ink-muted border-line' };
  if (ball.isWicket || ball.deliveryType === 'wicket') {
    return { label: 'W', cls: 'bg-live text-white border-live' };
  }
  if (ball.deliveryType === 'six') {
    return { label: '6', cls: 'bg-pitch-deep text-white border-pitch-deep' };
  }
  if (ball.deliveryType === 'four') {
    return { label: '4', cls: 'bg-pitch text-white border-pitch' };
  }
  if (ball.deliveryType === 'wide') {
    return { label: 'WD', cls: 'bg-amber-50 text-amber-900 border-amber-300' };
  }
  if (ball.deliveryType === 'noball') {
    return { label: 'NB', cls: 'bg-amber-50 text-amber-900 border-amber-300' };
  }
  if (ball.totalRuns === 0) {
    return { label: '0', cls: 'bg-slate-100 text-ink-muted border-line' };
  }
  return {
    label: String(ball.totalRuns),
    cls: 'bg-surface text-ink border-line',
  };
}

export default function BallChip({ ball, size = 'md' }) {
  const { label, cls } = getBallChipMeta(ball);
  const sizeClass =
    size === 'sm'
      ? 'min-w-[26px] h-[26px] text-[11px] px-1'
      : 'min-w-[32px] h-[32px] text-xs px-1.5';

  return (
    <span
      className={`inline-flex items-center justify-center rounded font-bold tabular-nums border shrink-0 ${sizeClass} ${cls}`}
      aria-label={`Ball outcome ${label}`}
    >
      {label}
    </span>
  );
}
