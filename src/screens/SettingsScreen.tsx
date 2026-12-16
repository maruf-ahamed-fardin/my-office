import React from 'react';
import { Platform, Switch, Text, View } from 'react-native';
import { UniversalFileItem } from '../core/file-types';
import { ThemePreference } from '../core/persistence';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import {
  fontWeightStyle,
  NATIVE_FORMAT_PALETTE,
  RADIUS,
  SPACE,
  TABULAR_NUMS,
  TYPE,
} from '../theme/theme';
import { FolioBrandMark } from '../components/icons/StudioIcons';
import {
  Card,
  ListRow,
  Overline,
  PageHeader,
  Segmented,
} from '../components/ui/primitives';

interface SettingsScreenProps {
  files: UniversalFileItem[];
  themePreference: ThemePreference;
  onChangeTheme: (p: ThemePreference) => void;
  showIntro: boolean;
  onToggleIntro: (v: boolean) => void;
  haptics: boolean;
  onToggleHaptics: (v: boolean) => void;
  onReplayIntro: () => void;
  onResetWorkspace: () => void;
}

const CAPABILITIES = [
  {
    icon: 'wifi-off' as const,
    title: '100% Offline engines',
    desc: 'PDF, Word, Slides & Sheets render locally without internet',
  },
  {
    icon: 'maximize' as const,
    title: 'CamScanner Pro Studio',
    desc: '4-corner deskew, Magic Color, 2-sided ID Card, ink sign & OCR',
  },
  {
    icon: 'hard-drive' as const,
    title: 'Private device storage',
    desc: 'Every edit, signature and scan stays strictly on your phone',
  },
  {
    icon: 'repeat' as const,
    title: 'Universal format compiler',
    desc: 'Convert seamlessly between PDF, Word, Slides and Excel',
  },
];

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <View style={{ gap: SPACE.sm }}>
    <Overline style={{ paddingHorizontal: 4 }}>{title}</Overline>
    <Card padding={0} style={{ overflow: 'hidden' }}>
      {children}
    </Card>
  </View>
);

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  files,
  themePreference,
  onChangeTheme,
  showIntro,
  onToggleIntro,
  haptics,
  onToggleHaptics,
  onReplayIntro,
  onResetWorkspace,
}) => {
  const theme = useTheme();
  const { isPhone } = useLayout();
  const totalBytes = files.reduce((s, f) => s + (f.sizeBytes || 0), 0);
  const totalLabel =
    totalBytes > 1048576
      ? `${(totalBytes / 1048576).toFixed(1)} MB`
      : `${(totalBytes / 1024).toFixed(0)} KB`;

  const byCategory = Object.entries(
    files.reduce<Record<string, number>>((acc, f) => {
      acc[f.category] = (acc[f.category] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const columns = !isPhone;

  return (
    <View style={{ gap: SPACE.xxl }}>
      <PageHeader
        title="Settings"
        subtitle="Appearance, offline storage & preferences"
      />

      <View
        style={{
          flexDirection: columns ? 'row' : 'column',
          gap: SPACE.xxl,
          alignItems: 'flex-start',
        }}
      >
        <View
          style={{
            flex: columns ? 1 : undefined,
            alignSelf: 'stretch',
            gap: SPACE.xxl,
          }}
        >
          <Group title="Appearance">
            <View style={{ padding: SPACE.lg, gap: SPACE.md }}>
              <Text style={[TYPE.subhead, { color: theme.text }]}>Color theme</Text>
              <Segmented<ThemePreference>
                value={themePreference}
                onChange={onChangeTheme}
                options={[
                  { value: 'system', label: 'Auto', icon: 'smartphone' },
                  { value: 'light', label: 'Paper', icon: 'sun' },
                  { value: 'dark', label: 'Obsidian', icon: 'moon' },
                ]}
              />
            </View>
            <ListRow
              icon="play-circle"
              title="Launch curtain"
              subtitle="Show minimalist brand mark when opening Folio"
              right={
                <Switch
                  value={showIntro}
                  onValueChange={onToggleIntro}
                  trackColor={{ true: theme.accent, false: theme.borderStrong }}
                  thumbColor="#FFFFFF"
                />
              }
              last={Platform.OS === 'web'}
            />
            {Platform.OS !== 'web' ? (
              <ListRow
                icon="smartphone"
                title="Tactile haptics"
                subtitle="Subtle physical feedback on actions and confirmations"
                right={
                  <Switch
                    value={haptics}
                    onValueChange={onToggleHaptics}
                    trackColor={{ true: theme.accent, false: theme.borderStrong }}
                    thumbColor="#FFFFFF"
                  />
                }
                last
              />
            ) : null}
          </Group>

          <Group title="On-Device Storage">
            <View style={{ padding: SPACE.lg, gap: SPACE.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Text style={[TYPE.title, TABULAR_NUMS, { color: theme.text }]}>
                  {files.length}
                </Text>
                <Text style={[TYPE.callout, TABULAR_NUMS, { color: theme.muted }]}>
                  documents · {totalLabel} stored locally
                </Text>
              </View>
              <View
                style={{
                  height: 8,
                  borderRadius: RADIUS.pill,
                  overflow: 'hidden',
                  flexDirection: 'row',
                  backgroundColor: theme.cardAlt,
                  gap: 2,
                }}
              >
                {byCategory.map(([cat, n]) => (
                  <View
                    key={cat}
                    style={{
                      flex: n,
                      backgroundColor:
                        NATIVE_FORMAT_PALETTE[
                          cat as keyof typeof NATIVE_FORMAT_PALETTE
                        ].solidHex,
                    }}
                  />
                ))}
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  columnGap: 14,
                  rowGap: 6,
                }}
              >
                {byCategory.map(([cat, n]) => {
                  const p =
                    NATIVE_FORMAT_PALETTE[
                      cat as keyof typeof NATIVE_FORMAT_PALETTE
                    ];
                  return (
                    <View
                      key={cat}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                    >
                      <View
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 3.5,
                          backgroundColor: p.solidHex,
                        }}
                      />
                      <Text
                        style={[
                          TYPE.caption,
                          TABULAR_NUMS,
                          { color: theme.subtext },
                        ]}
                      >
                        {p.label} {n}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
            <ListRow
              icon="rotate-ccw"
              title="Restore sample workspace"
              subtitle="Reset library back to original starter documents"
              onPress={onResetWorkspace}
              destructive
              last
            />
          </Group>
        </View>

        <View
          style={{
            flex: columns ? 1 : undefined,
            alignSelf: 'stretch',
            gap: SPACE.xxl,
          }}
        >
          <Group title="Capabilities">
            {CAPABILITIES.map((c, i) => (
              <ListRow
                key={c.title}
                icon={c.icon}
                title={c.title}
                subtitle={c.desc}
                last={i === CAPABILITIES.length - 1}
                right={
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: RADIUS.pill,
                      backgroundColor: theme.isDark
                        ? 'rgba(34, 197, 126, 0.14)'
                        : 'rgba(20, 128, 74, 0.09)',
                    }}
                  >
                    <View
                      style={{
                        width: 5.5,
                        height: 5.5,
                        borderRadius: 3,
                        backgroundColor: theme.success,
                      }}
                    />
                    <Text
                      style={[
                        fontWeightStyle('600'),
                        { fontSize: 11, color: theme.success },
                      ]}
                    >
                      Active
                    </Text>
                  </View>
                }
              />
            ))}
          </Group>

          <Group title="About">
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                padding: SPACE.lg,
              }}
            >
              <FolioBrandMark size={46} accent={theme.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[TYPE.headline, { color: theme.text }]}>Folio</Text>
                <Text style={[TYPE.caption, { color: theme.muted, marginTop: 1 }]}>
                  Version 4.0 · Universal Document Atelier
                </Text>
              </View>
            </View>
            <ListRow
              icon="film"
              title="Replay launch curtain"
              onPress={onReplayIntro}
              last
            />
          </Group>
        </View>
      </View>
    </View>
  );
};
