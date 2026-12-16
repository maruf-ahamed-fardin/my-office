import { useWindowDimensions } from 'react-native';

export type Breakpoint = 'compact' | 'phone' | 'tablet' | 'desktop';
export type NavMode = 'bottom' | 'rail' | 'sidebar';

export interface LayoutInfo {
  width: number;
  height: number;
  bp: Breakpoint;
  isCompact: boolean;
  isPhone: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  navMode: NavMode;
  /** Breathable horizontal page padding matched to Android/Apple window size class */
  gutter: number;
  /** Max readable width for the content column */
  contentMaxWidth: number;
  /** Width taken by the side navigation (0 on phones) */
  navWidth: number;
}

export const SIDEBAR_WIDTH = 244;
export const RAIL_WIDTH = 80;

export function useLayout(): LayoutInfo {
  const { width, height } = useWindowDimensions();

  // Android Material Window Size Classes:
  // compact (<360dp small phones / split-screen), phone (360-699dp), tablet/foldable (700-1079dp), desktop (>=1080dp)
  const bp: Breakpoint =
    width < 365 ? 'compact' : width < 700 ? 'phone' : width < 1080 ? 'tablet' : 'desktop';

  const navMode: NavMode = bp === 'desktop' ? 'sidebar' : bp === 'tablet' ? 'rail' : 'bottom';
  const navWidth = navMode === 'sidebar' ? SIDEBAR_WIDTH : navMode === 'rail' ? RAIL_WIDTH : 0;

  return {
    width,
    height,
    bp,
    isCompact: bp === 'compact',
    isPhone: bp === 'compact' || bp === 'phone',
    isTablet: bp === 'tablet',
    isDesktop: bp === 'desktop',
    navMode,
    navWidth,
    gutter: bp === 'compact' ? 16 : bp === 'phone' ? 20 : bp === 'tablet' ? 32 : 44,
    contentMaxWidth: 1140,
  };
}
