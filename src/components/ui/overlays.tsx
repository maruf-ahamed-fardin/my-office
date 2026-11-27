import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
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
import { elevation, RADIUS, SPACE, TYPE } from '../../theme/theme';
import { FeatherName, Touchable } from './primitives';

/* --------------------------------------------------------------------------
   Toast — slides up from the bottom, above the tab bar
   -------------------------------------------------------------------------- */

export interface ToastState {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'error';
  /** Optional inline action, e.g. Undo */
  action?: { label: string; onPress: () => void };
}

export const Toast: React.FC<{ toast: ToastState | null; bottomOffset: number }> = ({
  toast,
  bottomOffset,
}) => {
  const theme = useTheme();
  const { isPhone } = useLayout();
  const anim = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState<ToastState | null>(null);

  useEffect(() => {
    if (toast) {
      setVisible(toast);
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        damping: 18,
        stiffness: 220,
        mass: 0.8,
        useNativeDriver: true,
      }).start();
    } else if (visible) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => setVisible(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.id]);

  if (!visible) return null;
  const tone = visible.tone || 'success';
  const iconName: FeatherName =
    tone === 'error' ? 'alert-circle' : tone === 'info' ? 'info' : 'check-circle';
  const iconColor = tone === 'error' ? theme.danger : tone === 'info' ? theme.accent : theme.success;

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
        // Only an actionable toast takes touches; plain toasts never block the UI
        pointerEvents={visible.action ? 'auto' : 'none'}
        accessibilityLiveRegion="polite"
        style={[
          {
            maxWidth: 440,
            minHeight: 48,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingLeft: 14,
            paddingRight: visible.action ? 6 : 18,
            paddingVertical: visible.action ? 6 : 12,
            borderRadius: RADIUS.lg,
            backgroundColor: theme.isDark ? '#1B202C' : '#0F172A',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.08)',
            opacity: anim,
            transform: [
              { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
              { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
            ],
          },
          elevation(theme, 3),
        ]}
      >
        <Feather name={iconName} size={18} color={iconColor} />
        <Text
          numberOfLines={2}
          style={{ color: '#F1F4F9', fontSize: 13.5, fontWeight: '600', flexShrink: 1 }}
        >
          {visible.message}
        </Text>
        {visible.action ? (
          <Touchable
            onPress={visible.action.onPress}
            accessibilityRole="button"
            accessibilityLabel={visible.action.label}
            hitSlop={6}
            style={{
              height: 34,
              paddingHorizontal: 12,
              marginLeft: 4,
              borderRadius: RADIUS.sm,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(91, 141, 239, 0.22)',
            }}
          >
            <Text style={{ color: '#93B9FF', fontSize: 13.5, fontWeight: '700', letterSpacing: 0.1 }}>
              {visible.action.label}
            </Text>
          </Touchable>
        ) : null}
      </Animated.View>
    </View>
  );
};

/* --------------------------------------------------------------------------
   BottomSheet — modal sheet on phones, centered dialog on larger screens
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
  const anim = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.spring(anim, {
        toValue: 1,
        damping: 22,
        stiffness: 240,
        mass: 0.9,
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!mounted) return null;

  const sheetTransform = isPhone
    ? [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }]
    : [
        { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
        { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
      ];

  return (
    <Modal transparent visible={mounted} onRequestClose={onClose} animationType="none" statusBarTranslucent>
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
              maxWidth: isPhone ? undefined : 520,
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
            <View style={{ alignItems: 'center', paddingTop: 10 }}>
              <View
                style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: theme.borderStrong }}
              />
            </View>
          ) : null}
          {title ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                paddingHorizontal: SPACE.xl,
                paddingTop: isPhone ? SPACE.md : SPACE.xl,
                paddingBottom: SPACE.md,
                gap: 12,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[TYPE.headline, { color: theme.text }]}>{title}</Text>
                {subtitle ? (
                  <Text style={[TYPE.caption, { color: theme.muted, marginTop: 3 }]}>{subtitle}</Text>
                ) : null}
              </View>
              <Touchable
                onPress={onClose}
                accessibilityLabel="Close"
                hitSlop={8}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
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
   SheetAction — one row inside a BottomSheet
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
        borderRadius: RADIUS.lg,
        minHeight: 60,
      }}
      pressedStyle={{ backgroundColor: theme.cardAlt, opacity: 1 }}
      hoverStyle={{ backgroundColor: theme.cardAlt }}
    >
      {leading || (
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: RADIUS.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: bg,
          }}
        >
          <Feather name={icon} size={19} color={fg} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[TYPE.subhead, { color: destructive ? theme.danger : theme.text }]}>{label}</Text>
        {description ? (
          <Text numberOfLines={2} style={[TYPE.caption, { color: theme.muted, marginTop: 2 }]}>
            {description}
          </Text>
        ) : null}
      </View>
      {trailing}
    </Touchable>
  );
};
