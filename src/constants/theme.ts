/** Fixed brand accents — do not flip with appearance. */
export const Brand = {
  navy: '#061433',
  blue: '#003CFA',
  blue2: '#3D74FF',
  sky: '#2E9BF0',
  teal: '#0B7F6B',
  coral: '#FF6B4A',
  danger: '#B42318',
  warn: '#B26A00',
  white: '#FFFFFF',
  darkText: '#C9D6EC',
  darkMuted: '#A9BEDD',
} as const;

export type ThemeColors = {
  /** Page background */
  ground: string;
  /** Soft tinted background */
  pale: string;
  /** Card / elevated surface */
  card: string;
  /** Hairline borders */
  line: string;
  /** Primary text & icons (light: navy, dark: near-white) */
  text: string;
  muted: string;
  soft: string;
  iconTile: string;
  iconBlue: string;
  tipBg: string;
  tipFg: string;
  /** Soft button fill */
  softBtn: string;
  /** Disabled button fill */
  disabledBtn: string;
  /** Status bar content style for normal (non-navy) screens */
  statusBar: 'light' | 'dark';
  /** Brand pass-throughs */
  navy: string;
  blue: string;
  blue2: string;
  sky: string;
  teal: string;
  coral: string;
  danger: string;
  warn: string;
  white: string;
  darkText: string;
  darkMuted: string;
};

export const LightColors: ThemeColors = {
  ground: '#F3F8FD',
  pale: '#D8EFFD',
  card: '#FFFFFF',
  line: '#D3E4F1',
  text: Brand.navy,
  muted: '#3A4A66',
  soft: '#8D9AB0',
  iconTile: '#E2ECFB',
  iconBlue: '#1E3FA8',
  tipBg: '#FFE4DC',
  tipFg: '#8A2E17',
  softBtn: '#E8F1FA',
  disabledBtn: '#C3CCDA',
  statusBar: 'dark',
  ...Brand,
};

export const DarkColors: ThemeColors = {
  ground: '#061433',
  pale: '#0A1F45',
  card: '#0E2448',
  line: '#1C3660',
  text: '#E8F1FC',
  muted: '#A9BEDD',
  soft: '#7A90B0',
  iconTile: '#163056',
  iconBlue: '#8BB0FF',
  tipBg: '#3A2218',
  tipFg: '#FFB4A0',
  softBtn: '#163056',
  disabledBtn: '#243652',
  statusBar: 'light',
  ...Brand,
  // In dark UI, "navy" as a text/icon color should read light
  navy: '#E8F1FC',
};

/**
 * Static light tokens for places that intentionally ignore appearance
 * (e.g. branded navy onboarding screens). Prefer `useThemeColors()` in UI.
 */
export const Colors = LightColors;

export const SituationTints = {
  Everyday: '#DDF0FD',
  Interviews: '#D7F2EC',
  Pitching: '#DCE5FF',
  Difficult: '#FFE4DC',
  Meetings: '#E1E5EE',
  Networking: '#DDF0FD',
  Confidence: '#D7F2EC',
} as const;

export const SituationTintsDark = {
  Everyday: '#0F2A4A',
  Interviews: '#0F2F2A',
  Pitching: '#152044',
  Difficult: '#3A2218',
  Meetings: '#1A2233',
  Networking: '#0F2A4A',
  Confidence: '#0F2F2A',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 28,
} as const;

export const Fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extraBold: 'Inter_800ExtraBold',
} as const;

/** App-wide type scale — prefer these over one-off fontSize values. */
export const FontSize = {
  xs: 11,
  sm: 12.5,
  md: 13.5,
  body: 15,
  lg: 16,
  xl: 18,
  title: 22,
  display: 28,
  hero: 32,
} as const;
