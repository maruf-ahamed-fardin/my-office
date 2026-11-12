import { Platform, TextStyle } from 'react-native';
import { FileCategory } from '../core/file-types';

/* ==========================================================================
   FOLIO 3.0 DESIGN SYSTEM
   Colors · Spacing · Radius · Typography · Elevation
   ========================================================================== */

export interface AppThemeColors {
  /** true for the dark palette — lets components pick contrast-aware tints */
  isDark: boolean;
  /** App canvas behind everything */
  bg: string;
  /** Default raised surface (cards, sheets) */
  card: string;
  /** Secondary / nested surface (inputs, chips, inner panels) */
  cardAlt: string;
  /** Recessed surface for wells and tracks */
  sunken: string;
  border: string;
  borderStrong: string;
  text: string;
  subtext: string;
  muted: string;
  tabBar: string;
  accent: string;
  /** Low-alpha accent for selected backgrounds */
  accentSoft: string;
  /** Accent text that stays readable on accentSoft */
  accentText: string;
  primaryBg: string;
  primaryText: string;
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
  /** Two-stop brand gradient (hero, logo glow, FAB) */
  gradient: [string, string];
  /** Text / icon color that sits on top of the gradient */
  onGradient: string;
  /** Colored glow used under gradient buttons */
  glow: string;
  /** Shadow color base for boxShadow */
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
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

/** Minimum comfortable tap target (Apple HIG / Material) */
export const TAP = 44;

export const TYPE = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.9 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.6 },
  headline: { fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: -0.3 },
  subhead: { fontSize: 15.5, lineHeight: 21, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400', letterSpacing: -0.1 },
  callout: { fontSize: 14, lineHeight: 19, fontWeight: '500', letterSpacing: -0.1 },
  caption: { fontSize: 12.5, lineHeight: 17, fontWeight: '500', letterSpacing: 0 },
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

/** Kept for legacy components — mirrors the new scale */
export const UI_METRICS = {
  radius: { xs: RADIUS.xs, sm: RADIUS.sm, md: RADIUS.md, lg: RADIUS.lg },
  controlHeight: { xs: 30, sm: 36, md: 40, lg: 48 },
} as const;

export const DARK_SLATE_THEME: AppThemeColors = {
  isDark: true,
  // Warm graphite — never pure black, never blue-tinted
  bg: '#0C0C0B',
  card: '#161614',
  cardAlt: '#1F1E1B',
  sunken: '#111110',
  border: 'rgba(255, 246, 228, 0.07)',
  borderStrong: 'rgba(255, 246, 228, 0.13)',
  text: '#F5F2EB',
  subtext: '#ACA697',
  muted: '#7A7466',
  tabBar: 'rgba(25, 24, 22, 0.97)',
  // Champagne gold signature accent
  accent: '#D9B26A',
  accentSoft: 'rgba(217, 178, 106, 0.14)',
  accentText: '#E7C688',
  primaryBg: '#E2BD76',
  primaryText: '#17130B',
  success: '#45C383',
  warning: '#E9A23B',
  danger: '#F05A5A',
  dangerSoft: 'rgba(240, 90, 90, 0.14)',
  overlay: 'rgba(5, 5, 4, 0.72)',
  gradient: ['#F1D697', '#B98A43'],
  onGradient: '#1A1408',
  glow: 'rgba(217, 178, 106, 0.32)',
  shadow: 'rgba(0, 0, 0, 0.6)',
};

export const DAYLIGHT_PAPER_THEME: AppThemeColors = {
  isDark: false,
  // Warm ivory paper with ink text
  bg: '#F6F4EF',
  card: '#FFFFFF',
  cardAlt: '#F1EEE7',
  sunken: '#E9E5DC',
  border: 'rgba(40, 32, 16, 0.09)',
  borderStrong: 'rgba(40, 32, 16, 0.16)',
  text: '#1A1814',
  subtext: '#575144',
  muted: '#888172',
  tabBar: 'rgba(255, 255, 255, 0.98)',
  accent: '#A87D2C',
  accentSoft: 'rgba(168, 125, 44, 0.12)',
  accentText: '#87621C',
  primaryBg: '#1A1814',
  primaryText: '#F7F1E3',
  success: '#1E8E57',
  warning: '#B7791F',
  danger: '#CF3B3B',
  dangerSoft: 'rgba(207, 59, 59, 0.08)',
  overlay: 'rgba(26, 24, 20, 0.45)',
  gradient: ['#E6C784', '#A87D2C'],
  onGradient: '#1A1408',
  glow: 'rgba(168, 125, 44, 0.28)',
  shadow: 'rgba(40, 32, 16, 0.10)',
};

/** Cross-platform elevation using the RN `boxShadow` style (new architecture + web). */
export function elevation(theme: AppThemeColors, level: 0 | 1 | 2 | 3) {
  if (level === 0) return {};
  const c = theme.shadow;
  const map = {
    1: `0px 1px 2px ${c}, 0px 2px 8px ${theme.isDark ? 'rgba(0,0,0,0.25)' : 'rgba(16,24,40,0.04)'}`,
    2: `0px 4px 12px ${c}, 0px 1px 3px ${theme.isDark ? 'rgba(0,0,0,0.3)' : 'rgba(16,24,40,0.05)'}`,
    3: `0px 16px 40px ${c}, 0px 4px 12px ${theme.isDark ? 'rgba(0,0,0,0.35)' : 'rgba(16,24,40,0.06)'}`,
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
  /** Darker, readable tone for light backgrounds */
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
    solidHex: '#2B6CF6',
    tintBg: 'rgba(43, 108, 246, 0.14)',
    borderHex: 'rgba(43, 108, 246, 0.26)',
    textHex: '#7AA7FF',
    inkHex: '#1F56D6',
    iconName: 'file-word-box',
  },
  excel: {
    label: 'Spreadsheet',
    shortBadge: 'XLSX',
    solidHex: '#12A26A',
    tintBg: 'rgba(18, 162, 106, 0.14)',
    borderHex: 'rgba(18, 162, 106, 0.26)',
    textHex: '#4FD7A0',
    inkHex: '#0B8456',
    iconName: 'file-excel-box',
  },
  pdf: {
    label: 'PDF',
    shortBadge: 'PDF',
    solidHex: '#F0384F',
    tintBg: 'rgba(240, 56, 79, 0.14)',
    borderHex: 'rgba(240, 56, 79, 0.26)',
    textHex: '#FF7F90',
    inkHex: '#D21F37',
    iconName: 'file-pdf-box',
  },
  pptx: {
    label: 'Presentation',
    shortBadge: 'PPTX',
    solidHex: '#F26B1D',
    tintBg: 'rgba(242, 107, 29, 0.14)',
    borderHex: 'rgba(242, 107, 29, 0.26)',
    textHex: '#FFA066',
    inkHex: '#D2550E',
    iconName: 'file-powerpoint-box',
  },
  canva: {
    label: 'Design',
    shortBadge: 'SVG',
    solidHex: '#0EA5C6',
    tintBg: 'rgba(14, 165, 198, 0.14)',
    borderHex: 'rgba(14, 165, 198, 0.26)',
    textHex: '#56D4EE',
    inkHex: '#0786A3',
    iconName: 'palette-swatch',
  },
  archive: {
    label: 'Archive',
    shortBadge: 'ZIP',
    solidHex: '#E2A00C',
    tintBg: 'rgba(226, 160, 12, 0.15)',
    borderHex: 'rgba(226, 160, 12, 0.28)',
    textHex: '#FCCB52',
    inkHex: '#A86F00',
    iconName: 'folder-zip',
  },
  code: {
    label: 'Code',
    shortBadge: 'CODE',
    solidHex: '#8B5CF6',
    tintBg: 'rgba(139, 92, 246, 0.15)',
    borderHex: 'rgba(139, 92, 246, 0.28)',
    textHex: '#C2A6FF',
    inkHex: '#6D3FE0',
    iconName: 'code-braces-box',
  },
  media: {
    label: 'Media',
    shortBadge: 'AV',
    solidHex: '#E5418F',
    tintBg: 'rgba(229, 65, 143, 0.14)',
    borderHex: 'rgba(229, 65, 143, 0.26)',
    textHex: '#FF8CC2',
    inkHex: '#C42575',
    iconName: 'play-box',
  },
  binary: {
    label: 'File',
    shortBadge: 'BIN',
    solidHex: '#64748B',
    tintBg: 'rgba(100, 116, 139, 0.16)',
    borderHex: 'rgba(100, 116, 139, 0.28)',
    textHex: '#AAB4C4',
    inkHex: '#4A5568',
    iconName: 'file-question',
  },
};

/** Format accent that reads well on the current theme background */
export function formatInk(category: FileCategory, theme: AppThemeColors) {
  const p = NATIVE_FORMAT_PALETTE[category] || NATIVE_FORMAT_PALETTE.binary;
  return theme.isDark ? p.textHex : p.inkHex;
}
