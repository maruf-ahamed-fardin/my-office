import { Platform, TextStyle } from 'react-native';
import { FileCategory } from '../core/file-types';

/* ==========================================================================
   FOLIO 5.0 "ATELIER" DESIGN SYSTEM
   Warm Archival Daylight & Deep Obsidian Dark · Plus Jakarta Sans & JetBrains Mono
   48dp Android/Apple Ergonomic Touch Targets · Zero AI-Slop Ghost Cards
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

export const FONT = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_600SemiBold',
} as const;

export const MONO_FONT = FONT.mono;

/**
 * Maps weight tokens to exact bundled TTF font families.
 * On Android, passing numeric fontWeight alongside a weight-specific custom TTF
 * can trigger synthetic faux-bold fallback; keeping fontWeight 'normal' on Android
 * renders the true designer-drawn glyph outlines cleanly.
 */
export function fontWeightStyle(weight: '400' | '500' | '600' | '700'): TextStyle {
  const family =
    weight === '700'
      ? FONT.bold
      : weight === '600'
      ? FONT.semibold
      : weight === '500'
      ? FONT.medium
      : FONT.regular;
  return Platform.OS === 'android'
    ? { fontFamily: family, fontWeight: 'normal' }
    : { fontFamily: family, fontWeight: weight };
}

export const TABULAR_NUMS: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const SPACE = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
  huge: 52,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 26,
  pill: 999,
} as const;

/** 48dp minimum touch target (Android Material 3 & Apple HIG ergonomic floor) */
export const TAP = 48;

