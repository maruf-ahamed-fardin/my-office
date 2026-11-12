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
  /** Horizontal page padding */
  gutter: number;
  /** Max readable width for the content column */
  contentMaxWidth: number;
  /** Width taken by the side navigation (0 on phones) */
  navWidth: number;
}

export const SIDEBAR_WIDTH = 248;
export const RAIL_WIDTH = 84;

export function useLayout(): LayoutInfo {
  const { width, height } = useWindowDimensions();

  const bp: Breakpoint =
    width < 380 ? 'compact' : width < 700 ? 'phone' : width < 1100 ? 'tablet' : 'desktop';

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
    gutter: bp === 'compact' ? 14 : bp === 'phone' ? 18 : bp === 'tablet' ? 28 : 40,
    contentMaxWidth: 1180,
  };
}
