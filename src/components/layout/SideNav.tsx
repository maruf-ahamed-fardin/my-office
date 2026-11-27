import React from 'react';
import { Image, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UniversalFileItem } from '../../core/file-types';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { RADIUS, SPACE, TYPE } from '../../theme/theme';
import { FormatEmblem } from '../icons/FormatEmblem';
import { Touchable } from '../ui/primitives';
import { NAV_ITEMS, NavTabId } from './BottomTabBar';

interface SideNavProps {
  activeTab: NavTabId;
  editorOpen: boolean;
  onSelectTab: (tab: NavTabId) => void;
  onCreate: () => void;
  recentFiles: UniversalFileItem[];
  onOpenFile: (f: UniversalFileItem) => void;
  activeFileId?: string;
}

export const SideNav: React.FC<SideNavProps> = ({
  activeTab,
  editorOpen,
  onSelectTab,
  onCreate,
  recentFiles,
  onOpenFile,
  activeFileId,
}) => {
  const theme = useTheme();
  const { navMode, navWidth } = useLayout();
  const insets = useSafeAreaInsets();
  const isRail = navMode === 'rail';

  return (
    <View
      style={{
        width: navWidth,
        backgroundColor: theme.card,
        borderRightWidth: 1,
        borderRightColor: theme.border,
        paddingTop: insets.top + SPACE.lg,
        paddingBottom: insets.bottom + SPACE.lg,
        paddingHorizontal: isRail ? 10 : SPACE.lg,
      }}
    >
      {/* Brand */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: isRail ? 'center' : 'flex-start',
          gap: 10,
          marginBottom: SPACE.xl,
          paddingHorizontal: isRail ? 0 : 4,
        }}
      >
        <Image
          source={require('../../../assets/icon.png')}
          style={{ width: 34, height: 34, borderRadius: 10 }}
        />
        {!isRail ? (
          <View>
            <Text style={{ color: theme.text, fontSize: 17, fontWeight: '700', letterSpacing: -0.4 }}>
              Folio
            </Text>
            <Text style={{ color: theme.muted, fontSize: 11.5, fontWeight: '500' }}>Office Studio</Text>
          </View>
        ) : null}
      </View>

      {/* Primary create action */}
      <Touchable
        onPress={onCreate}
        accessibilityRole="button"
        accessibilityLabel="Create or open"
        style={{
          height: 42,
          borderRadius: RADIUS.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          marginBottom: SPACE.xl,
          backgroundColor: theme.primaryBg,
        }}
      >
        <Feather name="plus" size={18} color={theme.primaryText} />
        {!isRail ? (
          <Text style={{ color: theme.primaryText, fontSize: 14, fontWeight: '600' }}>New file</Text>
        ) : null}
      </Touchable>

      {/* Nav items */}
      <View style={{ gap: 4 }}>
        {NAV_ITEMS.map((item) => {
          const active = !editorOpen && activeTab === item.id;
          return (
            <Touchable
              key={item.id}
              onPress={() => onSelectTab(item.id)}
              scaleOnPress={false}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.label}
              hoverStyle={{ backgroundColor: theme.cardAlt }}
              style={{
                height: isRail ? 56 : 42,
                borderRadius: RADIUS.md,
                flexDirection: isRail ? 'column' : 'row',
                alignItems: 'center',
                justifyContent: isRail ? 'center' : 'flex-start',
                gap: isRail ? 4 : 11,
                paddingHorizontal: isRail ? 0 : 12,
                backgroundColor: active ? theme.accentSoft : 'transparent',
              }}
            >
              <Feather name={item.icon} size={isRail ? 19 : 17} color={active ? theme.accentText : theme.subtext} />
              <Text
                style={{
                  fontSize: isRail ? 11 : 14,
                  fontWeight: active ? '700' : '500',
                  color: active ? theme.text : theme.subtext,
                }}
              >
                {item.label}
              </Text>
            </Touchable>
          );
        })}
      </View>

      {/* Recent files (sidebar only) */}
      {!isRail && recentFiles.length > 0 ? (
        <View style={{ marginTop: SPACE.xxl, flex: 1, minHeight: 0 }}>
          <Text style={[TYPE.overline, { color: theme.muted, paddingHorizontal: 10, marginBottom: 8 }]}>
            Recent
          </Text>
          <View style={{ gap: 2 }}>
            {recentFiles.slice(0, 6).map((f) => {
              const active = editorOpen && f.id === activeFileId;
              return (
                <Touchable
                  key={f.id}
                  onPress={() => onOpenFile(f)}
                  scaleOnPress={false}
                  hoverStyle={{ backgroundColor: theme.cardAlt }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingHorizontal: 8,
                    paddingVertical: 6,
                    borderRadius: RADIUS.sm,
                    backgroundColor: active ? theme.cardAlt : 'transparent',
                  }}
                >
                  <FormatEmblem category={f.category} size="sm" />
                  <Text
                    numberOfLines={1}
                    style={{ flex: 1, fontSize: 13, fontWeight: active ? '600' : '500', color: active ? theme.text : theme.subtext }}
                  >
                    {f.name}
                  </Text>
                </Touchable>
              );
            })}
          </View>
        </View>
      ) : null}

      {!isRail ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingTop: SPACE.md,
            borderTopWidth: 1,
            borderTopColor: theme.border,
            paddingHorizontal: 6,
          }}
        >
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: theme.success }} />
          <Text style={{ fontSize: 12, fontWeight: '500', color: theme.muted }}>Offline ready</Text>
        </View>
      ) : null}
    </View>
  );
};
