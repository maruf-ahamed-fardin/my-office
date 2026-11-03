import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FileCategory } from '../../core/file-types';
import { NATIVE_FORMAT_PALETTE } from '../../theme/theme';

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
      ? { box: 36, radius: 10, icon: 16, font: 8 }
      : size === 'lg'
      ? { box: 50, radius: 14, icon: 22, font: 10 }
      : { box: 44, radius: 12, icon: 19, font: 9 };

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
        {(extension || palette.shortBadge).toUpperCase().slice(0, 5)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontWeight: '800',
    letterSpacing: 0.2,
    marginTop: 1,
  },
});
