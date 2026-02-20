export const palette = {
  primary: '#3B82F6',
  secondary: '#2563EB',
  accent: '#60A5FA',
  dark: '#050A16',
  navy: '#081326',
  white: '#ECF4FF',
  gray: '#9BB1D5',
  lightBlue: '#7CCBFF',
  success: '#22C55E',
  danger: '#EF4444',
  warning: '#F59E0B',
} as const;

export const colors = {
  background: '#050A16',
  surface: 'rgba(16, 28, 55, 0.78)',
  surfaceAlt: 'rgba(15, 40, 77, 0.72)',
  border: 'rgba(122, 176, 255, 0.26)',
  textPrimary: '#F1F7FF',
  textSecondary: '#A9BEDA',
  primary: '#3B82F6',
  primaryStrong: '#1E4CCF',
  primaryLight: '#87C5FF',
  accent: '#3B82F6',
  overlay: 'rgba(4, 10, 24, 0.66)',
  mutedBlue: '#95AFD4',
  glass: 'rgba(18, 34, 64, 0.6)',
  cardGlow: 'rgba(59, 130, 246, 0.32)',
} as const;

export const gradients = {
  app: ['#050A16', '#0A1C39', '#113E74'] as readonly [string, string, string],
  card: ['rgba(52, 91, 166, 0.7)', 'rgba(19, 35, 67, 0.72)'] as readonly [string, string],
  button: ['#63B7FF', '#3B82F6'] as readonly [string, string],
  metallic: ['#63B7FF', '#2F5DE2'] as readonly [string, string],
} as const;
