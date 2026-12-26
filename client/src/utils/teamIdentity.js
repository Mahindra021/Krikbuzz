export const TEAM_IDENTITIES = {
  MMV: {
    shortName: 'MMV',
    name: 'Mumbai Mavericks',
    primary: '#087F5B',
    secondary: '#F4B942',
    surface: '#E6F4EF',
    motif: 'wave',
  },
  BST: {
    shortName: 'BST',
    name: 'Bengaluru Strikers',
    primary: '#2563EB',
    secondary: '#F4B942',
    surface: '#EFF6FF',
    motif: 'bolt',
  },
  JRX: {
    shortName: 'JRX',
    name: 'Jaipur Royals XI',
    primary: '#B45309',
    secondary: '#F4B942',
    surface: '#FEF3C7',
    motif: 'crown',
  },
  CMN: {
    shortName: 'CMN',
    name: 'Chennai Mariners',
    primary: '#0E7490',
    secondary: '#F4B942',
    surface: '#ECFEFF',
    motif: 'compass',
  },
};

const FALLBACK_COLORS = [
  { primary: '#087F5B', secondary: '#F4B942', surface: '#E6F4EF' },
  { primary: '#2563EB', secondary: '#F4B942', surface: '#EFF6FF' },
  { primary: '#B45309', secondary: '#F4B942', surface: '#FEF3C7' },
  { primary: '#0E7490', secondary: '#F4B942', surface: '#ECFEFF' },
];

export function getTeamIdentity(team) {
  const shortName = (team?.shortName || team || 'TM').toUpperCase();
  if (TEAM_IDENTITIES[shortName]) {
    return {
      ...TEAM_IDENTITIES[shortName],
      name: team?.name || TEAM_IDENTITIES[shortName].name,
    };
  }
  const hash = shortName.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const palette = FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
  return {
    shortName: shortName.slice(0, 3),
    name: team?.name || shortName,
    primary: team?.color || palette.primary,
    secondary: palette.secondary,
    surface: palette.surface,
    motif: 'shield',
  };
}

export function getUserInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getFirstName(name = '') {
  return String(name).trim().split(/\s+/)[0] || 'Fan';
}
