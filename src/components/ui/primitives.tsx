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
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import {
  elevation,
  fontWeightStyle,
  RADIUS,
  SPACE,
  TABULAR_NUMS,
  TAP,
  TYPE,
} from '../../theme/theme';
import { haptic } from '../../core/haptics';
import { NATIVE_DRIVER, SPRING, useReduceMotion } from './motion';

export type FeatherName = React.ComponentProps<typeof Feather>['name'];

/* --------------------------------------------------------------------------
   Touchable — tactile scale(0.97) spring feedback + hover + haptic
   -------------------------------------------------------------------------- */

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface TouchableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  hoverStyle?: ViewStyle;
  pressedStyle?: ViewStyle;
  scaleOnPress?: boolean;
  pressScale?: number;
  hapticFeedback?: 'none' | 'tap' | 'select';
  children?: React.ReactNode;
}

export const Touchable: React.FC<TouchableProps> = ({
  style,
  hoverStyle,
  pressedStyle,
  scaleOnPress = true,
  pressScale = 0.97,
  hapticFeedback = 'none',
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  children,
  ...rest
}) => {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  const springTo = (toValue: number) => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue,
      useNativeDriver: NATIVE_DRIVER,
      ...SPRING.snappy,
    }).start();
  };

  return (
    <AnimatedPressable
      {...rest}
      onPress={(e) => {
        if (hapticFeedback !== 'none') haptic(hapticFeedback);
        onPress?.(e);
      }}
      onPressIn={(e) => {
        setPressed(true);
        if (scaleOnPress) springTo(pressScale);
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
        pressed && [{ opacity: scaleOnPress ? 0.92 : 0.86 }, pressedStyle],
        rest.disabled && { opacity: 0.42 },
        scaleOnPress && !reduceMotion && { transform: [{ scale }] },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
};

/* --------------------------------------------------------------------------
   Button — Material 3 & Apple HIG calibrated heights + 48dp hitSlop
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

const BUTTON_HEIGHT: Record<ButtonSize, number> = { sm: 36, md: 46, lg: 52 };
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
    ghost: { bg: 'transparent', fg: theme.subtext, border: 'transparent' },
    danger: { bg: theme.dangerSoft, fg: theme.danger, border: 'transparent' },
  }[variant];

  const h = BUTTON_HEIGHT[size];
  const slop = h < TAP ? Math.ceil((TAP - h) / 2) : 0;

  const content = (
    <>
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : icon ? (
        <Feather name={icon} size={size === 'sm' ? 14.5 : 16.5} color={palette.fg} />
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          fontWeightStyle('600'),
          {
            color: palette.fg,
            fontSize: BUTTON_FONT[size],
            letterSpacing: -0.1,
          },
        ]}
      >
        {label}
      </Text>
      {iconRight ? (
        <Feather name={iconRight} size={size === 'sm' ? 14.5 : 16.5} color={palette.fg} />
      ) : null}
    </>
  );

  const base: ViewStyle = {
    height: h,
    paddingHorizontal: size === 'sm' ? 13 : size === 'md' ? 18 : 22,
    borderRadius: size === 'lg' ? RADIUS.lg : RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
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
      hitSlop={slop}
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
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {content}
    </Touchable>
  );
};

/* --------------------------------------------------------------------------
   IconButton — guarantees 48dp touch area via automatic hitSlop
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
  size = 42,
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
      hitSlop={size < TAP ? Math.ceil((TAP - size) / 2) : 0}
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
      <Feather name={icon} size={Math.round(size * 0.43)} color={color || look.fg} />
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
   Card — single depth declaration (clean tonal surface, no double ghost border)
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
  padding = SPACE.xl,
  elevated = false,
  style,
  accessibilityLabel,
}) => {
  const theme = useTheme();
  const base: ViewStyle = {
    backgroundColor: theme.card,
    borderRadius: RADIUS.lg,
    borderWidth: elevated ? 0 : 1,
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
   Chip — calm tonal pills with tabular count
   -------------------------------------------------------------------------- */

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: FeatherName;
  count?: number;
  dotColor?: string;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected,
  onPress,
  icon,
  count,
  dotColor,
}) => {
  const theme = useTheme();
  return (
    <Touchable
      onPress={onPress}
      hitSlop={5}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        height: 36,
        paddingHorizontal: 14,
        borderRadius: RADIUS.pill,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: selected ? theme.primaryBg : theme.card,
        borderWidth: 1,
        borderColor: selected ? theme.primaryBg : theme.border,
      }}
    >
      {dotColor ? (
        <View
          style={{
            width: 7,
            height: 7,
            borderRadius: 3.5,
            backgroundColor: dotColor,
          }}
        />
      ) : null}
      {icon ? (
        <Feather
          name={icon}
          size={13.5}
          color={selected ? theme.primaryText : theme.subtext}
        />
      ) : null}
      <Text
        style={[
          fontWeightStyle(selected ? '600' : '500'),
          {
            fontSize: 13,
            color: selected ? theme.primaryText : theme.subtext,
          },
        ]}
      >
        {label}
      </Text>
      {typeof count === 'number' ? (
        <Text
          style={[
            fontWeightStyle('600'),
            TABULAR_NUMS,
            {
              fontSize: 11.5,
              color: selected ? theme.primaryText : theme.muted,
              opacity: selected ? 0.78 : 0.85,
            },
          ]}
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

export const Overline: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}> = ({ children, style }) => {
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
        {
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
        },
        style,
      ]}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[TYPE.headline, { color: theme.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[TYPE.caption, { color: theme.muted, marginTop: 3 }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Touchable
          onPress={onAction}
          scaleOnPress={false}
          hitSlop={12}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4 }}
        >
          <Text
            style={[
              fontWeightStyle('600'),
              { color: theme.accentText, fontSize: 13 },
            ]}
          >
            {actionLabel}
          </Text>
          <Feather name="arrow-up-right" size={14} color={theme.accentText} />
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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[TYPE.display, { color: theme.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[TYPE.callout, { color: theme.subtext, marginTop: 3 }]}>
            {subtitle}
          </Text>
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

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder,
  style,
  autoFocus,
}) => {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        {
          height: TAP,
          borderRadius: RADIUS.md,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: focused ? theme.accent : theme.border,
        },
        style,
      ]}
    >
      <Feather name="search" size={17} color={focused ? theme.accentText : theme.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || 'Search'}
        placeholderTextColor={theme.muted}
        selectionColor={theme.accent}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        returnKeyType="search"
        autoFocus={autoFocus}
        style={[
          fontWeightStyle('400'),
          { flex: 1, fontSize: 14.5, color: theme.text, paddingVertical: 0, height: '100%' },
          { outlineStyle: 'none' } as unknown as TextStyle,
        ]}
      />
      {value.length > 0 ? (
        <Touchable
          onPress={() => onChangeText('')}
          hitSlop={12}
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
          <Feather name="x" size={13} color={theme.subtext} />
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
          paddingHorizontal: 13,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 9,
          backgroundColor: theme.cardAlt,
          borderWidth: 1,
          borderColor: focused ? theme.accent : theme.border,
        },
        style,
      ]}
    >
      {icon ? <Feather name={icon} size={16} color={focused ? theme.accentText : theme.muted} /> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        selectionColor={theme.accent}
        autoCapitalize={autoCapitalize}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          fontWeightStyle('400'),
          { flex: 1, fontSize: 14.5, color: theme.text, paddingVertical: 0, height: '100%' },
          { outlineStyle: 'none' } as unknown as TextStyle,
        ]}
      />
    </View>
  );
};

