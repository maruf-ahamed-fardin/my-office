import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FileCategory } from '../../core/file-types';
import { MONO_FONT, NATIVE_FORMAT_PALETTE } from '../../theme/theme';

interface FormatEmblemProps {
  category: FileCategory;
  extension?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const FormatEmblem: React.FC<FormatEmblemProps> = ({
  category,
  extension,
  size = 'md',
}) => {
  const palette = NATIVE_FORMAT_PALETTE[category] || NATIVE_FORMAT_PALETTE.binary;

  const dimensions =
    size === 'sm'
      ? { box: 34, radius: 8, icon: 15, font: 7.5 }
      : size === 'lg'
      ? { box: 44, radius: 10, icon: 20, font: 9 }
      : { box: 38, radius: 8, icon: 17, font: 8 };

  return (
    <View
      style={[
        styles.container,
        {
          width: dimensions.box,
          height: dimensions.box,
          borderRadius: dimensions.radius,
          backgroundColor: palette.tintBg,
          borderColor: palette.borderHex,
        },
      ]}
    >
      <MaterialCommunityIcons
        name={palette.iconName}
        size={dimensions.icon}
        color={palette.textHex}
      />
      <Text
        numberOfLines={1}
        style={[
          styles.badgeText,
          { color: palette.textHex, fontSize: dimensions.font },
        ]}
      >
        {(extension || palette.shortBadge).toUpperCase().slice(0, 4)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  badgeText: {
    fontFamily: MONO_FONT,
    fontWeight: '700',
    letterSpacing: 0.2,
    marginTop: 1,
  },
});
