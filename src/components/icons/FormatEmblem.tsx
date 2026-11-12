import React from 'react';
import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FileCategory } from '../../core/file-types';
import { useTheme } from '../../theme/ThemeContext';
import { NATIVE_FORMAT_PALETTE, formatInk } from '../../theme/theme';

interface FormatEmblemProps {
  category: FileCategory;
  extension?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Show the small extension label under the icon */
  showLabel?: boolean;
}

const DIMS = {
  sm: { box: 36, radius: 10, icon: 20, font: 0 },
  md: { box: 46, radius: 13, icon: 24, font: 0 },
  lg: { box: 54, radius: 15, icon: 26, font: 8.5 },
  xl: { box: 68, radius: 20, icon: 32, font: 10 },
} as const;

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
      <MaterialCommunityIcons
        name={palette.iconName}
        size={withLabel ? d.icon - 4 : d.icon}
        color={ink}
      />
      {withLabel ? (
        <Text
          numberOfLines={1}
          style={{
            color: ink,
            fontSize: d.font || 8,
            fontWeight: '800',
            letterSpacing: 0.3,
            marginTop: 1,
          }}
        >
          {(extension || palette.shortBadge).toUpperCase().slice(0, 4)}
        </Text>
      ) : null}
    </View>
  );
};
