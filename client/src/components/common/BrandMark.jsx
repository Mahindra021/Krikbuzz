export default function BrandMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="10" fill="#104B3C" />
      <circle cx="20" cy="20" r="12" fill="#176B52" stroke="#D69E35" strokeWidth="1.8" />
      <path
        d="M14 12.5C17.2 16 17.2 24 14 27.5"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
      <path
        d="M26 12.5C22.8 16 22.8 24 26 27.5"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
      <circle cx="20" cy="20" r="2.4" fill="#D69E35" />
    </svg>
  );
}
