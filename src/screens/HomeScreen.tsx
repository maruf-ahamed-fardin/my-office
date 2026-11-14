import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem, whenLabel } from '../core/file-types';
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
  onSeeStarred: () => void;
  onToggleTheme: () => void;
}

/** Cards with real thumbnails in "Jump back in"; the next few files go in the "Earlier" list */
const JUMP_BACK_COUNT = 6;
const EARLIER_COUNT = 5;

/** Today's date label that rolls over at midnight even if the app stays open. */
function useTodayLabel() {
  const make = () => new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const [label, setLabel] = useState(make);
  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    const t = setTimeout(() => setLabel(make()), nextMidnight.getTime() - now.getTime());
    return () => clearTimeout(t);
  }, [label]);
  return label;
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

/* ---------- Horizontal carousel with arrow controls for mouse users ---------- */
const Carousel: React.FC<{
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  gutter: number;
  /** Show prev/next buttons (no touch swipe on desktop) */
  arrows: boolean;
  gap: number;
  children: React.ReactNode;
}> = ({ title, actionLabel, onAction, gutter, arrows, gap, children }) => {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [x, setX] = useState(0);
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  const overflow = contentW > viewW + 4;
  const canPrev = x > 4;
  const canNext = x + viewW < contentW - 4;
  const page = (dir: 1 | -1) => {
    const step = Math.max(200, (viewW - gutter * 2) * 0.85);
    ref.current?.scrollTo({ x: Math.max(0, x + dir * step), animated: true });
  };

  return (
    <View style={{ gap: SPACE.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.md }}>
        <SectionHeader title={title} actionLabel={actionLabel} onAction={onAction} style={{ flex: 1 }} />
        {arrows && overflow ? (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <IconButton
              icon="chevron-left"
              size={32}
              variant="outline"
              accessibilityLabel={`Scroll ${title} back`}
              disabled={!canPrev}
              onPress={() => page(-1)}
            />
            <IconButton
              icon="chevron-right"
              size={32}
              variant="outline"
              accessibilityLabel={`Scroll ${title} forward`}
              disabled={!canNext}
              onPress={() => page(1)}
            />
          </View>
        ) : null}
      </View>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => setX(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        onLayout={(e) => setViewW(e.nativeEvent.layout.width)}
        onContentSizeChange={(w) => setContentW(w)}
        style={{ marginHorizontal: -gutter }}
        contentContainerStyle={{ paddingHorizontal: gutter, gap, paddingBottom: 4 }}
      >
        {children}
      </ScrollView>
    </View>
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
    // The ⋯ button is a sibling of the card button (a button can't contain a button on web)
    <View style={{ width }}>
      <Touchable
        onPress={onPress}
        onLongPress={onMore}
        delayLongPress={350}
        accessibilityRole="button"
        accessibilityLabel={`Open ${file.name}`}
        accessibilityActions={[{ name: 'activate' }, { name: 'longpress', label: 'More options' }]}
        onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'longpress' ? onMore() : onPress())}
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
        <View style={{ marginTop: 10, paddingRight: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                backgroundColor: (NATIVE_FORMAT_PALETTE[file.category] || NATIVE_FORMAT_PALETTE.binary).solidHex,
              }}
            />
            <Text
              numberOfLines={1}
              style={{ flex: 1, fontSize: 14, fontWeight: '700', color: theme.text, letterSpacing: -0.1 }}
            >
              {file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ')}
            </Text>
          </View>
          <Text numberOfLines={1} style={{ fontSize: 12.5, color: theme.muted, marginTop: 2, marginLeft: 14 }}>
            {whenLabel(file)}
          </Text>
        </View>
      </Touchable>
      <Touchable
        onPress={onMore}
        scaleOnPress={false}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`More options for ${file.name}`}
        style={{
          position: 'absolute',
          right: -4,
          top: thumbH + 2 + 10,
          width: 24,
          height: 24,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather name="more-vertical" size={16} color={theme.muted} />
      </Touchable>
    </View>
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
  onSeeStarred,
  onToggleTheme,
}) => {
  const theme = useTheme();
  const today = useTodayLabel();
  const { isPhone, gutter, width, navWidth, contentMaxWidth } = useLayout();
  // `files` is kept most-recent-first (opening or editing moves a file to the front)
  const jumpBack = files.slice(0, JUMP_BACK_COUNT);
  const earlier = files.slice(JUMP_BACK_COUNT, JUMP_BACK_COUNT + EARLIER_COUNT);
  const starred = files.filter((f) => f.starred).length;

  // Card width: ~2.3 cards visible on phones, fixed on larger screens
  const usable = Math.min(width - navWidth - gutter * 2, contentMaxWidth);
  const cardW = isPhone ? Math.round((usable - SPACE.md) / 2.25) : 176;

  return (
    <View style={{ gap: SPACE.xxxl }}>
      {/* Header */}
      <Reveal index={0}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[TYPE.overline, { color: theme.accentText }]}>{today}</Text>
            <Text style={[TYPE.display, { color: theme.text, marginTop: 6 }]}>Documents</Text>
          </View>
          <IconButton
            icon={isDark ? 'sun' : 'moon'}
            accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onPress={onToggleTheme}
            variant="outline"
          />
        </View>

        {/* Search entry + starred shortcut */}
        <View style={{ marginTop: SPACE.lg, flexDirection: 'row', gap: SPACE.sm }}>
          <Touchable
            onPress={onSearch}
            scaleOnPress={false}
            accessibilityRole="button"
            accessibilityLabel="Search files"
            style={{
              flex: 1,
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
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 15, color: theme.muted }}>
              Search {files.length} {files.length === 1 ? 'file' : 'files'}
            </Text>
          </Touchable>
          {starred ? (
            <Touchable
              onPress={onSeeStarred}
              scaleOnPress={false}
              accessibilityRole="button"
              accessibilityLabel={`Show ${starred} starred ${starred === 1 ? 'file' : 'files'}`}
              style={{
                height: 50,
                borderRadius: RADIUS.lg,
                paddingHorizontal: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: theme.card,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Feather name="star" size={15} color={theme.accentText} />
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.accentText }}>{starred}</Text>
            </Touchable>
          ) : null}
        </View>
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
      <Reveal index={2}>
        <Carousel
          title="Jump back in"
          actionLabel="All files"
          onAction={onSeeAllFiles}
          gutter={gutter}
          arrows={!isPhone}
          gap={SPACE.md}
        >
          {jumpBack.map((f) => (
            <DocCard key={f.id} file={f} width={cardW} onPress={() => onOpenFile(f)} onMore={() => onMore(f)} />
          ))}
        </Carousel>
      </Reveal>

      {/* Earlier: the files that didn't fit in the carousel */}
      {earlier.length ? (
        <Reveal index={3} style={{ gap: SPACE.md }}>
          <SectionHeader title="Earlier" actionLabel="See all" onAction={onSeeAllFiles} />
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
            {earlier.map((f, i) => (
              <FileRow
                key={f.id}
                file={f}
                onPress={() => onOpenFile(f)}
                onMore={() => onMore(f)}
                onToggleStar={isPhone ? undefined : () => onToggleStar(f.id)}
                divider={i < earlier.length - 1}
              />
            ))}
          </View>
        </Reveal>
      ) : null}

      {/* Templates */}
      <Reveal index={4}>
        <Carousel title="Start from a template" gutter={gutter} arrows={!isPhone} gap={SPACE.md}>
          {PROFESSIONAL_TEMPLATES.map((tpl) => (
            <TemplateCard key={tpl.id} tpl={tpl} onPress={() => onTemplate(tpl)} />
          ))}
        </Carousel>
      </Reveal>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Feather name="lock" size={12} color={theme.muted} />
        <Text style={{ fontSize: 12, color: theme.muted }}>Your files stay on this device</Text>
      </View>
    </View>
  );
};
