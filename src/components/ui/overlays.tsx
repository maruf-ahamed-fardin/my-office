import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import {
  elevation,
  fontWeightStyle,
  RADIUS,
  SPACE,
  TAP,
  TYPE,
} from '../../theme/theme';
import { EASE_DRAWER, EASE_OUT_STRONG, useReduceMotion } from './motion';
import { FeatherName, Touchable } from './primitives';

/* --------------------------------------------------------------------------
   Toast / Snackbar — Material 3 & Sonner-inspired tactile feedback capsule
   -------------------------------------------------------------------------- */

export interface ToastState {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'error';
  action?: { label: string; onPress: () => void };
}

export const Toast: React.FC<{ toast: ToastState | null; bottomOffset: number }> = ({
  toast,
  bottomOffset,
}) => {
  const theme = useTheme();
  const { isPhone } = useLayout();
  const reduceMotion = useReduceMotion();
  const anim = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState<ToastState | null>(null);

  useEffect(() => {
    if (toast) {
      setVisible(toast);
      if (reduceMotion) {
        anim.setValue(1);
        return;
      }
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 210,
        easing: EASE_OUT_STRONG,
        useNativeDriver: true,
      }).start();
    } else if (visible) {
      if (reduceMotion) {
        setVisible(null);
        return;
      }
      Animated.timing(anim, {
        toValue: 0,
        duration: 140,
        easing: EASE_OUT_STRONG,
        useNativeDriver: true,
      }).start(() => setVisible(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.id]);

  if (!visible) return null;
  const tone = visible.tone || 'success';
  const iconName: FeatherName =
    tone === 'error' ? 'alert-circle' : tone === 'info' ? 'info' : 'check';
  const iconColor =
    tone === 'error' ? '#FF707A' : tone === 'info' ? '#85A6FF' : '#3DE08E';

  return (
    <View
      pointerEvents="box-none"
      style={[
        StyleSheet.absoluteFill,
        {
          justifyContent: 'flex-end',
          alignItems: isPhone ? 'center' : 'flex-end',
          paddingBottom: bottomOffset,
          paddingHorizontal: 16,
          zIndex: 100,
        },
      ]}
    >
      <Animated.View
        pointerEvents={visible.action ? 'auto' : 'none'}
        accessibilityLiveRegion="polite"
        style={[
          {
            maxWidth: 420,
            minHeight: TAP,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingLeft: 14,
            paddingRight: visible.action ? 8 : 18,
            paddingVertical: visible.action ? 6 : 11,
            borderRadius: RADIUS.pill,
            backgroundColor: theme.isDark ? '#1D202A' : '#161820',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.09)',
            opacity: anim,
            transform: [
              {
                translateY: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0],
                }),
              },
              {
                scale: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1],
                }),
              },
            ],
          },
          elevation(theme, 3),
        ]}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255,255,255,0.08)',
          }}
        >
          <Feather name={iconName} size={13} color={iconColor} />
        </View>
        <Text
          numberOfLines={2}
          style={[
            fontWeightStyle('500'),
            { color: '#F3F4F7', fontSize: 13.5, flexShrink: 1 },
          ]}
        >
          {visible.message}
        </Text>
        {visible.action ? (
          <Touchable
            onPress={visible.action.onPress}
            accessibilityRole="button"
            accessibilityLabel={visible.action.label}
            hitSlop={8}
            style={{
              height: 34,
              paddingHorizontal: 13,
              marginLeft: 4,
              borderRadius: RADIUS.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(104, 142, 255, 0.22)',
            }}
          >
            <Text
              style={[
                fontWeightStyle('600'),
                { color: '#A3BEFF', fontSize: 13 },
              ]}
            >
              {visible.action.label}
            </Text>
          </Touchable>
        ) : null}
      </Animated.View>
    </View>
  );
};

