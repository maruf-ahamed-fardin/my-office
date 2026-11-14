import React from 'react';
import { Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem, whenLabel } from '../../core/file-types';
import { useTheme } from '../../theme/ThemeContext';
import { elevation, NATIVE_FORMAT_PALETTE, RADIUS, SPACE, TYPE } from '../../theme/theme';
import { FormatEmblem } from '../icons/FormatEmblem';
import { Touchable } from '../ui/primitives';
import { haptic } from '../../core/haptics';

export function fileMeta(f: UniversalFileItem) {
  const label = NATIVE_FORMAT_PALETTE[f.category]?.label || 'File';
  return `${label} · ${f.sizeFormatted}`;
}

interface FileItemProps {
  file: UniversalFileItem;
  onPress: () => void;
  onMore: () => void;
  onToggleStar?: () => void;
  /** Long-press handler; defaults to opening the actions (onMore) */
  onLongPress?: () => void;
  /** Draw a divider under the row (when grouped inside a card) */
  divider?: boolean;
}

function useLongPress(fn: () => void) {
  return {
    delayLongPress: 350,
    onLongPress: () => {
      haptic('select');
      fn();
    },
  };
}

/** Compact list row — use inside a grouped Card */
export const FileRow: React.FC<FileItemProps> = ({ file, onPress, onMore, onToggleStar, onLongPress, divider }) => {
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
        paddingRight: SPACE.sm,
        paddingVertical: 12,
        minHeight: 72,
        borderBottomWidth: divider ? 1 : 0,
        borderBottomColor: theme.border,
      }}
    >
      <FormatEmblem category={file.category} extension={file.extension} size="md" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[TYPE.subhead, { color: theme.text }]}>
          {file.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
          {file.starred ? <Feather name="star" size={12} color="#F5B400" /> : null}
          <Text numberOfLines={1} style={[TYPE.caption, { color: theme.muted, flexShrink: 1 }]}>
            {fileMeta(file)} · {whenLabel(file)}
          </Text>
        </View>
      </View>
      {onToggleStar ? (
        <Touchable
          onPress={onToggleStar}
          hitSlop={6}
          accessibilityLabel={file.starred ? 'Remove star' : 'Add star'}
          style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}
        >
          <Feather name="star" size={18} color={file.starred ? '#F5B400' : theme.muted} />
        </Touchable>
      ) : null}
      <Touchable
        onPress={onMore}
        hitSlop={6}
        accessibilityLabel={`More actions for ${file.name}`}
        style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}
      >
        <Feather name="more-vertical" size={19} color={theme.subtext} />
      </Touchable>
    </Touchable>
  );
};

/** Grid card with a tinted preview area */
export const FileCard: React.FC<FileItemProps> = ({ file, onPress, onMore, onLongPress }) => {
  const theme = useTheme();
  const longPress = useLongPress(onLongPress || onMore);
  const palette = NATIVE_FORMAT_PALETTE[file.category] || NATIVE_FORMAT_PALETTE.binary;
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${file.name}`}
      accessibilityHint="Long-press for more actions"
      {...longPress}
      hoverStyle={{ borderColor: theme.borderStrong }}
      style={[
        {
          backgroundColor: theme.card,
          borderRadius: RADIUS.xl,
          borderWidth: 1,
          borderColor: theme.border,
          overflow: 'hidden',
        },
        elevation(theme, 1),
      ]}
    >
      <View
        style={{
          height: 108,
          backgroundColor: palette.tintBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <FormatEmblem category={file.category} extension={file.extension} size="xl" />
        {file.starred ? (
          <View
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              width: 26,
              height: 26,
              borderRadius: 13,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.card,
            }}
          >
            <Feather name="star" size={13} color="#F5B400" />
          </View>
        ) : null}
        <Touchable
          onPress={onMore}
          hitSlop={6}
          accessibilityLabel={`More actions for ${file.name}`}
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            width: 32,
            height: 32,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.card,
          }}
        >
          <Feather name="more-horizontal" size={17} color={theme.subtext} />
        </Touchable>
      </View>
      <View style={{ padding: 14, gap: 3 }}>
        <Text numberOfLines={1} style={[TYPE.subhead, { color: theme.text, fontSize: 14.5 }]}>
          {file.name}
        </Text>
        <Text numberOfLines={1} style={[TYPE.caption, { color: theme.muted }]}>
          {fileMeta(file)}
        </Text>
      </View>
    </Touchable>
  );
};
