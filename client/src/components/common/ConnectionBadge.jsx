import { Wifi, WifiOff, RefreshCw } from 'lucide-react';

export default function ConnectionBadge({ status = 'connecting', compact = false }) {
  if (status === 'live') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-emerald-50 text-win border border-emerald-200"
        title="Connected to live ball-by-ball stream"
      >
        <span className="w-2 h-2 rounded-full bg-live animate-pulse" aria-hidden="true" />
        <span>Live</span>
      </span>
    );
  }

  if (status === 'reconnecting' || status === 'connecting') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-amber-50 text-amber-900 border border-amber-200">
        <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
        <span>{compact ? 'Syncing' : status === 'connecting' ? 'Connecting' : 'Reconnecting'}</span>
      </span>
    );
  }

  if (status === 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-red-50 text-danger border border-red-200">
        <WifiOff className="w-3 h-3" aria-hidden="true" />
        <span>Offline</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-slate-100 text-ink-muted border border-line">
      <Wifi className="w-3 h-3" aria-hidden="true" />
      <span>Idle</span>
    </span>
  );
}
