import { getTeamIdentity } from '../../utils/teamIdentity.js';

export default function TeamCrest({ team, size = 36, className = '' }) {
  const identity = getTeamIdentity(team);
  const fontSize = size <= 24 ? 9 : size <= 36 ? 11 : size <= 48 ? 13 : 16;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={`${identity.name} crest`}
    >
      <path
        d="M24 3L42 10V24.5C42 35.1 34.3 42.3 24 45.5C13.7 42.3 6 35.1 6 24.5V10L24 3Z"
        fill={identity.primary}
        stroke={identity.secondary}
        strokeWidth="2.4"
      />
      <path
        d="M24 6.8L38.4 12.4V24.2C38.4 32.5 32.2 38.4 24 41.3C15.8 38.4 9.6 32.5 9.6 24.2V12.4L24 6.8Z"
        fill="#FFFFFF"
        fillOpacity="0.1"
      />
      {identity.motif === 'wave' && (
        <path
          d="M12 31C16 28 20 34 24 31C28 28 32 34 36 31"
          stroke={identity.secondary}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
      {identity.motif === 'bolt' && (
        <path
          d="M26 10L20 19H25L22 26"
          stroke={identity.secondary}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.45"
        />
      )}
      {identity.motif === 'crown' && (
        <path
          d="M17 15L20 11L24 14L28 11L31 15H17Z"
          fill={identity.secondary}
          opacity="0.9"
        />
      )}
      {identity.motif === 'compass' && (
        <circle cx="24" cy="24" r="11" stroke={identity.secondary} strokeWidth="1.2" opacity="0.45" />
      )}
      <text
        x="24"
        y="27"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Barlow Condensed, Inter, sans-serif"
        fontWeight="800"
        fontSize={fontSize}
        letterSpacing="0.5"
      >
        {identity.shortName}
      </text>
    </svg>
  );
}
