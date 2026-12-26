export default function StadiumArtwork({ className = '' }) {
  return (
    <svg
      viewBox="0 0 640 320"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <radialGradient id="floodLeft" cx="15%" cy="18%" r="48%">
          <stop offset="0%" stopColor="#F4B942" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#F4B942" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="floodRight" cx="85%" cy="16%" r="50%">
          <stop offset="0%" stopColor="#087F5B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#087F5B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pitchGlow" x1="0" y1="180" x2="0" y2="320" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#087F5B" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#087F5B" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      <rect width="640" height="320" fill="url(#floodLeft)" />
      <rect width="640" height="320" fill="url(#floodRight)" />

      {/* Floodlight towers */}
      <g opacity="0.28" stroke="#94A3B8" strokeWidth="1.5">
        <line x1="92" y1="54" x2="92" y2="195" />
        <rect x="74" y="42" width="36" height="12" rx="2" fill="#F4B942" fillOpacity="0.65" stroke="none" />
        <line x1="548" y1="54" x2="548" y2="195" />
        <rect x="530" y="42" width="36" height="12" rx="2" fill="#F4B942" fillOpacity="0.65" stroke="none" />
      </g>

      {/* Stadium bowl arcs */}
      <path
        d="M-20 230C120 140 520 140 660 230"
        stroke="#FFFFFF"
        strokeOpacity="0.08"
        strokeWidth="1.5"
      />
      <path
        d="M-20 250C120 170 520 170 660 250"
        stroke="#FFFFFF"
        strokeOpacity="0.06"
        strokeWidth="1"
      />

      {/* Outfield & 30-yard circle perspective */}
      <ellipse cx="320" cy="295" rx="340" ry="90" fill="url(#pitchGlow)" />
      <ellipse
        cx="320"
        cy="295"
        rx="200"
        ry="52"
        stroke="#FFFFFF"
        strokeOpacity="0.1"
        strokeWidth="1.2"
        strokeDasharray="6 6"
      />
      {/* Pitch strip */}
      <path
        d="M292 222H348L374 320H266L292 222Z"
        fill="#F4B942"
        fillOpacity="0.09"
        stroke="#F4B942"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      {/* Subtle stumps */}
      <g stroke="#F4B942" strokeWidth="1.5" strokeOpacity="0.45">
        <line x1="316" y1="208" x2="316" y2="223" />
        <line x1="320" y1="208" x2="320" y2="223" />
        <line x1="324" y1="208" x2="324" y2="223" />
      </g>
    </svg>
  );
}
