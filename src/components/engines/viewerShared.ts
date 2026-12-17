import { Platform, StyleSheet } from 'react-native';
import { FONT, fontWeightStyle, RADIUS, SPACE } from '../../theme/theme';
export type CamScannerFilterMode =
  | 'magic'
  | 'original'
  | 'bw'
  | 'grayscale'
  | 'night';

export interface ScanPaperPreset {
  id: CamScannerFilterMode;
  label: string;
  paperBg: string;
  paperBorder: string;
  titleColor: string;
  bodyColor: string;
  mutedColor: string;
  accentColor: string;
  highlightBg: string;
  badgeLabel: string;
}

export const CAMSCANNER_FILTERS: ScanPaperPreset[] = [
  {
    id: 'magic',
    label: 'Magic Color',
    paperBg: '#FFFFFF',
    paperBorder: '#E2E8F0',
    titleColor: '#0F172A',
    bodyColor: '#1E293B',
    mutedColor: '#64748B',
    accentColor: '#2563EB',
    highlightBg: '#FEF08A',
    badgeLabel: 'Magic Color',
  },
  {
    id: 'original',
    label: 'Original',
    paperBg: '#FAF9F6',
    paperBorder: '#E7E5E4',
    titleColor: '#1C1917',
    bodyColor: '#292524',
    mutedColor: '#78716C',
    accentColor: '#334155',
    highlightBg: '#FDE68A',
    badgeLabel: 'Original',
  },
  {
    id: 'bw',
    label: 'B&W Sharp',
    paperBg: '#FFFFFF',
    paperBorder: '#CBD5E1',
    titleColor: '#000000',
    bodyColor: '#09090B',
    mutedColor: '#52525B',
    accentColor: '#000000',
    highlightBg: '#E4E4E7',
    badgeLabel: 'B&W',
  },
  {
    id: 'grayscale',
    label: 'Grayscale',
    paperBg: '#F4F4F5',
    paperBorder: '#D4D4D8',
    titleColor: '#18181B',
    bodyColor: '#27272A',
    mutedColor: '#71717A',
    accentColor: '#3F3F46',
    highlightBg: '#E4E4E7',
    badgeLabel: 'Grayscale',
  },
  {
    id: 'night',
    label: 'Dark Paper',
    paperBg: '#12151E',
    paperBorder: '#272D3D',
    titleColor: '#F3F4F6',
    bodyColor: '#D1D5DB',
    mutedColor: '#9CA3AF',
    accentColor: '#5B8DEF',
    highlightBg: 'rgba(91, 141, 239, 0.22)',
    badgeLabel: 'Dark',
  },
];

export const viewerStyles = StyleSheet.create({
  engineStack: {
    gap: SPACE.md,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACE.md,
    gap: SPACE.sm,
  },
  sectionLabel: {
    fontSize: 12,
    ...fontWeightStyle('600'),
    letterSpacing: 0.2,
  },
  monoLabel: {
    fontFamily: FONT.monoBold,
    fontSize: 11.5,
    fontWeight: Platform.OS === 'android' ? 'normal' : '600',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowCenterGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  pillBtnText: {
    fontSize: 12.5,
    ...fontWeightStyle('600'),
  },
  paperStageWrap: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACE.sm,
    alignItems: 'center',
  },
  paperSheet: {
    width: '100%',
    maxWidth: 780,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  input: {
    fontFamily: FONT.regular,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 7.5,
    fontSize: 13.5,
  },
  inputSm: {
    fontFamily: FONT.regular,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
    fontSize: 12.5,
  },
  inputMultiline: {
    fontFamily: FONT.regular,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
    lineHeight: 20,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  fieldLabel: {
    fontSize: 11,
    ...fontWeightStyle('700'),
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  editSectionBox: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 8,
  },
  addInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingVertical: 8.5,
    paddingHorizontal: 12,
  },
  addInlineBtnText: {
    fontSize: 12.5,
    ...fontWeightStyle('600'),
  },
  deleteIconBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  thumbCard: {
    minWidth: 116,
    maxWidth: 165,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
});
