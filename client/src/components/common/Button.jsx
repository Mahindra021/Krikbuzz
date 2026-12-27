import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-navy text-white hover:bg-navy-soft border border-navy shadow-sm',
  stadium: 'bg-stadium text-white hover:bg-stadium-deep border border-stadium shadow-sm',
  gold: 'bg-gold text-navy hover:bg-amber-300 border border-gold-deep/20 shadow-sm',
  electric: 'bg-electric text-white hover:bg-blue-700 border border-electric shadow-sm',
  outline: 'bg-surface text-navy border border-line hover:bg-canvas hover:border-slate-300',
  ghost: 'bg-transparent text-ink-muted hover:text-navy hover:bg-canvas border border-transparent',
  danger: 'bg-red-50 text-danger border border-red-200 hover:bg-red-100',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-md',
  md: 'px-4 py-2 text-sm gap-2 rounded-lg',
  lg: 'px-5 py-2.5 text-sm gap-2 rounded-lg',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-electric focus-visible:ring-offset-1 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
