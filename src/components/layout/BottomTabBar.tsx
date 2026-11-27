import React from 'react';
import { Animated, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { elevation, RADIUS } from '../../theme/theme';
import { FeatherName, Touchable } from '../ui/primitives';
import { useSpringToggle } from '../ui/motion';

export type NavTabId = 'home' | 'files' | 'tools' | 'settings';

export const NAV_ITEMS: { id: NavTabId; label: string; icon: FeatherName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'files', label: 'Files', icon: 'folder' },
  { id: 'tools', label: 'Tools', icon: 'layers' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export const TAB_BAR_HEIGHT = 64;

interface BottomTabBarProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onCreate: () => void;
}

const TabButton: React.FC<{
  item: (typeof NAV_ITEMS)[number];
  active: boolean;
  compact: boolean;
  onPress: () => void;
}> = ({ item, active, compact, onPress }) => {
  const theme = useTheme();
  const on = useSpringToggle(active);
  return (
    <Touchable
      onPress={onPress}
      scaleOnPress={false}
      pressedStyle={{ opacity: 0.7 }}
      hoverStyle={{ opacity: 1 }}
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: TAB_BAR_HEIGHT - 8 }}
    >
      <View style={{ width: compact ? 46 : 52, height: 30, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: RADIUS.pill,
            backgroundColor: theme.accentSoft,
            opacity: on,
            transform: [{ scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
          }}
        />
        <Feather name={item.icon} size={19} color={active ? theme.accentText : theme.muted} />
      </View>
      <Text
        numberOfLines={1}
        style={{
          marginTop: 2,
          fontSize: compact ? 10.5 : 11,
          fontWeight: active ? '700' : '500',
          color: active ? theme.text : theme.muted,
        }}
      >
        {item.label}
      </Text>
    </Touchable>
  );
};

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onSelectTab, onCreate }) => {
  const theme = useTheme();
  const { isCompact } = useLayout();
  const insets = useSafeAreaInsets();

  const left = NAV_ITEMS.slice(0, 2);
  const right = NAV_ITEMS.slice(2);

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: isCompact ? 10 : 14,
        paddingBottom: Math.max(insets.bottom, 10),
      }}
    >
      <View
        style={[
          {
            height: TAB_BAR_HEIGHT,
            borderRadius: RADIUS.xxl,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 6,
            backgroundColor: theme.tabBar,
            borderWidth: 1,
            borderColor: theme.borderStrong,
          },
          elevation(theme, 2),
        ]}
      >
        {left.map((item) => (
          <TabButton
            key={item.id}
            item={item}
            compact={isCompact}
            active={activeTab === item.id}
            onPress={() => onSelectTab(item.id)}
          />
        ))}

        <View style={{ width: isCompact ? 56 : 64, alignItems: 'center' }}>
          <Touchable
            onPress={onCreate}
            accessibilityRole="button"
            accessibilityLabel="Create or open"
            style={[
              {
                width: isCompact ? 44 : 46,
                height: isCompact ? 44 : 46,
                borderRadius: 15,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: theme.primaryBg,
              },
              elevation(theme, 2),
            ]}
          >
            <Feather name="plus" size={22} color={theme.primaryText} />
          </Touchable>
        </View>

        {right.map((item) => (
          <TabButton
            key={item.id}
            item={item}
            compact={isCompact}
            active={activeTab === item.id}
            onPress={() => onSelectTab(item.id)}
          />
        ))}
      </View>
    </View>
  );
};
