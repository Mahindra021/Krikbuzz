import { Wifi, WifiOff, RefreshCw } from 'lucide-react';

export default function ConnectionBadge({ status = 'connecting', dark = false, compact = false }) {
  if (status === 'live') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide uppercase ${
          dark
            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
            : 'bg-stadium-soft text-stadium border border-emerald-200'
        }`}
        title="Connected to live ball-by-ball WebSocket stream"
      >
        <span className="w-2 h-2 rounded-full bg-live animate-pulse" aria-hidden="true" />
        <span>Live</span>
      </span>
    );
  }

  if (status === 'reconnecting' || status === 'connecting') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
          dark
            ? 'bg-gold/15 text-gold border border-gold/30'
            : 'bg-amber-50 text-amber-900 border border-amber-200'
        }`}
      >
        <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
        <span>{compact ? 'Sync' : status === 'connecting' ? 'Connecting' : 'Reconnecting'}</span>
      </span>
    );
  }

  if (status === 'offline') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
          dark
            ? 'bg-red-500/15 text-red-300 border border-red-400/30'
            : 'bg-red-50 text-danger border border-red-200'
        }`}
      >
        <WifiOff className="w-3 h-3" aria-hidden="true" />
        <span>Offline</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
        dark
          ? 'bg-white/10 text-slate-300 border border-white/15'
          : 'bg-slate-100 text-ink-muted border border-line'
      }`}
    >
      <Wifi className="w-3 h-3" aria-hidden="true" />
      <span>Idle</span>
    </span>
  );
}
