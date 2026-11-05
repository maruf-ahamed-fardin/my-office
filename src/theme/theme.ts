import { Platform } from 'react-native';
import { FileCategory } from '../core/file-types';

export interface AppThemeColors {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  borderStrong: string;
  text: string;
  subtext: string;
  muted: string;
  tabBar: string;
  accent: string;
  primaryBg: string;
  primaryText: string;
  success: string;
  warning: string;
  danger: string;
}

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const UI_METRICS = {
  radius: {
    xs: 6,
    sm: 8,
    md: 10,
    lg: 12,
  },
  controlHeight: {
    xs: 28,
    sm: 32,
    md: 36,
    lg: 42,
  },
} as const;

export const DARK_SLATE_THEME: AppThemeColors = {
  bg: '#09090B',
  card: '#121215',
  cardAlt: '#18181B',
  border: '#27272A',
  borderStrong: '#3F3F46',
  text: '#FAFAFA',
  subtext: '#A1A1AA',
  muted: '#71717A',
  tabBar: '#0C0C0E',
  accent: '#3B82F6',
  primaryBg: '#FAFAFA',
  primaryText: '#09090B',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
};

export const DAYLIGHT_PAPER_THEME: AppThemeColors = {
  bg: '#FAFAFA',
  card: '#FFFFFF',
  cardAlt: '#F4F4F5',
  border: '#E4E4E7',
  borderStrong: '#D4D4D8',
  text: '#09090B',
  subtext: '#52525B',
  muted: '#71717A',
  tabBar: '#FFFFFF',
  accent: '#2563EB',
  primaryBg: '#18181B',
  primaryText: '#FAFAFA',
  success: '#059669',
  warning: '#D97706',
  danger: '#DC2626',
};

export interface NativeFormatPalette {
  label: string;
  shortBadge: string;
  solidHex: string;
  tintBg: string;
  borderHex: string;
  textHex: string;
  iconName:
    | 'file-word-box-outline'
    | 'file-excel-box-outline'
    | 'file-pdf-box'
    | 'file-powerpoint-box-outline'
    | 'palette-swatch-outline'
    | 'folder-zip-outline'
    | 'code-braces'
    | 'play-box-outline'
    | 'hexadecimal';
}

export const NATIVE_FORMAT_PALETTE: Record<FileCategory, NativeFormatPalette> = {
  word: {
    label: 'Word',
    shortBadge: 'DOCX',
    solidHex: '#2563EB',
    tintBg: 'rgba(37, 99, 235, 0.12)',
    borderHex: 'rgba(59, 130, 246, 0.28)',
    textHex: '#60A5FA',
    iconName: 'file-word-box-outline',
  },
  excel: {
    label: 'Excel',
    shortBadge: 'XLSX',
    solidHex: '#059669',
    tintBg: 'rgba(16, 185, 129, 0.12)',
    borderHex: 'rgba(16, 185, 129, 0.28)',
    textHex: '#34D399',
    iconName: 'file-excel-box-outline',
  },
  pdf: {
    label: 'PDF',
    shortBadge: 'PDF',
    solidHex: '#E11D48',
    tintBg: 'rgba(225, 29, 72, 0.12)',
    borderHex: 'rgba(244, 63, 94, 0.28)',
    textHex: '#FB7185',
    iconName: 'file-pdf-box',
  },
  pptx: {
    label: 'Slides',
    shortBadge: 'PPTX',
    solidHex: '#EA580C',
    tintBg: 'rgba(234, 88, 12, 0.12)',
    borderHex: 'rgba(249, 115, 22, 0.28)',
    textHex: '#FB923C',
    iconName: 'file-powerpoint-box-outline',
  },
  canva: {
    label: 'Vector',
    shortBadge: 'SVG',
    solidHex: '#0891B2',
    tintBg: 'rgba(6, 182, 212, 0.12)',
    borderHex: 'rgba(34, 211, 238, 0.28)',
    textHex: '#22D3EE',
    iconName: 'palette-swatch-outline',
  },
  archive: {
    label: 'Archive',
    shortBadge: 'ZIP',
    solidHex: '#D97706',
    tintBg: 'rgba(217, 119, 6, 0.12)',
    borderHex: 'rgba(245, 158, 11, 0.28)',
    textHex: '#FBBF24',
    iconName: 'folder-zip-outline',
  },
  code: {
    label: 'Source',
    shortBadge: 'CODE',
    solidHex: '#7C3AED',
    tintBg: 'rgba(124, 58, 237, 0.12)',
    borderHex: 'rgba(168, 85, 247, 0.28)',
    textHex: '#C084FC',
    iconName: 'code-braces',
  },
  media: {
    label: 'Media',
    shortBadge: 'AV',
    solidHex: '#DB2777',
    tintBg: 'rgba(219, 39, 119, 0.12)',
    borderHex: 'rgba(244, 114, 182, 0.28)',
    textHex: '#F472B6',
    iconName: 'play-box-outline',
  },
  binary: {
    label: 'Binary',
    shortBadge: 'BIN',
    solidHex: '#52525B',
    tintBg: 'rgba(113, 113, 122, 0.14)',
    borderHex: 'rgba(161, 161, 170, 0.28)',
    textHex: '#A1A1AA',
    iconName: 'hexadecimal',
  },
};
