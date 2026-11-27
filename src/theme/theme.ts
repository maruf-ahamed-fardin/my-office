import { Platform, TextStyle } from 'react-native';
import { FileCategory } from '../core/file-types';

/* ==========================================================================
   FOLIO 4.0 DESIGN SYSTEM — SWISS EDITORIAL SLATE & PAPER STUDIO
   Calibrated surfaces, zero AI-slop glow, harmonious semantic document ink.
   ========================================================================== */

export interface AppThemeColors {
  isDark: boolean;
  bg: string;
  card: string;
  cardAlt: string;
  sunken: string;
  border: string;
  borderStrong: string;
  text: string;
  subtext: string;
  muted: string;
  tabBar: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  primaryBg: string;
  primaryText: string;
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
  gradient: [string, string];
  onGradient: string;
  glow: string;
  shadow: string;
}

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const SPACE = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 8,
  md: 10,
  lg: 14,
  xl: 16,
  xxl: 22,
  pill: 999,
} as const;

/** Minimum comfortable tap target (Apple HIG / Material) */
export const TAP = 44;

export const TYPE = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.8 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.5 },
  headline: { fontSize: 17, lineHeight: 23, fontWeight: '700', letterSpacing: -0.3 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '600', letterSpacing: -0.15 },
  body: { fontSize: 14.5, lineHeight: 21, fontWeight: '400', letterSpacing: -0.05 },
  callout: { fontSize: 13.5, lineHeight: 19, fontWeight: '500', letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0 },
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

export const UI_METRICS = {
  radius: { xs: RADIUS.xs, sm: RADIUS.sm, md: RADIUS.md, lg: RADIUS.lg },
  controlHeight: { xs: 30, sm: 36, md: 40, lg: 48 },
} as const;

export const DARK_SLATE_THEME: AppThemeColors = {
  isDark: true,
  bg: '#0B0D12',
  card: '#13161E',
  cardAlt: '#1B1F2A',
  sunken: '#0E1117',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  text: '#F1F4F9',
  subtext: '#9FA7B8',
  muted: '#6E778B',
  tabBar: 'rgba(19, 22, 30, 0.96)',
  accent: '#5B8DEF',
  accentSoft: 'rgba(91, 141, 239, 0.14)',
  accentText: '#8BB2FF',
  primaryBg: '#F1F4F9',
  primaryText: '#0B0D12',
  success: '#22C57E',
  warning: '#E69F2C',
  danger: '#F25C66',
  dangerSoft: 'rgba(242, 92, 102, 0.14)',
  overlay: 'rgba(4, 6, 10, 0.72)',
  gradient: ['#2563EB', '#1D4ED8'],
  onGradient: '#FFFFFF',
  glow: 'rgba(0, 0, 0, 0.35)',
  shadow: 'rgba(0, 0, 0, 0.55)',
};

export const DAYLIGHT_PAPER_THEME: AppThemeColors = {
  isDark: false,
  bg: '#F7F8FA',
  card: '#FFFFFF',
  cardAlt: '#F0F2F6',
  sunken: '#E5E9F0',
  border: 'rgba(15, 23, 42, 0.08)',
  borderStrong: 'rgba(15, 23, 42, 0.16)',
  text: '#0F172A',
  subtext: '#475569',
  muted: '#64748B',
  tabBar: 'rgba(255, 255, 255, 0.97)',
  accent: '#2563EB',
  accentSoft: 'rgba(37, 99, 235, 0.09)',
  accentText: '#1D4ED8',
  primaryBg: '#0F172A',
  primaryText: '#FFFFFF',
  success: '#15803D',
  warning: '#B45309',
  danger: '#DC2626',
  dangerSoft: 'rgba(220, 38, 38, 0.09)',
  overlay: 'rgba(15, 23, 42, 0.44)',
  gradient: ['#1E293B', '#0F172A'],
  onGradient: '#FFFFFF',
  glow: 'rgba(15, 23, 42, 0.18)',
  shadow: 'rgba(15, 23, 42, 0.08)',
};

/** Subtle architectural surface elevation */
export function elevation(theme: AppThemeColors, level: 0 | 1 | 2 | 3) {
  if (level === 0) return {};
  const map = {
    1: theme.isDark
      ? '0px 1px 2px rgba(0,0,0,0.32)'
      : '0px 1px 3px rgba(15,23,42,0.05), 0px 1px 2px rgba(15,23,42,0.03)',
    2: theme.isDark
      ? '0px 4px 12px rgba(0,0,0,0.42)'
      : '0px 4px 12px rgba(15,23,42,0.07), 0px 1px 3px rgba(15,23,42,0.04)',
    3: theme.isDark
      ? '0px 12px 32px rgba(0,0,0,0.52)'
      : '0px 12px 28px rgba(15,23,42,0.10), 0px 2px 6px rgba(15,23,42,0.05)',
  } as const;
  return { boxShadow: map[level] } as const;
}

