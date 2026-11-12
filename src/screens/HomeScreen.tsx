import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem } from '../core/file-types';
import { DocumentTemplateSpec, PROFESSIONAL_TEMPLATES } from '../core/templates';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import { elevation, formatInk, NATIVE_FORMAT_PALETTE, RADIUS, SPACE, TYPE } from '../theme/theme';
import { FileRow } from '../components/files/FileItems';
import { FileThumbnail } from '../components/files/FileThumbnail';
import { FeatherName, IconButton, SectionHeader, Touchable } from '../components/ui/primitives';
import { Reveal } from '../components/ui/motion';

interface HomeScreenProps {
  files: UniversalFileItem[];
  isDark: boolean;
  onOpenFile: (f: UniversalFileItem) => void;
  onMore: (f: UniversalFileItem) => void;
  onToggleStar: (id: string) => void;
  onPickFile: () => void;
  onScan: () => void;
  onNew: () => void;
  onOpenTools: () => void;
  onTemplate: (tpl: DocumentTemplateSpec) => void;
  onSeeAllFiles: () => void;
  onSearch: () => void;
  onToggleTheme: () => void;
}

function todayLabel() {
  return new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

/* ---------- Quick action: centered icon + label ---------- */
const QuickAction: React.FC<{ icon: FeatherName; label: string; onPress: () => void; primary?: boolean }> = ({
  icon,
  label,
  onPress,
  primary,
}) => {
  const theme = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 4 }}
      hoverStyle={{ opacity: 0.85 }}
    >
      <View
        style={[
          {
            width: 58,
            height: 58,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: primary ? theme.primaryBg : theme.card,
            borderWidth: primary ? 0 : 1,
            borderColor: theme.border,
          },
          elevation(theme, primary ? 2 : 1),
        ]}
      >
        <Feather name={icon} size={22} color={primary ? theme.primaryText : theme.text} />
      </View>
      <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.subtext, textAlign: 'center' }}>{label}</Text>
    </Touchable>
  );
};

/* ---------- Recent document card with a real first-page thumbnail ---------- */
const DocCard: React.FC<{ file: UniversalFileItem; width: number; onPress: () => void; onMore: () => void }> = ({
  file,
  width,
  onPress,
  onMore,
}) => {
  const theme = useTheme();
  const thumbH = Math.round(width * 1.05);
  return (
    <Touchable
      onPress={onPress}
      onLongPress={onMore}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={`Open ${file.name}`}
      style={{ width }}
      hoverStyle={{ opacity: 0.9 }}
    >
      <View
        style={[
          {
            borderRadius: RADIUS.lg,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: theme.border,
            backgroundColor: theme.card,
          },
          elevation(theme, 1),
        ]}
      >
        <FileThumbnail file={file} width={width - 2} height={thumbH} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 2,
            backgroundColor: (NATIVE_FORMAT_PALETTE[file.category] || NATIVE_FORMAT_PALETTE.binary).solidHex,
          }}
        />
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, fontWeight: '700', color: theme.text, letterSpacing: -0.1 }}>
          {file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ')}
        </Text>
      </View>
      <Text numberOfLines={1} style={{ fontSize: 12.5, color: theme.muted, marginTop: 2, marginLeft: 14 }}>
        {file.updatedAt}
      </Text>
    </Touchable>
  );
};

