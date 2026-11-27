import React, { useRef, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem, whenLabel } from '../core/file-types';
import { DocumentTemplateSpec, PROFESSIONAL_TEMPLATES } from '../core/templates';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import { elevation, formatInk, NATIVE_FORMAT_PALETTE, RADIUS, SPACE, TYPE } from '../theme/theme';
import { FileRow } from '../components/files/FileItems';
import { FileThumbnail } from '../components/files/FileThumbnail';
import { FeatherName, IconButton, ResponsiveGrid, SectionHeader, Touchable } from '../components/ui/primitives';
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

const JUMP_BACK_COUNT = 6;
const EARLIER_COUNT = 5;

/* ---------- Quick Action Card — tactile, zero tiny squished circles ---------- */
const ActionTile: React.FC<{
  icon: FeatherName;
  label: string;
  caption: string;
  onPress: () => void;
  primary?: boolean;
}> = ({ icon, label, caption, onPress, primary }) => {
  const theme = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hoverStyle={{ borderColor: primary ? theme.primaryBg : theme.borderStrong }}
      style={[
        {
          borderRadius: RADIUS.lg,
          padding: SPACE.md + 2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 11,
          backgroundColor: primary ? theme.primaryBg : theme.card,
          borderWidth: 1,
          borderColor: primary ? theme.primaryBg : theme.border,
          minHeight: 62,
        },
        elevation(theme, primary ? 2 : 1),
      ]}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: RADIUS.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primary
            ? theme.isDark
              ? 'rgba(11,13,18,0.12)'
              : 'rgba(255,255,255,0.16)'
            : theme.cardAlt,
          flexShrink: 0,
        }}
      >
        <Feather
          name={icon}
          size={17}
          color={primary ? theme.primaryText : theme.text}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 13.5,
            fontWeight: '700',
            color: primary ? theme.primaryText : theme.text,
            letterSpacing: -0.1,
          }}
        >
          {label}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 11.5,
            fontWeight: '500',
            color: primary
              ? theme.isDark
                ? 'rgba(11,13,18,0.68)'
                : 'rgba(255,255,255,0.75)'
              : theme.muted,
            marginTop: 1,
          }}
        >
          {caption}
        </Text>
      </View>
    </Touchable>
  );
};

