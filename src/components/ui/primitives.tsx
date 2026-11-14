import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  LayoutChangeEvent,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme/ThemeContext';
import { elevation, RADIUS, SPACE, TAP, TYPE } from '../../theme/theme';
import { NATIVE_DRIVER, SPRING } from './motion';

export type FeatherName = keyof typeof Feather.glyphMap;

/* --------------------------------------------------------------------------
   Touchable — Pressable with premium press / hover feedback
   -------------------------------------------------------------------------- */

interface TouchableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
  hoverStyle?: StyleProp<ViewStyle>;
  scaleOnPress?: boolean;
  children?: React.ReactNode;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const Touchable: React.FC<TouchableProps> = ({
  style,
  pressedStyle,
  hoverStyle,
  scaleOnPress = true,
  children,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...rest
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  const springTo = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: NATIVE_DRIVER, ...SPRING.snappy }).start();

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        if (scaleOnPress) springTo(0.96);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        if (scaleOnPress) springTo(1);
        onPressOut?.(e);
      }}
      onHoverIn={(e) => {
        setHovered(true);
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        setHovered(false);
        onHoverOut?.(e);
      }}
      style={[
        style,
        hovered && !pressed && (hoverStyle || { opacity: 0.94 }),
        pressed && [{ opacity: scaleOnPress ? 0.9 : 0.85 }, pressedStyle],
        rest.disabled && { opacity: 0.45 },
        scaleOnPress && { transform: [{ scale }] },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
};

/* --------------------------------------------------------------------------
   Button
   -------------------------------------------------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger' | 'gradient';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  icon?: FeatherName;
  iconRight?: FeatherName;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  flex?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const BUTTON_HEIGHT: Record<ButtonSize, number> = { sm: 36, md: TAP, lg: 52 };
const BUTTON_FONT: Record<ButtonSize, number> = { sm: 13, md: 14.5, lg: 15.5 };

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  icon,
  iconRight,
  variant = 'primary',
  size = 'md',
  fullWidth,
  flex,
  loading,
  disabled,
  style,
}) => {
  const theme = useTheme();

  const palette = {
    primary: { bg: theme.primaryBg, fg: theme.primaryText, border: 'transparent' },
    gradient: { bg: 'transparent', fg: theme.onGradient, border: 'transparent' },
    secondary: { bg: theme.card, fg: theme.text, border: theme.borderStrong },
    soft: { bg: theme.accentSoft, fg: theme.accentText, border: 'transparent' },
    ghost: { bg: 'transparent', fg: theme.text, border: 'transparent' },
    danger: { bg: theme.dangerSoft, fg: theme.danger, border: 'transparent' },
  }[variant];

  const h = BUTTON_HEIGHT[size];
  const content = (
    <>
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : icon ? (
        <Feather name={icon} size={size === 'sm' ? 15 : 17} color={palette.fg} />
      ) : null}
      <Text
        numberOfLines={1}
        style={{
          color: palette.fg,
          fontSize: BUTTON_FONT[size],
          fontWeight: '700',
          letterSpacing: -0.1,
        }}
      >
        {label}
      </Text>
      {iconRight ? (
        <Feather name={iconRight} size={size === 'sm' ? 15 : 17} color={palette.fg} />
      ) : null}
    </>
  );

  const base: ViewStyle = {
    height: h,
    paddingHorizontal: size === 'sm' ? 14 : size === 'md' ? 18 : 22,
    borderRadius: size === 'lg' ? RADIUS.lg : RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: palette.bg,
    borderWidth: variant === 'secondary' ? 1 : 0,
    borderColor: palette.border,
    alignSelf: fullWidth ? 'stretch' : 'auto',
    overflow: 'hidden',
  };

  return (
    <Touchable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        base,
        flex && { flex: 1 },
        variant === 'primary' && elevation(theme, 1),
        style,
      ]}
    >
      {variant === 'gradient' ? (
        <LinearGradient
          colors={theme.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill]}
        />
      ) : null}
      {content}
    </Touchable>
  );
};

/* --------------------------------------------------------------------------
   IconButton
   -------------------------------------------------------------------------- */

interface IconButtonProps {
  icon: FeatherName;
  onPress?: () => void;
  variant?: 'ghost' | 'soft' | 'solid' | 'outline' | 'active';
  size?: number;
  color?: string;
  accessibilityLabel: string;
  disabled?: boolean;
  badge?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  variant = 'soft',
  size = 40,
  color,
  accessibilityLabel,
  disabled,
  badge,
  style,
}) => {
  const theme = useTheme();
  const look = {
    ghost: { bg: 'transparent', fg: theme.subtext, border: 'transparent' },
    soft: { bg: theme.cardAlt, fg: theme.text, border: 'transparent' },
    outline: { bg: theme.card, fg: theme.text, border: theme.border },
    solid: { bg: theme.primaryBg, fg: theme.primaryText, border: 'transparent' },
    active: { bg: theme.accentSoft, fg: theme.accentText, border: 'transparent' },
  }[variant];

  return (
    <Touchable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={size < TAP ? (TAP - size) / 2 : 0}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size >= 40 ? RADIUS.md : RADIUS.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: look.bg,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: look.border,
        },
        style,
      ]}
    >
      <Feather name={icon} size={Math.round(size * 0.45)} color={color || look.fg} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            width: 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: theme.accent,
          }}
        />
      ) : null}
    </Touchable>
  );
};

