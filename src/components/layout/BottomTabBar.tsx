import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppThemeColors } from '../../theme/theme';

export type NavTabId = 'home' | 'files' | 'viewer' | 'tools' | 'sources';

interface BottomTabBarProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  theme: AppThemeColors;
  activeFileBadge?: string;
}

const TAB_ITEMS: {
  id: NavTabId;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  center?: boolean;
}[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'files', label: 'Files', icon: 'folder' },
  { id: 'viewer', label: 'Viewer', icon: 'book-open', center: true },
  { id: 'tools', label: 'Tools', icon: 'sliders' },
  { id: 'sources', label: 'Sources', icon: 'cloud' },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  onSelectTab,
  theme,
  activeFileBadge,
}) => {
  return (
    <View
      style={[
        styles.barContainer,
        {
          backgroundColor: theme.tabBar,
          borderTopColor: theme.border,
        },
      ]}
    >
      {TAB_ITEMS.map((tab) => {
        const isActive = activeTab === tab.id;

        if (tab.center) {
          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.85}
              onPress={() => onSelectTab(tab.id)}
              style={styles.tabButton}
            >
              <View
                style={[
                  styles.centerActionOrb,
                  {
                    backgroundColor: isActive ? '#2563EB' : '#1D4ED8',
                  },
                ]}
              >
                <Feather name={tab.icon} size={18} color="#FFFFFF" />
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isActive ? '#3B82F6' : theme.subtext,
                    fontWeight: '700',
                  },
                ]}
              >
                {activeFileBadge || tab.label}
              </Text>
            </TouchableOpacity>
          );
        }

        return (
          <TouchableOpacity
            key={tab.id}
            activeOpacity={0.75}
            onPress={() => onSelectTab(tab.id)}
            style={styles.tabButton}
          >
            {isActive && <View style={styles.activeTopIndicator} />}
            <Feather
              name={tab.icon}
              size={19}
              color={isActive ? '#3B82F6' : theme.subtext}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color: isActive ? '#3B82F6' : theme.subtext,
                  fontWeight: isActive ? '700' : '500',
                },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  barContainer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 22 : 12,
    paddingHorizontal: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeTopIndicator: {
    position: 'absolute',
    top: -8,
    width: 26,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#3B82F6',
  },
  centerActionOrb: {
    width: 42,
    height: 42,
    borderRadius: 14,
    marginTop: -16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 4,
  },
});
