import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { elevation, fontWeightStyle, RADIUS } from '../../theme/theme';
import { NATIVE_DRIVER, SPRING, useReduceMotion, useSpringToggle } from '../ui/motion';
import { FeatherName, Touchable } from '../ui/primitives';
import { NavSvgIcon, StudioNavIconName } from '../icons/StudioIcons';

export type NavTabId = 'home' | 'files' | 'tools' | 'settings';

export const NAV_ITEMS: {
  id: NavTabId;
  label: string;
  icon: FeatherName;
  svg: StudioNavIconName;
}[] = [
  { id: 'home', label: 'Home', icon: 'home', svg: 'home' },
  { id: 'files', label: 'Files', icon: 'folder', svg: 'files' },
  { id: 'tools', label: 'Studio', icon: 'grid', svg: 'tools' },
  { id: 'settings', label: 'Settings', icon: 'sliders', svg: 'settings' },
];

export const TAB_BAR_HEIGHT = 60;

interface BottomTabBarProps {
  activeTab: NavTabId;
  createOpen?: boolean;
  onSelectTab: (tab: NavTabId) => void;
  onCreate: () => void;
}

/**
 * Floating Architectural Pill Navigation Dock + Detached Material 3 / Apple Primary FAB.
 * - Continuous spring-gliding active pill indicator across destinations
 * - Custom duotone SVG icons
 * - Detached 56x56dp primary "+" FAB whose icon smoothly rotates 45° when open
 */
export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  createOpen = false,
  onSelectTab,
  onCreate,
}) => {
  const theme = useTheme();
  const { isCompact } = useLayout();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const [pillWidth, setPillWidth] = useState(0);
  const activeIdx = Math.max(0, NAV_ITEMS.findIndex((t) => t.id === activeTab));
  const slide = useRef(new Animated.Value(activeIdx)).current;
  const fabRot = useSpringToggle(createOpen);

  useEffect(() => {
    if (reduceMotion) {
      slide.setValue(activeIdx);
      return;
    }
    Animated.spring(slide, {
      toValue: activeIdx,
      useNativeDriver: NATIVE_DRIVER,
      ...SPRING.gentle,
    }).start();
  }, [activeIdx, slide, reduceMotion]);

  const PAD = 5;
  const tabW = pillWidth > 0 ? (pillWidth - PAD * 2) / NAV_ITEMS.length : 0;

  const onPillLayout = (e: LayoutChangeEvent) => {
    const next = Math.floor(e.nativeEvent.layout.width);
    if (next !== pillWidth) setPillWidth(next);
  };

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: isCompact ? 12 : 18,
        paddingBottom: Math.max(insets.bottom, 12),
        alignItems: 'center',
      }}
    >
      <View
        pointerEvents="box-none"
        style={{
          width: '100%',
          maxWidth: 460,
          flexDirection: 'row',
          alignItems: 'center',
          gap: isCompact ? 8 : 12,
        }}
      >
        {/* Navigation Destinations Capsule */}
        <View
          onLayout={onPillLayout}
          style={[
            {
              flex: 1,
              height: TAB_BAR_HEIGHT,
              borderRadius: RADIUS.pill,
              flexDirection: 'row',
              alignItems: 'center',
              padding: PAD,
              backgroundColor: theme.tabBar,
              borderWidth: 1,
              borderColor: theme.borderStrong,
            },
            elevation(theme, 2),
          ]}
        >
          {/* Gliding active background capsule */}
          {tabW > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: PAD,
                bottom: PAD,
                left: PAD,
                width: tabW,
                borderRadius: RADIUS.pill,
                backgroundColor: theme.accentSoft,
                transform: [
                  {
                    translateX: slide.interpolate({
                      inputRange: [0, NAV_ITEMS.length - 1],
                      outputRange: [0, (NAV_ITEMS.length - 1) * tabW],
                    }),
                  },
                ],
              }}
            />
          ) : null}

          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <Touchable
                key={item.id}
                onPress={() => onSelectTab(item.id)}
                scaleOnPress={false}
                pressedStyle={{ opacity: 0.72 }}
                hoverStyle={{ opacity: 1 }}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: active }}
                style={{
                  flex: 1,
                  height: TAB_BAR_HEIGHT - PAD * 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                }}
              >
                <NavSvgIcon
                  name={item.svg}
                  size={isCompact ? 19 : 20}
                  active={active}
                  color={active ? theme.accentText : theme.muted}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    fontWeightStyle(active ? '600' : '500'),
                    {
                      fontSize: isCompact ? 10 : 10.5,
                      color: active ? theme.text : theme.muted,
                      letterSpacing: 0.1,
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Touchable>
            );
          })}
        </View>

        {/* Detached 56x56dp Ergonomic Primary Action FAB */}
        <Touchable
          onPress={onCreate}
          pressScale={0.94}
          accessibilityRole="button"
          accessibilityLabel="Create, scan, or open file"
          style={[
            {
              width: 56,
              height: 56,
              borderRadius: 28,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.primaryBg,
              flexShrink: 0,
            },
            elevation(theme, 2),
          ]}
        >
          <Animated.View
            style={{
              transform: [
                {
                  rotate: fabRot.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '45deg'],
                  }),
                },
              ],
            }}
          >
            <Feather name="plus" size={23} color={theme.primaryText} />
          </Animated.View>
        </Touchable>
      </View>
    </View>
  );
};
