import type { ThemeConfig } from './types';

export const DEFAULT_THEME: ThemeConfig = {
  id: 'default',
  primaryColor: '#111111',
  secondaryColor: '#333333',
  accentColor: '#555555',
  shellColor: '#050505',
  heroColor: '#070707',
  onShellColor: '#FFFFFF',
  shellActionColor: '#FFFFFF',
  surfaceColor: '#FFFFFF',
  surfaceAltColor: '#F5F5F5',
  borderColor: '#D8D8D8',
  textColor: '#111111',
  textMutedColor: '#555555',
  fontHeading: 'Inter',
  fontBody: 'Poppins',
  borderRadius: '0px',
  headerLayout: 'TWO_ROW',
};

export const THEME_COLOR_KEYS = [
  'primaryColor', 'secondaryColor', 'accentColor', 'shellColor', 'heroColor', 'onShellColor',
  'shellActionColor', 'surfaceColor', 'surfaceAltColor', 'borderColor', 'textColor', 'textMutedColor',
] as const;

export const THEME_FONTS = ['Inter', 'Poppins', 'Quicksand', 'Playfair Display', 'Arial'] as const;

export const THEME_PRESETS = [
  { id: 'serk-figma', name: 'SERK Monochrome', description: 'The current website design.', theme: DEFAULT_THEME },
  {
    id: 'graphite', name: 'Graphite', description: 'Dark surfaces across the site.',
    theme: {
      ...DEFAULT_THEME,
      surfaceColor: '#151515', surfaceAltColor: '#202020', borderColor: '#404040',
      textColor: '#FFFFFF', textMutedColor: '#BDBDBD', primaryColor: '#F2F2F2',
      secondaryColor: '#D8D8D8', accentColor: '#BDBDBD',
    },
  },
];

export function isThemeColor(value: unknown): value is string {
  return typeof value === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value);
}

export function normalizeTheme(value: unknown): ThemeConfig {
  if (!value || typeof value !== 'object') return { ...DEFAULT_THEME };
  const source = value as Record<string, unknown>;

  // Earlier releases persisted this exact forest palette even when it had never been customized.
  const legacy = {
    primaryColor: '#0D4634', secondaryColor: '#2D735A', accentColor: '#E3AB72',
    surfaceColor: '#FFFFFF', borderColor: '#DEE6E0', textColor: '#101513',
    textMutedColor: '#5B6761', fontHeading: 'Inter', fontBody: 'Inter',
    borderRadius: '8px', headerLayout: 'TWO_ROW',
  };
  if (!('shellColor' in source) && Object.entries(legacy).every(([key, expected]) =>
    typeof source[key] === 'string' && source[key].toUpperCase() === expected.toUpperCase()
  ) && ['#FFFFFF', '#F4F7F5'].some(color => typeof source.surfaceAltColor === 'string' && source.surfaceAltColor.toUpperCase() === color)) {
    return { ...DEFAULT_THEME };
  }

  const theme = { ...DEFAULT_THEME };
  for (const key of THEME_COLOR_KEYS) {
    const color = source[key];
    if (isThemeColor(color)) theme[key] = color.length === 4
      ? ('#' + color.slice(1).split('').map(digit => digit + digit).join('')).toUpperCase()
      : color.toUpperCase();
  }
  for (const key of ['fontHeading', 'fontBody'] as const) {
    const font = THEME_FONTS.find(option => option === source[key]);
    if (font) theme[key] = font;
  }
  if (typeof source.borderRadius === 'string' && /^(?:[0-9]|1[0-9]|2[0-4])px$/.test(source.borderRadius)) theme.borderRadius = source.borderRadius;
  if (source.headerLayout === 'ONE_ROW') theme.headerLayout = 'ONE_ROW';
  return theme;
}

function contrastInk(color: string) {
  const [red, green, blue] = [1, 3, 5].map(index => {
    const channel = parseInt(color.slice(index, index + 2), 16) / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  return .2126 * red + .7152 * green + .0722 * blue > .179 ? '#111111' : '#FFFFFF';
}

export function themeVariables(theme: ThemeConfig) {
  return {
    '--serk-theme-bg': theme.surfaceColor,
    '--serk-theme-card-bg': theme.surfaceAltColor,
    '--serk-theme-primary': theme.primaryColor,
    '--serk-theme-secondary': theme.secondaryColor,
    '--serk-theme-accent': theme.accentColor,
    '--serk-theme-shell': theme.shellColor,
    '--serk-theme-hero': theme.heroColor,
    '--serk-theme-on-shell': theme.onShellColor,
    '--serk-theme-shell-action': theme.shellActionColor,
    '--serk-theme-text': theme.textColor,
    '--serk-theme-text-muted': theme.textMutedColor,
    '--serk-theme-border': theme.borderColor,
    '--serk-theme-radius': theme.borderRadius,
    '--serk-theme-on-primary': contrastInk(theme.primaryColor),
    '--serk-theme-on-secondary': contrastInk(theme.secondaryColor),
    '--serk-theme-on-shell-action': contrastInk(theme.shellActionColor),
    '--serk-theme-utility-display': theme.headerLayout === 'ONE_ROW' ? 'none' : 'block',
    '--serk-theme-font-heading': "'" + theme.fontHeading + "'",
    '--serk-theme-font-body': "'" + theme.fontBody + "'",
  };
}
