import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem, whenLabel } from '../../core/file-types';
import { useTheme } from '../../theme/ThemeContext';
import {
  elevation,
  fontWeightStyle,
  NATIVE_FORMAT_PALETTE,
  RADIUS,
  SPACE,
  TABULAR_NUMS,
  TYPE,
} from '../../theme/theme';
import { FormatEmblem } from '../icons/FormatEmblem';
import { Touchable } from '../ui/primitives';
import { haptic } from '../../core/haptics';
import { FileThumbnail } from './FileThumbnail';

export function fileMeta(f: UniversalFileItem) {
  const label = NATIVE_FORMAT_PALETTE[f.category]?.label || 'File';
  return `${label} · ${f.sizeFormatted}`;
}

interface FileItemProps {
  file: UniversalFileItem;
  onPress: () => void;
  onMore: () => void;
  onToggleStar?: () => void;
  onLongPress?: () => void;
  divider?: boolean;
  width?: number;
}

function useLongPress(fn: () => void) {
  return {
    delayLongPress: 340,
    onLongPress: () => {
      haptic('select');
      fn();
    },
  };
}

/** Breathable list row — 48dp ergonomic actions, custom typography, hairline divider */
export const FileRow: React.FC<FileItemProps> = ({
  file,
  onPress,
  onMore,
  onToggleStar,
  onLongPress,
  divider,
}) => {
  const theme = useTheme();
  const longPress = useLongPress(onLongPress || onMore);
  return (
    <Touchable
      onPress={onPress}
      scaleOnPress={false}
      accessibilityRole="button"
      accessibilityLabel={`Open ${file.name}`}
      accessibilityHint="Long-press for more actions"
      {...longPress}
      pressedStyle={{ backgroundColor: theme.cardAlt, opacity: 1 }}
      hoverStyle={{ backgroundColor: theme.cardAlt }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingLeft: SPACE.lg,
        paddingRight: SPACE.xs + 2,
        paddingVertical: 13,
        minHeight: 70,
        borderBottomWidth: divider ? StyleSheet.hairlineWidth : 0,
        borderBottomColor: theme.borderStrong,
      }}
    >
      <FormatEmblem category={file.category} extension={file.extension} size="md" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[TYPE.subhead, { color: theme.text }]}>
          {file.name.replace(/_/g, ' ')}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            marginTop: 3,
          }}
        >
          {file.starred ? (
            <Feather name="star" size={11.5} color="#E5A000" />
          ) : null}
          <Text
            numberOfLines={1}
            style={[
              TYPE.caption,
              TABULAR_NUMS,
              { color: theme.muted, flexShrink: 1 },
            ]}
          >
            {fileMeta(file)} · {whenLabel(file)}
          </Text>
        </View>
      </View>
      {onToggleStar ? (
        <Touchable
          onPress={onToggleStar}
          scaleOnPress={false}
          hitSlop={6}
          accessibilityLabel={file.starred ? 'Remove star' : 'Add star'}
          style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather
            name="star"
            size={17}
            color={file.starred ? '#E5A000' : theme.muted}
          />
        </Touchable>
      ) : null}
      <Touchable
        onPress={onMore}
        scaleOnPress={false}
        hitSlop={6}
        accessibilityLabel={`More actions for ${file.name}`}
        style={{
          width: 42,
          height: 42,
          borderRadius: 21,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather name="more-horizontal" size={18} color={theme.subtext} />
      </Touchable>
    </Touchable>
  );
};

/** Grid card with live miniature document preview framed on a tonal archival mat */
export const FileCard: React.FC<FileItemProps> = ({
  file,
  onPress,
  onMore,
  onLongPress,
  width = 170,
}) => {
  const theme = useTheme();
  const longPress = useLongPress(onLongPress || onMore);
  const previewW = Math.max(110, width - 20);
  const previewH = Math.round(previewW * 0.82);

  return (
    <View
      style={{
        backgroundColor: theme.card,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: theme.border,
        overflow: 'hidden',
      }}
    >
      <Touchable
        onPress={onPress}
        scaleOnPress={false}
        accessibilityRole="button"
        accessibilityLabel={`Open ${file.name}`}
        accessibilityHint="Long-press for more actions"
        {...longPress}
        hoverStyle={{ opacity: 0.94 }}
        style={{
          backgroundColor: theme.cardAlt,
          paddingTop: 12,
          paddingHorizontal: 10,
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <View
          style={[
            {
              borderTopLeftRadius: 6,
              borderTopRightRadius: 6,
              overflow: 'hidden',
            },
            elevation(theme, 1),
          ]}
        >
          <FileThumbnail file={file} width={previewW} height={previewH} />
        </View>
        {file.starred ? (
          <View
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              width: 24,
              height: 24,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.card,
            }}
          >
            <Feather name="star" size={12} color="#E5A000" />
          </View>
        ) : null}
      </Touchable>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 12,
          paddingRight: 4,
          paddingVertical: 10,
          gap: 8,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.border,
        }}
      >
        <FormatEmblem category={file.category} size="sm" />
        <Touchable
          onPress={onPress}
          scaleOnPress={false}
          style={{ flex: 1, minWidth: 0 }}
        >
          <Text
            numberOfLines={1}
            style={[
              fontWeightStyle('600'),
              { color: theme.text, fontSize: 13.5, letterSpacing: -0.1 },
            ]}
          >
            {file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ')}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              TYPE.caption,
              TABULAR_NUMS,
              { color: theme.muted, marginTop: 1 },
            ]}
          >
            {file.extension} · {file.sizeFormatted}
          </Text>
        </Touchable>
        <Touchable
          onPress={onMore}
          scaleOnPress={false}
          hitSlop={8}
          accessibilityLabel={`More actions for ${file.name}`}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="more-vertical" size={15} color={theme.muted} />
        </Touchable>
      </View>
    </View>
  );
};
