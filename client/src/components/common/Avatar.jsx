import { getUserInitials } from '../../utils/teamIdentity.js';

const AVATAR_TONES = [
  'bg-stadium text-white',
  'bg-electric text-white',
  'bg-navy text-gold',
  'bg-amber-600 text-white',
  'bg-cyan-700 text-white',
  'bg-rose-700 text-white',
];

function toneForName(name = '') {
  const hash = String(name)
    .split('')
    .reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export default function Avatar({ name = '', size = 'md', highlight = false, className = '' }) {
  const sizeCls =
    size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
        ? 'w-11 h-11 text-sm'
        : size === 'xl'
          ? 'w-14 h-14 text-base'
          : 'w-8 h-8 text-xs';

  const tone = highlight ? 'bg-gold text-navy' : toneForName(name);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-bold shrink-0 select-none ${sizeCls} ${tone} ${className}`}
      aria-hidden="true"
    >
      {getUserInitials(name)}
    </span>
  );
}