/* --------------------------------------------------------------------------
   Card
   -------------------------------------------------------------------------- */

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  padding?: number;
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  onPress,
  padding = SPACE.lg,
  elevated = true,
  style,
  accessibilityLabel,
}) => {
  const theme = useTheme();
  const base: ViewStyle = {
    backgroundColor: theme.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: theme.border,
    padding,
  };
  if (onPress) {
    return (
      <Touchable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[base, elevated && elevation(theme, 1), style]}
        hoverStyle={{ borderColor: theme.borderStrong }}
      >
        {children}
      </Touchable>
    );
  }
  return <View style={[base, elevated && elevation(theme, 1), style]}>{children}</View>;
};

/* --------------------------------------------------------------------------
   Chip
   -------------------------------------------------------------------------- */

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: FeatherName;
  count?: number;
  dotColor?: string;
}

export const Chip: React.FC<ChipProps> = ({ label, selected, onPress, icon, count, dotColor }) => {
  const theme = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        height: 38,
        paddingHorizontal: 14,
        borderRadius: RADIUS.pill,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        backgroundColor: selected ? theme.text : theme.card,
        borderWidth: 1,
        borderColor: selected ? theme.text : theme.border,
      }}
    >
      {dotColor ? (
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }} />
      ) : null}
      {icon ? (
        <Feather name={icon} size={14} color={selected ? theme.bg : theme.subtext} />
      ) : null}
      <Text
        style={{
          fontSize: 13.5,
          fontWeight: selected ? '700' : '600',
          color: selected ? theme.bg : theme.subtext,
        }}
      >
        {label}
      </Text>
      {typeof count === 'number' ? (
        <Text
          style={{
            fontSize: 12,
            fontWeight: '700',
            color: selected ? theme.bg : theme.muted,
            opacity: 0.8,
          }}
        >
          {count}
        </Text>
      ) : null}
    </Touchable>
  );
};

/* --------------------------------------------------------------------------
   Typography helpers
   -------------------------------------------------------------------------- */

export const Overline: React.FC<{ children: React.ReactNode; style?: StyleProp<TextStyle> }> = ({
  children,
  style,
}) => {
  const theme = useTheme();
  return <Text style={[TYPE.overline, { color: theme.muted }, style]}>{children}</Text>;
};

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}) => {
  const theme = useTheme();
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
        style,
      ]}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[TYPE.headline, { color: theme.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[TYPE.caption, { color: theme.muted, marginTop: 2 }]}>{subtitle}</Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Touchable
          onPress={onAction}
          scaleOnPress={false}
          hitSlop={10}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}
        >
          <Text style={{ color: theme.accentText, fontSize: 13.5, fontWeight: '700' }}>
            {actionLabel}
          </Text>
          <Feather name="chevron-right" size={15} color={theme.accentText} />
        </Touchable>
      ) : null}
    </View>
  );
};

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, right }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[TYPE.title, { color: theme.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[TYPE.callout, { color: theme.subtext, marginTop: 4 }]}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
};

