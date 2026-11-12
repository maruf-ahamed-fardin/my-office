import React from 'react';
import { Image, Platform, Switch, Text, View } from 'react-native';
import { UniversalFileItem } from '../core/file-types';
import { ThemePreference } from '../core/persistence';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import { NATIVE_FORMAT_PALETTE, RADIUS, SPACE, TYPE } from '../theme/theme';
import { Card, ListRow, Overline, PageHeader, Segmented } from '../components/ui/primitives';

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
  { icon: 'hard-drive' as const, title: 'Offline storage', desc: 'Your workspace is saved on this device automatically' },
  { icon: 'file-text' as const, title: 'Office documents', desc: 'Open and edit Word, Excel and PowerPoint files' },
  { icon: 'file' as const, title: 'PDF tools', desc: 'Scan, sign, watermark, merge and split pages' },
  { icon: 'refresh-cw' as const, title: 'Format converter', desc: 'Convert between PDF, Word, Slides and Sheets' },
  { icon: 'printer' as const, title: 'Print & share', desc: 'Export through the system share sheet' },
  { icon: 'archive' as const, title: 'Archive inspector', desc: 'Browse ZIP contents and preview code' },
];

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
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
    totalBytes > 1048576 ? `${(totalBytes / 1048576).toFixed(1)} MB` : `${(totalBytes / 1024).toFixed(0)} KB`;

  const byCategory = Object.entries(
    files.reduce<Record<string, number>>((acc, f) => {
      acc[f.category] = (acc[f.category] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const columns = !isPhone;

  return (
    <View style={{ gap: SPACE.xxl }}>
      <PageHeader title="Settings" subtitle="Personalize Folio and manage your workspace" />

      <View style={{ flexDirection: columns ? 'row' : 'column', gap: SPACE.xxl, alignItems: 'flex-start' }}>
        <View style={{ flex: columns ? 1 : undefined, alignSelf: 'stretch', gap: SPACE.xxl }}>
          <Group title="Appearance">
            <View style={{ padding: SPACE.lg, gap: SPACE.md }}>
              <Text style={[TYPE.subhead, { color: theme.text }]}>Theme</Text>
              <Segmented<ThemePreference>
                value={themePreference}
                onChange={onChangeTheme}
                options={[
                  { value: 'system', label: 'System', icon: 'smartphone' },
                  { value: 'light', label: 'Light', icon: 'sun' },
                  { value: 'dark', label: 'Dark', icon: 'moon' },
                ]}
              />
            </View>
            <ListRow
              icon="play-circle"
              title="Show intro on launch"
              subtitle="Play the short welcome animation when Folio opens"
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
                title="Haptic feedback"
                subtitle="Gentle vibrations for taps, selections and confirmations"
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

          <Group title="Workspace">
            <View style={{ padding: SPACE.lg, gap: SPACE.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Text style={[TYPE.title, { color: theme.text }]}>{files.length}</Text>
                <Text style={[TYPE.callout, { color: theme.muted }]}>files · {totalLabel}</Text>
              </View>
              {/* Composition bar */}
              <View
                style={{
                  height: 10,
                  borderRadius: RADIUS.pill,
                  overflow: 'hidden',
                  flexDirection: 'row',
                  backgroundColor: theme.sunken,
                  gap: 2,
                }}
              >
                {byCategory.map(([cat, n]) => (
                  <View
                    key={cat}
                    style={{
                      flex: n,
                      backgroundColor: NATIVE_FORMAT_PALETTE[cat as keyof typeof NATIVE_FORMAT_PALETTE].solidHex,
                    }}
                  />
                ))}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 }}>
                {byCategory.map(([cat, n]) => {
                  const p = NATIVE_FORMAT_PALETTE[cat as keyof typeof NATIVE_FORMAT_PALETTE];
                  return (
                    <View key={cat} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.solidHex }} />
                      <Text style={[TYPE.caption, { color: theme.subtext }]}>
                        {p.label} {n}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
            <ListRow
              icon="rotate-ccw"
              title="Restore sample files"
              subtitle="Replace your workspace with the original demo files"
              onPress={onResetWorkspace}
              destructive
              last
            />
          </Group>
        </View>

        <View style={{ flex: columns ? 1 : undefined, alignSelf: 'stretch', gap: SPACE.xxl }}>
          <Group title="What Folio can do">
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
                      backgroundColor: theme.isDark ? 'rgba(34,197,94,0.14)' : 'rgba(22,163,74,0.10)',
                    }}
                  >
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: theme.success }} />
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.success }}>Ready</Text>
                  </View>
                }
              />
            ))}
          </Group>

          <Group title="About">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: SPACE.lg }}>
              <Image
                source={require('../../assets/icon.png')}
                style={{ width: 52, height: 52, borderRadius: 16 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={[TYPE.headline, { color: theme.text }]}>Folio</Text>
                <Text style={[TYPE.caption, { color: theme.muted }]}>Version 3.0 · Universal office suite</Text>
              </View>
            </View>
            <ListRow icon="film" title="Replay intro" onPress={onReplayIntro} last />
          </Group>
        </View>
      </View>
    </View>
  );
};