/* --------------------------------------------------------------------------
   BottomSheet — iOS/Ionic cubic-bezier(0.32, 0.72, 0, 1) fluid sheet
   -------------------------------------------------------------------------- */

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  children,
}) => {
  const theme = useTheme();
  const { isPhone, height } = useLayout();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const anim = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (reduceMotion) {
        anim.setValue(1);
        return;
      }
      Animated.timing(anim, {
        toValue: 1,
        duration: 280,
        easing: EASE_DRAWER,
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      if (reduceMotion) {
        anim.setValue(0);
        setMounted(false);
        return;
      }
      Animated.timing(anim, {
        toValue: 0,
        duration: 180,
        easing: EASE_OUT_STRONG,
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!mounted) return null;

  const sheetTransform = isPhone
    ? [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [380, 0] }) }]
    : [
        { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
        { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
      ];

  return (
    <Modal
      transparent
      visible={mounted}
      onRequestClose={onClose}
      animationType="none"
      statusBarTranslucent
    >
      <View
        style={{
          flex: 1,
          justifyContent: isPhone ? 'flex-end' : 'center',
          alignItems: 'center',
        }}
      >
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.overlay, opacity: anim }]}
        >
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        </Animated.View>

        <Animated.View
          style={[
            {
              width: '100%',
              maxWidth: isPhone ? undefined : 500,
              maxHeight: height * 0.88,
              backgroundColor: theme.card,
              borderTopLeftRadius: RADIUS.xxl,
              borderTopRightRadius: RADIUS.xxl,
              borderBottomLeftRadius: isPhone ? 0 : RADIUS.xxl,
              borderBottomRightRadius: isPhone ? 0 : RADIUS.xxl,
              paddingBottom: isPhone ? Math.max(insets.bottom, SPACE.lg) : SPACE.lg,
              opacity: isPhone ? 1 : anim,
              transform: sheetTransform,
            },
            elevation(theme, 3),
          ]}
        >
          {isPhone ? (
            <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 2 }}>
              <View
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: theme.borderStrong,
                }}
              />
            </View>
          ) : null}
          {title ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: SPACE.xl,
                paddingTop: isPhone ? SPACE.md : SPACE.xl,
                paddingBottom: SPACE.md,
                gap: 12,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[TYPE.headline, { color: theme.text }]}>{title}</Text>
                {subtitle ? (
                  <Text style={[TYPE.caption, { color: theme.muted, marginTop: 2 }]}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <Touchable
                onPress={onClose}
                accessibilityLabel="Close"
                hitSlop={10}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.cardAlt,
                }}
              >
                <Feather name="x" size={16} color={theme.subtext} />
              </Touchable>
            </View>
          ) : null}
          <ScrollView
            bounces={false}
            contentContainerStyle={{ paddingHorizontal: SPACE.md, paddingBottom: SPACE.sm }}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

/* --------------------------------------------------------------------------
   SheetAction — 48dp+ touch-ergonomic row inside BottomSheet
   -------------------------------------------------------------------------- */

interface SheetActionProps {
  icon: FeatherName;
  label: string;
  description?: string;
  onPress: () => void;
  tint?: string;
  tintBg?: string;
  destructive?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}

export const SheetAction: React.FC<SheetActionProps> = ({
  icon,
  label,
  description,
  onPress,
  tint,
  tintBg,
  destructive,
  leading,
  trailing,
}) => {
  const theme = useTheme();
  const fg = destructive ? theme.danger : tint || theme.text;
  const bg = destructive ? theme.dangerSoft : tintBg || theme.cardAlt;
  return (
    <Touchable
      onPress={onPress}
      scaleOnPress={false}
      accessibilityRole="button"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingHorizontal: SPACE.md,
        paddingVertical: 10,
        borderRadius: RADIUS.md,
        minHeight: 58,
      }}
      pressedStyle={{ backgroundColor: theme.cardAlt, opacity: 1 }}
      hoverStyle={{ backgroundColor: theme.cardAlt }}
    >
      {leading || (
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: RADIUS.sm,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: bg,
          }}
        >
          <Feather name={icon} size={18} color={fg} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          style={[
            TYPE.subhead,
            { color: destructive ? theme.danger : theme.text },
          ]}
        >
          {label}
        </Text>
        {description ? (
          <Text
            numberOfLines={2}
            style={[TYPE.caption, { color: theme.muted, marginTop: 2 }]}
          >
            {description}
          </Text>
        ) : null}
      </View>
      {trailing}
    </Touchable>
  );
};
