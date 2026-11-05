import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppThemeColors, MONO_FONT } from '../../theme/theme';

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
}[] = [
  { id: 'home', label: 'Workspace', icon: 'grid' },
  { id: 'files', label: 'Files', icon: 'folder' },
  { id: 'viewer', label: 'Inspector', icon: 'file-text' },
  { id: 'tools', label: 'Convert', icon: 'repeat' },
  { id: 'sources', label: 'Specs', icon: 'terminal' },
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
        styles.barOuter,
        {
          backgroundColor: theme.tabBar,
          borderTopColor: theme.border,
        },
      ]}
    >
      <View style={styles.barInner}>
        {TAB_ITEMS.map((tab) => {
          const isActive = activeTab === tab.id;
          const isViewer = tab.id === 'viewer';

          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.75}
              onPress={() => onSelectTab(tab.id)}
              style={styles.tabButton}
            >
              <View
                style={[
                  styles.iconPill,
                  isActive && {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <Feather
                  name={tab.icon}
                  size={16}
                  color={isActive ? theme.text : theme.muted}
                />
                {isViewer && activeFileBadge ? (
                  <View
                    style={[
                      styles.extDotBadge,
                      {
                        backgroundColor: isActive ? theme.accent : theme.cardAlt,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.extDotText,
                        { color: isActive ? '#FFFFFF' : theme.subtext },
                      ]}
                    >
                      {activeFileBadge.slice(0, 4)}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    color: isActive ? theme.text : theme.muted,
                    fontWeight: isActive ? '600' : '500',
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  barOuter: {
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  barInner: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 640,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  iconPill: {
    height: 28,
    minWidth: 44,
    paddingHorizontal: 10,
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  extDotBadge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
  },
  extDotText: {
    fontFamily: MONO_FONT,
    fontSize: 8.5,
    fontWeight: '700',
  },
  tabLabel: {
    fontSize: 10.5,
    marginTop: 3,
    letterSpacing: -0.1,
  },
});