export const TYPE = {
  display: {
    ...fontWeightStyle('700'),
    fontSize: 27,
    lineHeight: 34,
    letterSpacing: -0.65,
  },
  title: {
    ...fontWeightStyle('700'),
    fontSize: 21,
    lineHeight: 27,
    letterSpacing: -0.4,
  },
  headline: {
    ...fontWeightStyle('600'),
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.25,
  },
  subhead: {
    ...fontWeightStyle('600'),
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.15,
  },
  body: {
    ...fontWeightStyle('400'),
    fontSize: 14.5,
    lineHeight: 22,
    letterSpacing: 0,
  },
  callout: {
    ...fontWeightStyle('500'),
    fontSize: 13.5,
    lineHeight: 19.5,
    letterSpacing: 0,
  },
  caption: {
    ...fontWeightStyle('500'),
    fontSize: 12,
    lineHeight: 16.5,
    letterSpacing: 0.05,
  },
  overline: {
    ...fontWeightStyle('600'),
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.85,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

export const UI_METRICS = {
  radius: { xs: RADIUS.xs, sm: RADIUS.sm, md: RADIUS.md, lg: RADIUS.lg },
  controlHeight: { xs: 32, sm: 38, md: 44, lg: 50 },
} as const;

export const DARK_SLATE_THEME: AppThemeColors = {
  isDark: true,
  bg: '#0A0B0E',
  card: '#12141A',
  cardAlt: '#1A1D26',
  sunken: '#07080B',
  border: 'rgba(255, 255, 255, 0.07)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  text: '#F3F4F7',
  subtext: '#9CA3B4',
  muted: '#6E768A',
  tabBar: 'rgba(18, 20, 26, 0.96)',
  accent: '#688EFF',
  accentSoft: 'rgba(104, 142, 255, 0.14)',
  accentText: '#98B4FF',
  primaryBg: '#F3F4F7',
  primaryText: '#0A0B0E',
  success: '#22C57E',
  warning: '#E69F2C',
  danger: '#F25C66',
  dangerSoft: 'rgba(242, 92, 102, 0.14)',
  overlay: 'rgba(4, 5, 8, 0.72)',
  gradient: ['#2952E3', '#1E3FAE'],
  onGradient: '#FFFFFF',
  glow: 'rgba(0, 0, 0, 0.36)',
  shadow: 'rgba(0, 0, 0, 0.56)',
};

export const DAYLIGHT_PAPER_THEME: AppThemeColors = {
  isDark: false,
  bg: '#F6F6F3',
  card: '#FFFFFF',
  cardAlt: '#EFEFED',
  sunken: '#E6E6E2',
  border: 'rgba(18, 20, 26, 0.07)',
  borderStrong: 'rgba(18, 20, 26, 0.14)',
  text: '#12141A',
  subtext: '#525866',
  muted: '#767D8C',
  tabBar: 'rgba(255, 255, 255, 0.96)',
  accent: '#2952E3',
  accentSoft: 'rgba(41, 82, 227, 0.09)',
  accentText: '#1F44C7',
  primaryBg: '#12141A',
  primaryText: '#FFFFFF',
  success: '#14804A',
  warning: '#B45309',
  danger: '#D92D39',
  dangerSoft: 'rgba(217, 45, 57, 0.09)',
  overlay: 'rgba(18, 20, 26, 0.42)',
  gradient: ['#1D2230', '#12141A'],
  onGradient: '#FFFFFF',
  glow: 'rgba(18, 20, 26, 0.14)',
  shadow: 'rgba(18, 20, 26, 0.06)',
};

/** Directional architectural surface depth — never neon zero-offset halos */
export function elevation(theme: AppThemeColors, level: 0 | 1 | 2 | 3) {
  if (level === 0) return {};
  const map = {
    1: theme.isDark
      ? '0px 2px 6px rgba(0,0,0,0.34)'
      : '0px 2px 8px rgba(18,20,26,0.045), 0px 1px 2px rgba(18,20,26,0.025)',
    2: theme.isDark
      ? '0px 8px 22px rgba(0,0,0,0.48)'
      : '0px 8px 24px rgba(18,20,26,0.075), 0px 2px 5px rgba(18,20,26,0.035)',
    3: theme.isDark
      ? '0px 18px 42px rgba(0,0,0,0.62)'
      : '0px 18px 40px rgba(18,20,26,0.12), 0px 4px 10px rgba(18,20,26,0.045)',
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
    solidHex: '#2952E3',
    tintBg: 'rgba(41, 82, 227, 0.10)',
    borderHex: 'rgba(41, 82, 227, 0.22)',
    textHex: '#7A9BFF',
    inkHex: '#1F44C7',
    iconName: 'file-word-box',
  },
  excel: {
    label: 'Spreadsheet',
    shortBadge: 'XLSX',
    solidHex: '#0D8A5F',
    tintBg: 'rgba(13, 138, 95, 0.10)',
    borderHex: 'rgba(13, 138, 95, 0.22)',
    textHex: '#3DD69E',
    inkHex: '#096E4B',
    iconName: 'file-excel-box',
  },
  pdf: {
    label: 'PDF',
    shortBadge: 'PDF',
    solidHex: '#DC2646',
    tintBg: 'rgba(220, 38, 70, 0.10)',
    borderHex: 'rgba(220, 38, 70, 0.22)',
    textHex: '#FF708A',
    inkHex: '#B81B37',
    iconName: 'file-pdf-box',
  },
  pptx: {
    label: 'Presentation',
    shortBadge: 'PPTX',
    solidHex: '#D95B16',
    tintBg: 'rgba(217, 91, 22, 0.10)',
    borderHex: 'rgba(217, 91, 22, 0.22)',
    textHex: '#FB965B',
    inkHex: '#B5470B',
    iconName: 'file-powerpoint-box',
  },
  canva: {
    label: 'Design',
    shortBadge: 'SVG',
    solidHex: '#0886A8',
    tintBg: 'rgba(8, 134, 168, 0.10)',
    borderHex: 'rgba(8, 134, 168, 0.22)',
    textHex: '#38CAEE',
    inkHex: '#066B87',
    iconName: 'palette-swatch',
  },
  archive: {
    label: 'Archive',
    shortBadge: 'ZIP',
    solidHex: '#C2780A',
    tintBg: 'rgba(194, 120, 10, 0.11)',
    borderHex: 'rgba(194, 120, 10, 0.23)',
    textHex: '#F7B740',
    inkHex: '#9A5E06',
    iconName: 'folder-zip',
  },
  code: {
    label: 'Code',
    shortBadge: 'CODE',
    solidHex: '#6E3FF3',
    tintBg: 'rgba(110, 63, 243, 0.10)',
    borderHex: 'rgba(110, 63, 243, 0.22)',
    textHex: '#AE90FF',
    inkHex: '#5629D4',
    iconName: 'code-braces-box',
  },
  media: {
    label: 'Media',
    shortBadge: 'AV',
    solidHex: '#C82678',
    tintBg: 'rgba(200, 38, 120, 0.10)',
    borderHex: 'rgba(200, 38, 120, 0.22)',
    textHex: '#F475B5',
    inkHex: '#A31B5F',
    iconName: 'play-box',
  },
  binary: {
    label: 'File',
    shortBadge: 'BIN',
    solidHex: '#646D7E',
    tintBg: 'rgba(100, 109, 126, 0.12)',
    borderHex: 'rgba(100, 109, 126, 0.23)',
    textHex: '#9AA3B5',
    inkHex: '#4B5262',
    iconName: 'file-question',
  },
};

/** Format accent that reads with WCAG AA+ contrast on the current theme surface */
export function formatInk(category: FileCategory, theme: AppThemeColors) {
  const p = NATIVE_FORMAT_PALETTE[category] || NATIVE_FORMAT_PALETTE.binary;
  return theme.isDark ? p.textHex : p.inkHex;
}