/* ---------- Compact template card ---------- */
const TemplateCard: React.FC<{ tpl: DocumentTemplateSpec; onPress: () => void }> = ({ tpl, onPress }) => {
  const theme = useTheme();
  const palette = NATIVE_FORMAT_PALETTE[tpl.category];
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Use template ${tpl.title}`}
      style={[
        {
          width: 248,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 12,
          borderRadius: RADIUS.lg,
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={{ width: 46, height: 58, borderRadius: 6, backgroundColor: palette.tintBg, padding: 7, justifyContent: 'flex-start', gap: 4 }}>
        <View style={{ height: 5, width: '70%', borderRadius: 3, backgroundColor: palette.solidHex }} />
        <View style={{ height: 3, width: '100%', borderRadius: 2, backgroundColor: palette.borderHex }} />
        <View style={{ height: 3, width: '85%', borderRadius: 2, backgroundColor: palette.borderHex }} />
        <View style={{ height: 3, width: '92%', borderRadius: 2, backgroundColor: palette.borderHex }} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>
          {tpl.title}
        </Text>
        <Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 16, color: theme.muted, marginTop: 2 }}>
          {tpl.desc}
        </Text>
      </View>
      <Text style={{ fontSize: 10.5, fontWeight: '800', color: formatInk(tpl.category, theme) }}>{tpl.badge}</Text>
    </Touchable>
  );
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  files,
  isDark,
  onOpenFile,
  onMore,
  onToggleStar,
  onPickFile,
  onScan,
  onNew,
  onOpenTools,
  onTemplate,
  onSeeAllFiles,
  onSearch,
  onToggleTheme,
}) => {
  const theme = useTheme();
  const { isPhone, gutter, width, navWidth, contentMaxWidth } = useLayout();
  const jumpBack = files.slice(0, 8);
  const recent = files.slice(0, 5);
  const starred = files.filter((f) => f.starred).length;

  // Card width: ~2.3 cards visible on phones, fixed on larger screens
  const usable = Math.min(width - navWidth, contentMaxWidth) - gutter * 2;
  const cardW = isPhone ? Math.round((usable - SPACE.md) / 2.25) : 176;

  return (
    <View style={{ gap: SPACE.xxxl }}>
      {/* Header */}
      <Reveal index={0}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[TYPE.overline, { color: theme.accentText }]}>{todayLabel()}</Text>
            <Text style={[TYPE.display, { color: theme.text, marginTop: 6 }]}>Documents</Text>
          </View>
          <IconButton
            icon={isDark ? 'sun' : 'moon'}
            accessibilityLabel="Toggle theme"
            onPress={onToggleTheme}
            variant="outline"
          />
        </View>

        {/* Search */}
        <Touchable
          onPress={onSearch}
          scaleOnPress={false}
          accessibilityRole="search"
          accessibilityLabel="Search files"
          style={{
            marginTop: SPACE.lg,
            height: 50,
            borderRadius: RADIUS.lg,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: theme.card,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Feather name="search" size={18} color={theme.muted} />
          <Text style={{ flex: 1, fontSize: 15, color: theme.muted }}>Search {files.length} files</Text>
          {starred ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Feather name="star" size={13} color={theme.accentText} />
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.accentText }}>{starred}</Text>
            </View>
          ) : null}
        </Touchable>
      </Reveal>

      {/* Quick actions */}
      <Reveal index={1}>
        <View style={{ flexDirection: 'row', gap: SPACE.sm, maxWidth: 520, alignSelf: isPhone ? 'stretch' : 'flex-start', width: isPhone ? undefined : 520 }}>
          <QuickAction icon="plus" label="New" onPress={onNew} primary />
          <QuickAction icon="camera" label="Scan" onPress={onScan} />
          <QuickAction icon="download" label="Import" onPress={onPickFile} />
          <QuickAction icon="refresh-cw" label="Convert" onPress={onOpenTools} />
        </View>
      </Reveal>

      {/* Jump back in */}
      <Reveal index={2} style={{ gap: SPACE.lg }}>
        <SectionHeader title="Jump back in" actionLabel="All files" onAction={onSeeAllFiles} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -gutter }}
          contentContainerStyle={{ paddingHorizontal: gutter, gap: SPACE.md, paddingBottom: 4 }}
        >
          {jumpBack.map((f) => (
            <DocCard key={f.id} file={f} width={cardW} onPress={() => onOpenFile(f)} onMore={() => onMore(f)} />
          ))}
        </ScrollView>
      </Reveal>

      {/* Recent list */}
      <Reveal index={3} style={{ gap: SPACE.md }}>
        <SectionHeader title="Recent" />
        <View
          style={[
            {
              borderRadius: RADIUS.xl,
              overflow: 'hidden',
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
            },
            elevation(theme, 1),
          ]}
        >
          {recent.map((f, i) => (
            <FileRow
              key={f.id}
              file={f}
              onPress={() => onOpenFile(f)}
              onMore={() => onMore(f)}
              onToggleStar={isPhone ? undefined : () => onToggleStar(f.id)}
              divider={i < recent.length - 1}
            />
          ))}
        </View>
      </Reveal>

      {/* Templates */}
      <Reveal index={4} style={{ gap: SPACE.md }}>
        <SectionHeader title="Start from a template" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -gutter }}
          contentContainerStyle={{ paddingHorizontal: gutter, gap: SPACE.md }}
        >
          {PROFESSIONAL_TEMPLATES.map((tpl) => (
            <TemplateCard key={tpl.id} tpl={tpl} onPress={() => onTemplate(tpl)} />
          ))}
        </ScrollView>
      </Reveal>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Feather name="lock" size={12} color={theme.muted} />
        <Text style={{ fontSize: 12, color: theme.muted }}>Your files stay on this device</Text>
      </View>
    </View>
  );
};
