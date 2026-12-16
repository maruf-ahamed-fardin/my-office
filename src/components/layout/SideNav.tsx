import React from 'react';
import { Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UniversalFileItem } from '../../core/file-types';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { fontWeightStyle, RADIUS, SPACE, TYPE } from '../../theme/theme';
import { FormatEmblem } from '../icons/FormatEmblem';
import { FolioBrandMark, NavSvgIcon } from '../icons/StudioIcons';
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
        paddingTop: insets.top + SPACE.xl,
        paddingBottom: insets.bottom + SPACE.lg,
        paddingHorizontal: isRail ? 10 : SPACE.lg,
      }}
    >
      {/* Architectural Brand Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: isRail ? 'center' : 'flex-start',
          gap: 11,
          marginBottom: SPACE.xl,
          paddingHorizontal: isRail ? 0 : 4,
        }}
      >
        <FolioBrandMark size={34} accent={theme.accent} />
        {!isRail ? (
          <View>
            <Text
              style={[
                fontWeightStyle('700'),
                { color: theme.text, fontSize: 17, letterSpacing: -0.4 },
              ]}
            >
              Folio
            </Text>
            <Text
              style={[
                fontWeightStyle('500'),
                { color: theme.muted, fontSize: 11.5 },
              ]}
            >
              Document Atelier
            </Text>
          </View>
        ) : null}
      </View>

      {/* Primary Action Button */}
      <Touchable
        onPress={onCreate}
        accessibilityRole="button"
        accessibilityLabel="Create, scan, or open file"
        style={{
          height: 46,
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
          <Text
            style={[
              fontWeightStyle('600'),
              { color: theme.primaryText, fontSize: 14 },
            ]}
          >
            New or Scan
          </Text>
        ) : null}
      </Touchable>

      {/* Destinations */}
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
                height: isRail ? 56 : 44,
                borderRadius: RADIUS.md,
                flexDirection: isRail ? 'column' : 'row',
                alignItems: 'center',
                justifyContent: isRail ? 'center' : 'flex-start',
                gap: isRail ? 4 : 12,
                paddingHorizontal: isRail ? 0 : 12,
                backgroundColor: active ? theme.accentSoft : 'transparent',
              }}
            >
              <NavSvgIcon
                name={item.svg}
                size={isRail ? 20 : 19}
                active={active}
                color={active ? theme.accentText : theme.subtext}
              />
              <Text
                style={[
                  fontWeightStyle(active ? '600' : '500'),
                  {
                    fontSize: isRail ? 11 : 14,
                    color: active ? theme.text : theme.subtext,
                  },
                ]}
              >
                {item.label}
              </Text>
            </Touchable>
          );
        })}
      </View>

      {/* Recent Files (Expanded Sidebar Only) */}
      {!isRail && recentFiles.length > 0 ? (
        <View style={{ marginTop: SPACE.xxl, flex: 1, minHeight: 0 }}>
          <Text
            style={[
              TYPE.overline,
              { color: theme.muted, paddingHorizontal: 10, marginBottom: 8 },
            ]}
          >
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
                    paddingVertical: 7,
                    borderRadius: RADIUS.sm,
                    backgroundColor: active ? theme.cardAlt : 'transparent',
                  }}
                >
                  <FormatEmblem category={f.category} size="sm" />
                  <Text
                    numberOfLines={1}
                    style={[
                      fontWeightStyle(active ? '600' : '500'),
                      {
                        flex: 1,
                        fontSize: 13,
                        color: active ? theme.text : theme.subtext,
                      },
                    ]}
                  >
                    {f.name.replace(/\.[^.]+$/, '')}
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
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: theme.success,
            }}
          />
          <Text
            style={[
              fontWeightStyle('500'),
              { fontSize: 12, color: theme.muted },
            ]}
          >
            100% Offline Studio
          </Text>
        </View>
      ) : null}
    </View>
  );
};