/* ---------- Horizontal carousel with arrow controls for desktop/tablet ---------- */
const Carousel: React.FC<{
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  gutter: number;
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
    <View style={{ gap: SPACE.md }}>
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

/* ---------- Recent document card — flex footer prevents any button overlap ---------- */
const DocCard: React.FC<{ file: UniversalFileItem; width: number; onPress: () => void; onMore: () => void }> = ({
  file,
  width,
  onPress,
  onMore,
}) => {
  const theme = useTheme();
  const thumbH = Math.round(width * 1.04);
  const palette = NATIVE_FORMAT_PALETTE[file.category] || NATIVE_FORMAT_PALETTE.binary;

  return (
    <View
      style={[
        {
          width,
          borderRadius: RADIUS.lg,
          borderWidth: 1,
          borderColor: theme.border,
          backgroundColor: theme.card,
          overflow: 'hidden',
        },
        elevation(theme, 1),
      ]}
    >
      <Touchable
        onPress={onPress}
        onLongPress={onMore}
        delayLongPress={350}
        scaleOnPress={false}
        accessibilityRole="button"
        accessibilityLabel={`Open ${file.name}`}
        hoverStyle={{ opacity: 0.92 }}
      >
        <FileThumbnail file={file} width={width - 2} height={thumbH} />
      </Touchable>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: SPACE.md,
          paddingRight: SPACE.xs,
          paddingVertical: SPACE.sm + 2,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          gap: 6,
        }}
      >
        <Touchable
          onPress={onPress}
          scaleOnPress={false}
          style={{ flex: 1, minWidth: 0 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 2,
                backgroundColor: palette.solidHex,
                flexShrink: 0,
              }}
            />
            <Text
              numberOfLines={1}
              style={{ flex: 1, fontSize: 13.5, fontWeight: '600', color: theme.text, letterSpacing: -0.1 }}
            >
              {file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ')}
            </Text>
          </View>
          <Text numberOfLines={1} style={{ fontSize: 11.5, color: theme.muted, marginTop: 2, marginLeft: 13 }}>
            {file.extension} · {whenLabel(file)}
          </Text>
        </Touchable>

        <Touchable
          onPress={onMore}
          scaleOnPress={false}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`More options for ${file.name}`}
          style={{
            width: 30,
            height: 30,
            borderRadius: RADIUS.sm,
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Feather name="more-vertical" size={15} color={theme.muted} />
        </Touchable>
      </View>
    </View>
  );
};

/* ---------- Clean template card ---------- */
const TemplateCard: React.FC<{ tpl: DocumentTemplateSpec; onPress: () => void }> = ({ tpl, onPress }) => {
  const theme = useTheme();
  const palette = NATIVE_FORMAT_PALETTE[tpl.category];
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Use template ${tpl.title}`}
      hoverStyle={{ borderColor: theme.borderStrong }}
      style={[
        {
          width: 244,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 12,
          borderRadius: RADIUS.lg,
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: theme.border,
        },
        elevation(theme, 1),
      ]}
    >
      <View
        style={{
          width: 42,
          height: 52,
          borderRadius: 6,
          backgroundColor: palette.tintBg,
          padding: 6,
          justifyContent: 'flex-start',
          gap: 4,
          flexShrink: 0,
        }}
      >
        <View style={{ height: 4, width: '70%', borderRadius: 2, backgroundColor: palette.solidHex }} />
        <View style={{ height: 2.5, width: '100%', borderRadius: 2, backgroundColor: palette.borderHex }} />
        <View style={{ height: 2.5, width: '85%', borderRadius: 2, backgroundColor: palette.borderHex }} />
        <View style={{ height: 2.5, width: '92%', borderRadius: 2, backgroundColor: palette.borderHex }} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '600', color: theme.text }}>
          {tpl.title}
        </Text>
        <Text numberOfLines={2} style={{ fontSize: 11.5, lineHeight: 15.5, color: theme.muted, marginTop: 2 }}>
          {tpl.desc}
        </Text>
      </View>
      <Text style={{ fontSize: 10.5, fontWeight: '700', color: formatInk(tpl.category, theme) }}>{tpl.badge}</Text>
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
  const { isPhone, isCompact, gutter, width, navWidth, contentMaxWidth } = useLayout();
  const jumpBack = files.slice(0, JUMP_BACK_COUNT);
  const earlier = files.slice(JUMP_BACK_COUNT, JUMP_BACK_COUNT + EARLIER_COUNT);
  const starred = files.filter((f) => f.starred).length;

  const usable = Math.min(width - navWidth - gutter * 2, contentMaxWidth);
  const cardW = isPhone ? Math.round((usable - SPACE.md) / (isCompact ? 1.85 : 2.1)) : 184;

  const actions = [
    { icon: 'camera' as FeatherName, label: 'Scan to PDF', caption: 'Photos to PDF', onPress: onScan, primary: true },
    { icon: 'folder-plus' as FeatherName, label: 'Open file', caption: 'Word, PDF, PPTX', onPress: onPickFile },
    { icon: 'file-plus' as FeatherName, label: 'New document', caption: 'Blank or sheet', onPress: onNew },
    { icon: 'layers' as FeatherName, label: 'Convert & merge', caption: 'Format studio', onPress: onOpenTools },
  ];

  return (
    <View style={{ gap: SPACE.xxl }}>
      {/* Clean Workspace Header */}
      <Reveal index={0}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1, minWidth: 0 }}>
            {isPhone ? (
              <Image
                source={require('../../assets/icon.png')}
                style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0 }}
              />
            ) : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[TYPE.display, { color: theme.text }]} numberOfLines={1}>
                Documents
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: theme.success }} />
                <Text style={[TYPE.caption, { color: theme.muted }]} numberOfLines={1}>
                  Offline ready · {files.length} {files.length === 1 ? 'file' : 'files'} on device
                </Text>
              </View>
            </View>
          </View>

          <IconButton
            icon={isDark ? 'sun' : 'moon'}
            accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onPress={onToggleTheme}
            variant="outline"
          />
        </View>

        {/* Search + Starred bar */}
        <View style={{ marginTop: SPACE.lg, flexDirection: 'row', gap: SPACE.sm }}>
          <Touchable
            onPress={onSearch}
            scaleOnPress={false}
            accessibilityRole="button"
            accessibilityLabel="Search files"
            style={{
              flex: 1,
              height: 46,
              borderRadius: RADIUS.md,
              paddingHorizontal: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Feather name="search" size={17} color={theme.muted} />
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 14.5, color: theme.muted }}>
              Search documents, PDFs, sheets…
            </Text>
          </Touchable>
          {starred > 0 ? (
            <Touchable
              onPress={onSeeStarred}
              scaleOnPress={false}
              accessibilityRole="button"
              accessibilityLabel={`Show ${starred} starred ${starred === 1 ? 'file' : 'files'}`}
              style={{
                height: 46,
                borderRadius: RADIUS.md,
                paddingHorizontal: 13,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: theme.card,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Feather name="star" size={15} color="#EAB308" />
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.text }}>{starred}</Text>
            </Touchable>
          ) : null}
        </View>
      </Reveal>

      {/* Responsive 2x2 / 4-col Action Grid */}
      <Reveal index={1}>
        <ResponsiveGrid
          data={actions}
          minItemWidth={isCompact ? 140 : 160}
          maxColumns={4}
          gap={SPACE.sm}
          keyExtractor={(a) => a.label}
          renderItem={(a) => (
            <ActionTile
              icon={a.icon}
              label={a.label}
              caption={a.caption}
              onPress={a.onPress}
              primary={a.primary}
            />
          )}
        />
      </Reveal>

      {/* Recent previews */}
      <Reveal index={2}>
        <Carousel
          title="Recent documents"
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

      {/* Earlier list */}
      {earlier.length > 0 ? (
        <Reveal index={3} style={{ gap: SPACE.md }}>
          <SectionHeader title="Earlier" actionLabel="See all" onAction={onSeeAllFiles} />
          <View
            style={[
              {
                borderRadius: RADIUS.lg,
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
        <Carousel title="Templates" gutter={gutter} arrows={!isPhone} gap={SPACE.md}>
          {PROFESSIONAL_TEMPLATES.map((tpl) => (
            <TemplateCard key={tpl.id} tpl={tpl} onPress={() => onTemplate(tpl)} />
          ))}
        </Carousel>
      </Reveal>
    </View>
  );
};
