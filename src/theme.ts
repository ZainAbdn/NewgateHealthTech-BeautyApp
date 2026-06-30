// src/theme.ts — Newgate theme tokens (light default + dark)
//
// Brand teal + semantic colors stay identical across modes. Only neutral
// surfaces / text invert. `C` is the LIGHT palette (back-compat for static
// importers); themed screens read the active palette via useTheme().

const BRAND = {
  teal: '#15B6A0',
  tealBright: '#3FE0C6',
  tealSoft: '#E4F6F2',
  tealDeep: '#0E7E70',
  lavender: '#EFEAFB',
  lavenderInk: '#7C6BD0',
  peach: '#FCEFE7',
  peachInk: '#D98A5E',
  good: '#15B6A0',
  caution: '#E0A53D',
  concern: '#E37A66',
  onTeal: '#FFFFFF',
};

export const LIGHT_COLORS = {
  ...BRAND,
  bg: '#F3F5F6',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F9F9',
  border: '#E7ECEB',
  textPrimary: '#16201D',
  textSecondary: '#5B6B66',
  textMuted: '#9BA8A3',
  tealSoftBg: '#E4F6F2',
  scrim: 'rgba(20, 28, 25, 0.45)',
  isDark: false,
};

export const DARK_COLORS = {
  ...BRAND,
  tealSoft: '#10302B', // teal-tinted dark surface
  tealSoftBg: '#10302B',
  bg: '#0D0D0F',
  surface: '#1A1A1E',
  surfaceAlt: '#242428',
  border: '#2A2A2E',
  textPrimary: '#F0F0F2',
  textSecondary: '#A0A0A8',
  textMuted: '#606068',
  scrim: 'rgba(0, 0, 0, 0.6)',
  isDark: true,
};

export type ColorScheme = typeof LIGHT_COLORS;

// Back-compat: static importers default to light.
export const C = LIGHT_COLORS;

export const FONT = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extra: 'PlusJakartaSans_800ExtraBold',
};

export const RADIUS = { sm: 12, md: 18, lg: 24, xl: 30, pill: 999 };
export const SPACE = { xs: 6, sm: 10, md: 16, lg: 22, xl: 30 };

const LIGHT_SHADOW_CARD = { shadowColor: '#0C1F1A', shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3 };
const LIGHT_SHADOW_SOFT = { shadowColor: '#0C1F1A', shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 };
const DARK_SHADOW_CARD = { shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3 };
const DARK_SHADOW_SOFT = { shadowColor: '#000000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

// Back-compat (light) standalone shadow exports.
export const shadowCard = LIGHT_SHADOW_CARD;
export const shadowSoft = LIGHT_SHADOW_SOFT;

export function shadows(isDark: boolean) {
  return isDark
    ? { card: DARK_SHADOW_CARD, soft: DARK_SHADOW_SOFT }
    : { card: LIGHT_SHADOW_CARD, soft: LIGHT_SHADOW_SOFT };
}

// Score-band helper shared across screens.
export function band(score: number, c: ColorScheme = LIGHT_COLORS) {
  if (score >= 75) return c.good;
  if (score >= 60) return c.caution;
  return c.concern;
}