/* --------------------------------------------------------------------------
   Segmented control — fluid spring sliding pill
   -------------------------------------------------------------------------- */

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string; icon?: FeatherName }[];
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  style,
}: SegmentedProps<T>) {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const pos = useRef(new Animated.Value(idx)).current;

  useEffect(() => {
    if (reduceMotion) {
      pos.setValue(idx);
      return;
    }
    Animated.spring(pos, {
      toValue: idx,
      useNativeDriver: NATIVE_DRIVER,
      ...SPRING.gentle,
    }).start();
  }, [idx, pos, reduceMotion]);

  const PAD = 3;
  const GAP = 3;
  const thumbW = w > 0 ? (w - PAD * 2 - GAP * (options.length - 1)) / options.length : 0;

  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[
        {
          flexDirection: 'row',
          padding: PAD,
          borderRadius: RADIUS.md,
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
              borderRadius: RADIUS.sm,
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
            hapticFeedback="select"
            hoverStyle={{ opacity: 1 }}
            pressedStyle={{ opacity: 0.72 }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              height: 36,
              borderRadius: RADIUS.sm,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingHorizontal: 10,
            }}
          >
            {o.icon ? (
              <Feather
                name={o.icon}
                size={14}
                color={active ? theme.text : theme.muted}
              />
            ) : null}
            {o.label ? (
              <Text
                numberOfLines={1}
                style={[
                  fontWeightStyle(active ? '600' : '500'),
                  {
                    fontSize: 13,
                    color: active ? theme.text : theme.muted,
                  },
                ]}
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
  const fit =
    w > 0 ? Math.max(1, Math.min(maxColumns, Math.floor((w + gap) / (minItemWidth + gap)))) : 1;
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
    <View style={{ alignItems: 'center', paddingVertical: 44, paddingHorizontal: 24, gap: 8 }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: RADIUS.lg,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.cardAlt,
          marginBottom: 6,
        }}
      >
        <Feather name={icon} size={22} color={theme.subtext} />
      </View>
      <Text style={[TYPE.headline, { color: theme.text, textAlign: 'center' }]}>{title}</Text>
      <Text
        style={[
          TYPE.callout,
          { color: theme.subtext, textAlign: 'center', maxWidth: 310 },
        ]}
      >
        {message}
      </Text>
      {action ? <View style={{ marginTop: 12 }}>{action}</View> : null}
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
  const fg = destructive ? theme.danger : iconColor || theme.text;
  const bg = destructive ? theme.dangerSoft : iconBg || theme.cardAlt;
  const body = (
    <>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: RADIUS.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg,
        }}
      >
        <Feather name={icon} size={17} color={fg} />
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
      {showChevron ? <Feather name="chevron-right" size={17} color={theme.muted} /> : null}
    </>
  );
  const rowStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
    paddingHorizontal: SPACE.lg,
    minHeight: 62,
    borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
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
