import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { FileCategory } from '../../core/file-types';
import { useTheme } from '../../theme/ThemeContext';
import {
  fontWeightStyle,
  formatInk,
  NATIVE_FORMAT_PALETTE,
} from '../../theme/theme';

interface FormatEmblemProps {
  category: FileCategory;
  extension?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
}

const DIMS = {
  sm: { box: 36, radius: 10, sheet: 22, font: 0 },
  md: { box: 44, radius: 12, sheet: 26, font: 0 },
  lg: { box: 54, radius: 15, sheet: 30, font: 8.5 },
  xl: { box: 68, radius: 19, sheet: 36, font: 9.5 },
} as const;

/**
 * Custom-authored multi-tone vector folded-paper document icon.
 * Replaces generic font icons with crisp architectural geometry for every file format.
 */
const VectorSheetGlyph: React.FC<{
  category: FileCategory;
  size: number;
  accent: string;
  isDark: boolean;
}> = ({ category, size, accent, isDark }) => {
  const sheetFill = isDark ? '#1F2330' : '#FFFFFF';
  const sheetStroke = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(18,20,26,0.10)';
  const mutedLine = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(18,20,26,0.22)';

  const renderInner = () => {
    switch (category) {
      case 'word':
        return (
          <>
            <Rect x="7.5" y="11" width="6.5" height="1.9" rx="0.95" fill={accent} />
            <Rect x="7.5" y="14.3" width="9" height="1.5" rx="0.75" fill={mutedLine} />
            <Rect x="7.5" y="17.1" width="7.2" height="1.5" rx="0.75" fill={mutedLine} />
          </>
        );
      case 'pdf':
        return (
          <Path
            d="M12 11.2C13.1 13.8 10.1 17.5 8.5 18.2C9.8 18.4 13.8 16.4 15.8 16.7C14.6 15.3 11.4 13.4 12 11.2Z"
            stroke={accent}
            strokeWidth={1.65}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={`${accent}22`}
          />
        );
      case 'excel':
        return (
          <>
            <Rect
              x="7.5"
              y="11"
              width="9"
              height="7.5"
              rx="1.2"
              stroke={accent}
              strokeWidth={1.4}
              fill={`${accent}14`}
            />
            <Line x1="11.5" y1="11" x2="11.5" y2="18.5" stroke={accent} strokeWidth={1.3} />
            <Line x1="7.5" y1="14.75" x2="16.5" y2="14.75" stroke={accent} strokeWidth={1.3} />
          </>
        );
      case 'pptx':
        return (
          <>
            <Rect
              x="7.3"
              y="11.2"
              width="9.4"
              height="6.8"
              rx="1.3"
              stroke={accent}
              strokeWidth={1.45}
              fill={`${accent}18`}
            />
            <Circle cx="10.4" cy="14.6" r="1.4" fill={accent} />
            <Line x1="13" y1="13.8" x2="15.2" y2="13.8" stroke={accent} strokeWidth={1.3} strokeLinecap="round" />
            <Line x1="13" y1="15.7" x2="14.6" y2="15.7" stroke={mutedLine} strokeWidth={1.3} strokeLinecap="round" />
          </>
        );
      case 'canva':
        return (
          <>
            <Path
              d="M8 17.8C9.4 13.6 12.2 11.8 16 12"
              stroke={accent}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
            <Circle cx="8.2" cy="17.6" r="1.4" fill={accent} />
            <Circle cx="15.8" cy="12" r="1.4" fill={accent} />
          </>
        );
      case 'archive':
        return (
          <>
            <Line x1="12" y1="10.2" x2="12" y2="18.8" stroke={accent} strokeWidth={1.6} strokeDasharray="1.8 1.6" />
            <Rect x="10.5" y="15.5" width="3" height="2.8" rx="0.8" fill={accent} />
          </>
        );
      case 'code':
        return (
          <Path
            d="M10.2 12.5L8 14.8L10.2 17.1M13.8 12.5L16 14.8L13.8 17.1"
            stroke={accent}
            strokeWidth={1.55}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      default:
        return (
          <>
            <Rect x="8" y="12" width="8" height="1.6" rx="0.8" fill={accent} />
            <Rect x="8" y="15.2" width="5.5" height="1.6" rx="0.8" fill={mutedLine} />
          </>
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Main folded paper body */}
      <Path
        d="M5 4.2C5 3.26112 5.76112 2.5 6.7 2.5H14.2L19 7.3V19.8C19 20.7389 18.2389 21.5 17.3 21.5H6.7C5.76112 21.5 5 20.7389 5 19.8V4.2Z"
        fill={sheetFill}
        stroke={sheetStroke}
        strokeWidth={1.1}
      />
      {/* Corner dog-ear fold */}
      <Path
        d="M14.2 2.5L19 7.3H15.4C14.7373 7.3 14.2 6.76274 14.2 6.1V2.5Z"
        fill={accent}
      />
      {renderInner()}
    </Svg>
  );
};

export const FormatEmblem: React.FC<FormatEmblemProps> = ({
  category,
  extension,
  size = 'md',
  showLabel,
}) => {
  const theme = useTheme();
  const palette = NATIVE_FORMAT_PALETTE[category] || NATIVE_FORMAT_PALETTE.binary;
  const ink = formatInk(category, theme);
  const d = DIMS[size];
  const withLabel = showLabel ?? d.font > 0;

  return (
    <View
      style={{
        width: d.box,
        height: d.box,
        borderRadius: d.radius,
        backgroundColor: palette.tintBg,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <VectorSheetGlyph
        category={category}
        size={withLabel ? d.sheet - 4 : d.sheet}
        accent={palette.solidHex}
        isDark={theme.isDark}
      />
      {withLabel ? (
        <Text
          numberOfLines={1}
          style={[
            fontWeightStyle('700'),
            {
              color: ink,
              fontSize: d.font || 8,
              letterSpacing: 0.4,
              marginTop: 1,
            },
          ]}
        >
          {(extension || palette.shortBadge).toUpperCase().slice(0, 4)}
        </Text>
      ) : null}
    </View>
  );
};