/* --------------------------------------------------------------------------
   SearchBar
   -------------------------------------------------------------------------- */

interface SearchBarProps {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
  autoFocus?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({ value, onChangeText, placeholder, style, autoFocus }) => {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        {
          height: 48,
          borderRadius: RADIUS.lg,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: theme.card,
          borderWidth: 1.5,
          borderColor: focused ? theme.accent : theme.border,
        },
        style,
      ]}
    >
      <Feather name="search" size={18} color={focused ? theme.accentText : theme.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || 'Search'}
        placeholderTextColor={theme.muted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        returnKeyType="search"
        autoFocus={autoFocus}
        style={[
          { flex: 1, fontSize: 15, color: theme.text, paddingVertical: 0, height: '100%' },
          // Remove the default web focus outline; the border shows focus instead
          { outlineStyle: 'none' } as unknown as TextStyle,
        ]}
      />
      {value.length > 0 ? (
        <Touchable
          onPress={() => onChangeText('')}
          hitSlop={10}
          accessibilityLabel="Clear search"
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.cardAlt,
          }}
        >
          <Feather name="x" size={14} color={theme.subtext} />
        </Touchable>
      ) : null}
    </View>
  );
};

/* --------------------------------------------------------------------------
   TextField
   -------------------------------------------------------------------------- */

interface TextFieldProps {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  icon?: FeatherName;
  style?: StyleProp<ViewStyle>;
  autoCapitalize?: 'none' | 'sentences';
}

export const TextField: React.FC<TextFieldProps> = ({
  value,
  onChangeText,
  placeholder,
  icon,
  style,
  autoCapitalize,
}) => {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        {
          height: TAP,
          borderRadius: RADIUS.md,
          paddingHorizontal: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: theme.cardAlt,
          borderWidth: 1.5,
          borderColor: focused ? theme.accent : 'transparent',
        },
        style,
      ]}
    >
      {icon ? <Feather name={icon} size={16} color={theme.muted} /> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        autoCapitalize={autoCapitalize}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          { flex: 1, fontSize: 14.5, color: theme.text, paddingVertical: 0, height: '100%' },
          { outlineStyle: 'none' } as unknown as TextStyle,
        ]}
      />
    </View>
  );
};

/* --------------------------------------------------------------------------
   Segmented control
   -------------------------------------------------------------------------- */

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string; icon?: FeatherName }[];
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}

export function Segmented<T extends string>({ value, options, onChange, style }: SegmentedProps<T>) {
  const theme = useTheme();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const pos = useRef(new Animated.Value(idx)).current;
  useEffect(() => {
    Animated.spring(pos, { toValue: idx, useNativeDriver: NATIVE_DRIVER, ...SPRING.gentle }).start();
  }, [idx, pos]);

  const PAD = 4;
  const GAP = 4;
  const thumbW = w > 0 ? (w - PAD * 2 - GAP * (options.length - 1)) / options.length : 0;

  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[
        {
          flexDirection: 'row',
          padding: PAD,
          borderRadius: RADIUS.md + 2,
          backgroundColor: theme.cardAlt,
          gap: GAP,
        },
        style,
      ]}
    >
      {thumbW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: PAD,
              bottom: PAD,
              left: PAD,
              width: thumbW,
              borderRadius: RADIUS.sm + 2,
              backgroundColor: theme.card,
              transform: [
                {
                  translateX: pos.interpolate({
                    inputRange: [0, Math.max(1, options.length - 1)],
                    outputRange: [0, Math.max(1, options.length - 1) * (thumbW + GAP)],
                  }),
                },
              ],
            },
            elevation(theme, 1),
          ]}
        />
      ) : null}
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Touchable
            key={o.value}
            onPress={() => onChange(o.value)}
            scaleOnPress={false}
            hoverStyle={{ opacity: 1 }}
            pressedStyle={{ opacity: 0.7 }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              height: 36,
              borderRadius: RADIUS.sm + 2,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingHorizontal: 10,
            }}
          >
            {o.icon ? <Feather name={o.icon} size={14} color={active ? theme.text : theme.muted} /> : null}
            {o.label ? (
              <Text
                numberOfLines={1}
                style={{ fontSize: 13.5, fontWeight: active ? '700' : '600', color: active ? theme.text : theme.muted }}
              >
                {o.label}
              </Text>
            ) : null}
          </Touchable>
        );
      })}
    </View>
  );
}

