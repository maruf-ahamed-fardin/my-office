import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

export type StudioNavIconName = 'home' | 'files' | 'tools' | 'settings';

/**
 * Custom 1.8px-stroke architectural navigation icons with duotone active fill.
 * Designed specifically for Folio's 24x24 optical grid (Apple SF / Material 3 inspired).
 */
export const NavSvgIcon: React.FC<{
  name: StudioNavIconName;
  color: string;
  active?: boolean;
  size?: number;
}> = ({ name, color, active = false, size = 21 }) => {
  const fillTint = active ? `${color}24` : 'none';
  const sw = active ? 2 : 1.75;

  switch (name) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M3.75 10.25L12 3.5L20.25 10.25V19.25C20.25 20.0784 19.5784 20.75 18.75 20.75H5.25C4.42157 20.75 3.75 20.0784 3.75 19.25V10.25Z"
            fill={fillTint}
            stroke={color}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M9.5 20.75V14.25C9.5 13.6977 9.94772 13.25 10.5 13.25H13.5C14.0523 13.25 14.5 13.6977 14.5 14.25V20.75"
            stroke={color}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );

    case 'files':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M3.5 7.25C3.5 6.00736 4.50736 5 5.75 5H9.38C9.99 5 10.57 5.28 10.95 5.76L12.15 7.25H18.25C19.4926 7.25 20.5 8.25736 20.5 9.5V17.75C20.5 18.9926 19.4926 20 18.25 20H5.75C4.50736 20 3.5 18.9926 3.5 17.75V7.25Z"
            fill={fillTint}
            stroke={color}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Line
            x1="3.75"
            y1="10.5"
            x2="20.25"
            y2="10.5"
            stroke={color}
            strokeWidth={sw * 0.85}
            strokeOpacity={active ? 0.9 : 0.55}
          />
        </Svg>
      );

    case 'tools':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect
            x="3.5"
            y="3.5"
            width="7.25"
            height="7.25"
            rx="2"
            fill={fillTint}
            stroke={color}
            strokeWidth={sw}
          />
          <Rect
            x="13.25"
            y="3.5"
            width="7.25"
            height="7.25"
            rx="2"
            stroke={color}
            strokeWidth={sw}
          />
          <Rect
            x="3.5"
            y="13.25"
            width="7.25"
            height="7.25"
            rx="2"
            stroke={color}
            strokeWidth={sw}
          />
          <Rect
            x="13.25"
            y="13.25"
            width="7.25"
            height="7.25"
            rx="2"
            fill={fillTint}
            stroke={color}
            strokeWidth={sw}
          />
        </Svg>
      );

    case 'settings':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Line
            x1="4"
            y1="7"
            x2="20"
            y2="7"
            stroke={color}
            strokeWidth={sw}
            strokeLinecap="round"
          />
          <Circle
            cx="9"
            cy="7"
            r="2.4"
            fill={active ? color : '#FFFFFF'}
            stroke={color}
            strokeWidth={sw}
          />
          <Line
            x1="4"
            y1="17"
            x2="20"
            y2="17"
            stroke={color}
            strokeWidth={sw}
            strokeLinecap="round"
          />
          <Circle
            cx="15"
            cy="17"
            r="2.4"
            fill={active ? color : '#FFFFFF'}
            stroke={color}
            strokeWidth={sw}
          />
        </Svg>
      );
  }
};

/**
 * Bespoke architectural Folio Brand Emblem — precision folded sheet on deep ink squircle.
 */
export const FolioBrandMark: React.FC<{ size?: number; accent?: string }> = ({
  size = 36,
  accent = '#2952E3',
}) => (
  <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
    <Rect width="40" height="40" rx="11" fill="#12141A" />
    <Rect
      x="0.5"
      y="0.5"
      width="39"
      height="39"
      rx="10.5"
      stroke="rgba(255,255,255,0.12)"
    />
    {/* Archival folded sheet */}
    <Path
      d="M12.5 10.5C12.5 9.67157 13.1716 9 14 9H22.5L28 14.5V29.5C28 30.3284 27.3284 31 26.5 31H14C13.1716 31 12.5 30.3284 12.5 29.5V10.5Z"
      fill="#F6F6F3"
    />
    {/* Precision dog-ear fold */}
    <Path
      d="M22.5 9L28 14.5H23.75C23.0596 14.5 22.5 13.9404 22.5 13.25V9Z"
      fill={accent}
    />
    {/* Editorial typography rules */}
    <Rect x="15.5" y="18" width="9" height="2" rx="1" fill="#12141A" />
    <Rect x="15.5" y="22" width="7" height="1.8" rx="0.9" fill={accent} />
    <Rect x="15.5" y="25.8" width="5" height="1.8" rx="0.9" fill="#8A90A0" />
  </Svg>
);

/**
 * Precision Camera / Document Scanner Viewfinder Glyph
 */
export const ScannerViewfinderIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 8V6C4 4.89543 4.89543 4 6 4H8"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
    <Path
      d="M16 4H18C19.1046 4 20 4.89543 20 6V8"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
    <Path
      d="M20 16V18C20 19.1046 19.1046 20 18 20H16"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
    <Path
      d="M8 20H6C4.89543 20 4 19.1046 4 18V16"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
    <Rect
      x="7.5"
      y="7.5"
      width="9"
      height="9"
      rx="1.8"
      stroke={color}
      strokeWidth={1.75}
      fill={`${color}1F`}
    />
    <Line
      x1="5.5"
      y1="12"
      x2="18.5"
      y2="12"
      stroke={color}
      strokeWidth={1.75}
      strokeLinecap="round"
    />
  </Svg>
);
