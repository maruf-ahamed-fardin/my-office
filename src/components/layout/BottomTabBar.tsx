import React from 'react';
import { Animated, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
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

/** Visual height of the bar (excluding safe-area inset) — used to pad content */
export const TAB_BAR_HEIGHT = 68;

interface BottomTabBarProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onCreate: () => void;
}

const TabButton: React.FC<{
  item: (typeof NAV_ITEMS)[number];
  active: boolean;
  onPress: () => void;
}> = ({ item, active, onPress }) => {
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
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: TAB_BAR_HEIGHT - 12 }}
    >
      <View style={{ width: 56, height: 32, alignItems: 'center', justifyContent: 'center' }}>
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
            transform: [{ scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }],
          }}
        />
        <Feather name={item.icon} size={20} color={active ? theme.accentText : theme.muted} />
      </View>
      <Text
        numberOfLines={1}
        style={{
          marginTop: 3,
          fontSize: 11.5,
          fontWeight: active ? '700' : '600',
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
        paddingHorizontal: 12,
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
            borderColor: theme.border,
          },
          elevation(theme, 3),
        ]}
      >
        {left.map((item) => (
          <TabButton
            key={item.id}
            item={item}
            active={activeTab === item.id}
            onPress={() => onSelectTab(item.id)}
          />
        ))}

        <View style={{ width: 72, alignItems: 'center' }}>
          <Touchable
            onPress={onCreate}
            accessibilityRole="button"
            accessibilityLabel="Create or open"
            style={[
              {
                width: 54,
                height: 54,
                borderRadius: 20,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
              },
              { boxShadow: `0px 8px 20px ${theme.glow}` },
            ]}
          >
            <LinearGradient
              colors={theme.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            />
            <Feather name="plus" size={26} color={theme.onGradient} />
          </Touchable>
        </View>

        {right.map((item) => (
          <TabButton
            key={item.id}
            item={item}
            active={activeTab === item.id}
            onPress={() => onSelectTab(item.id)}
          />
        ))}
      </View>
    </View>
  );
};
