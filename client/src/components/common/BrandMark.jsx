export default function BrandMark({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="44" height="44" rx="11" fill="#0A1420" />
      <rect
        x="1"
        y="1"
        width="42"
        height="42"
        rx="10"
        stroke="#F4B942"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <circle cx="22" cy="22" r="13.5" fill="#087F5B" stroke="#F4B942" strokeWidth="1.9" />
      <path
        d="M14.8 13.5C19.2 18 19.2 26 14.8 30.5"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeDasharray="2.2 2.2"
      />
      <path
        d="M29.2 13.5C24.8 18 24.8 26 29.2 30.5"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeDasharray="2.2 2.2"
      />
      <circle cx="22" cy="22" r="2.8" fill="#F4B942" />
    </svg>
  );
}