export interface NativeFormatPalette {
  label: string;
  shortBadge: string;
  solidHex: string;
  tintBg: string;
  borderHex: string;
  textHex: string;
  inkHex: string;
  iconName:
    | 'file-word-box'
    | 'file-excel-box'
    | 'file-pdf-box'
    | 'file-powerpoint-box'
    | 'palette-swatch'
    | 'folder-zip'
    | 'code-braces-box'
    | 'play-box'
    | 'file-question';
}

export const NATIVE_FORMAT_PALETTE: Record<FileCategory, NativeFormatPalette> = {
  word: {
    label: 'Document',
    shortBadge: 'DOCX',
    solidHex: '#2563EB',
    tintBg: 'rgba(37, 99, 235, 0.12)',
    borderHex: 'rgba(37, 99, 235, 0.24)',
    textHex: '#60A5FA',
    inkHex: '#1D4ED8',
    iconName: 'file-word-box',
  },
  excel: {
    label: 'Spreadsheet',
    shortBadge: 'XLSX',
    solidHex: '#059669',
    tintBg: 'rgba(5, 150, 105, 0.12)',
    borderHex: 'rgba(5, 150, 105, 0.24)',
    textHex: '#34D399',
    inkHex: '#047857',
    iconName: 'file-excel-box',
  },
  pdf: {
    label: 'PDF',
    shortBadge: 'PDF',
    solidHex: '#E11D48',
    tintBg: 'rgba(225, 29, 72, 0.12)',
    borderHex: 'rgba(225, 29, 72, 0.24)',
    textHex: '#FB7185',
    inkHex: '#BE123C',
    iconName: 'file-pdf-box',
  },
  pptx: {
    label: 'Presentation',
    shortBadge: 'PPTX',
    solidHex: '#EA580C',
    tintBg: 'rgba(234, 88, 12, 0.12)',
    borderHex: 'rgba(234, 88, 12, 0.24)',
    textHex: '#FB923C',
    inkHex: '#C2410C',
    iconName: 'file-powerpoint-box',
  },
  canva: {
    label: 'Design',
    shortBadge: 'SVG',
    solidHex: '#0891B2',
    tintBg: 'rgba(8, 145, 178, 0.12)',
    borderHex: 'rgba(8, 145, 178, 0.24)',
    textHex: '#22D3EE',
    inkHex: '#0E7490',
    iconName: 'palette-swatch',
  },
  archive: {
    label: 'Archive',
    shortBadge: 'ZIP',
    solidHex: '#D97706',
    tintBg: 'rgba(217, 119, 6, 0.13)',
    borderHex: 'rgba(217, 119, 6, 0.25)',
    textHex: '#FBBF24',
    inkHex: '#B45309',
    iconName: 'folder-zip',
  },
  code: {
    label: 'Code',
    shortBadge: 'CODE',
    solidHex: '#7C3AED',
    tintBg: 'rgba(124, 58, 237, 0.12)',
    borderHex: 'rgba(124, 58, 237, 0.24)',
    textHex: '#A78BFA',
    inkHex: '#6D28D9',
    iconName: 'code-braces-box',
  },
  media: {
    label: 'Media',
    shortBadge: 'AV',
    solidHex: '#DB2777',
    tintBg: 'rgba(219, 39, 119, 0.12)',
    borderHex: 'rgba(219, 39, 119, 0.24)',
    textHex: '#F472B6',
    inkHex: '#BE185D',
    iconName: 'play-box',
  },
  binary: {
    label: 'File',
    shortBadge: 'BIN',
    solidHex: '#64748B',
    tintBg: 'rgba(100, 116, 139, 0.14)',
    borderHex: 'rgba(100, 116, 139, 0.25)',
    textHex: '#94A3B8',
    inkHex: '#475569',
    iconName: 'file-question',
  },
};

/** Format accent that reads cleanly on the current theme background */
export function formatInk(category: FileCategory, theme: AppThemeColors) {
  const p = NATIVE_FORMAT_PALETTE[category] || NATIVE_FORMAT_PALETTE.binary;
  return theme.isDark ? p.textHex : p.inkHex;
}
