import { FileCategory } from '../core/file-types';

export interface AppThemeColors {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  subtext: string;
  tabBar: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
}

export const DARK_SLATE_THEME: AppThemeColors = {
  bg: '#0B0F17',
  card: '#131B2E',
  cardAlt: '#0E1525',
  border: '#1E293B',
  text: '#F8FAFC',
  subtext: '#94A3B8',
  tabBar: '#0E1422',
  accent: '#2563EB',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#F43F5E',
};

export const DAYLIGHT_PAPER_THEME: AppThemeColors = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  cardAlt: '#F8FAFC',
  border: '#E2E8F0',
  text: '#0F172A',
  subtext: '#64748B',
  tabBar: '#FFFFFF',
  accent: '#2563EB',
  success: '#059669',
  warning: '#D97706',
  danger: '#E11D48',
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
    label: 'MS Word',
    shortBadge: 'DOCX',
    solidHex: '#2B579A',
    tintBg: 'rgba(43, 87, 154, 0.20)',
    borderHex: 'rgba(59, 130, 246, 0.45)',
    textHex: '#60A5FA',
    iconName: 'file-word-box-outline',
  },
  excel: {
    label: 'MS Excel',
    shortBadge: 'XLSX',
    solidHex: '#217346',
    tintBg: 'rgba(33, 115, 70, 0.20)',
    borderHex: 'rgba(16, 185, 129, 0.45)',
    textHex: '#34D399',
    iconName: 'file-excel-box-outline',
  },
  pdf: {
    label: 'Adobe PDF',
    shortBadge: 'PDF',
    solidHex: '#E5252A',
    tintBg: 'rgba(229, 37, 42, 0.18)',
    borderHex: 'rgba(244, 63, 94, 0.45)',
    textHex: '#FB7185',
    iconName: 'file-pdf-box',
  },
  pptx: {
    label: 'PowerPoint',
    shortBadge: 'PPTX',
    solidHex: '#D24726',
    tintBg: 'rgba(210, 71, 38, 0.20)',
    borderHex: 'rgba(249, 115, 22, 0.45)',
    textHex: '#FB923C',
    iconName: 'file-powerpoint-box-outline',
  },
  canva: {
    label: 'Canva Studio',
    shortBadge: 'CANVA',
    solidHex: '#00C4CC',
    tintBg: 'rgba(0, 196, 204, 0.18)',
    borderHex: 'rgba(6, 182, 212, 0.45)',
    textHex: '#22D3EE',
    iconName: 'palette-swatch-outline',
  },
  archive: {
    label: 'ZIP Archive',
    shortBadge: 'ZIP',
    solidHex: '#D97706',
    tintBg: 'rgba(217, 119, 6, 0.18)',
    borderHex: 'rgba(245, 158, 11, 0.45)',
    textHex: '#FBBF24',
    iconName: 'folder-zip-outline',
  },
  code: {
    label: 'Code & Spec',
    shortBadge: 'CODE',
    solidHex: '#7C3AED',
    tintBg: 'rgba(124, 58, 237, 0.18)',
    borderHex: 'rgba(168, 85, 247, 0.45)',
    textHex: '#C084FC',
    iconName: 'code-braces',
  },
  media: {
    label: 'Studio Media',
    shortBadge: 'MEDIA',
    solidHex: '#EC4899',
    tintBg: 'rgba(236, 72, 153, 0.18)',
    borderHex: 'rgba(244, 114, 182, 0.45)',
    textHex: '#F472B6',
    iconName: 'play-box-outline',
  },
  binary: {
    label: 'Binary Stream',
    shortBadge: 'HEX',
    solidHex: '#475569',
    tintBg: 'rgba(100, 116, 139, 0.20)',
    borderHex: 'rgba(148, 163, 184, 0.45)',
    textHex: '#94A3B8',
    iconName: 'hexadecimal',
  },
};