/* --------------------------------------------------------------------------
   ResponsiveGrid — measures its own width, equal gaps, no orphan stretching
   -------------------------------------------------------------------------- */

interface ResponsiveGridProps<T> {
  data: T[];
  renderItem: (item: T, index: number, itemWidth: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  /** Minimum width per item; column count is derived from available width */
  minItemWidth: number;
  maxColumns?: number;
  gap?: number;
}

export function ResponsiveGrid<T>({
  data,
  renderItem,
  keyExtractor,
  minItemWidth,
  maxColumns = 6,
  gap = SPACE.md,
}: ResponsiveGridProps<T>) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => {
    const next = Math.floor(e.nativeEvent.layout.width);
    if (next !== w) setW(next);
  };
  const fit = w > 0 ? Math.max(1, Math.min(maxColumns, Math.floor((w + gap) / (minItemWidth + gap)))) : 1;
  // For short lists, avoid a lonely last row (e.g. 4 items → 2×2 instead of 3+1)
  let cols = Math.min(fit, Math.max(1, data.length));
  if (data.length <= 8) {
    for (let c = cols; c >= 2; c--) {
      if (data.length % c === 0) {
        cols = c;
        break;
      }
    }
  }
  const itemW = w > 0 ? Math.floor((w - gap * (cols - 1)) / cols) : 0;

  return (
    <View onLayout={onLayout} style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {w > 0 &&
        data.map((item, i) => (
          <View key={keyExtractor(item, i)} style={{ width: itemW }}>
            {renderItem(item, i, itemW)}
          </View>
        ))}
    </View>
  );
}

/* --------------------------------------------------------------------------
   EmptyState
   -------------------------------------------------------------------------- */

export const EmptyState: React.FC<{
  icon: FeatherName;
  title: string;
  message: string;
  action?: React.ReactNode;
}> = ({ icon, title, message, action }) => {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 10 }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.accentSoft,
          marginBottom: 6,
        }}
      >
        <Feather name={icon} size={26} color={theme.accentText} />
      </View>
      <Text style={[TYPE.headline, { color: theme.text, textAlign: 'center' }]}>{title}</Text>
      <Text
        style={[TYPE.callout, { color: theme.subtext, textAlign: 'center', maxWidth: 320 }]}
      >
        {message}
      </Text>
      {action ? <View style={{ marginTop: 10 }}>{action}</View> : null}
    </View>
  );
};

/* --------------------------------------------------------------------------
   ListRow — settings / menu row
   -------------------------------------------------------------------------- */

interface ListRowProps {
  icon: FeatherName;
  iconColor?: string;
  iconBg?: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  destructive?: boolean;
  showChevron?: boolean;
  last?: boolean;
}

export const ListRow: React.FC<ListRowProps> = ({
  icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  onPress,
  right,
  destructive,
  showChevron = !!onPress,
  last,
}) => {
  const theme = useTheme();
  const fg = destructive ? theme.danger : iconColor || theme.accentText;
  const bg = destructive ? theme.dangerSoft : iconBg || theme.accentSoft;
  const body = (
    <>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: RADIUS.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg,
        }}
      >
        <Feather name={icon} size={18} color={fg} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={[TYPE.subhead, { color: destructive ? theme.danger : theme.text }]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} style={[TYPE.caption, { color: theme.muted, marginTop: 2 }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {showChevron ? <Feather name="chevron-right" size={18} color={theme.muted} /> : null}
    </>
  );
  const rowStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: SPACE.lg,
    minHeight: 64,
    borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
    borderBottomColor: theme.borderStrong,
  };
  if (onPress) {
    return (
      <Touchable
        onPress={onPress}
        scaleOnPress={false}
        style={rowStyle}
        pressedStyle={{ backgroundColor: theme.cardAlt, opacity: 1 }}
        hoverStyle={{ backgroundColor: theme.cardAlt }}
      >
        {body}
      </Touchable>
    );
  }
  return <View style={rowStyle}>{body}</View>;
};
