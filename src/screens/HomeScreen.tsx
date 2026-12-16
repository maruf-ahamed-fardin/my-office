import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem, whenLabel } from '../core/file-types';
import { DocumentTemplateSpec, PROFESSIONAL_TEMPLATES } from '../core/templates';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import {
  elevation,
  fontWeightStyle,
  formatInk,
  NATIVE_FORMAT_PALETTE,
  RADIUS,
  SPACE,
  TABULAR_NUMS,
  TYPE,
} from '../theme/theme';
import { FileRow } from '../components/files/FileItems';
import { FileThumbnail } from '../components/files/FileThumbnail';
import { FormatEmblem } from '../components/icons/FormatEmblem';
import { FolioBrandMark, ScannerViewfinderIcon } from '../components/icons/StudioIcons';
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

const JUMP_BACK_COUNT = 6;
const EARLIER_COUNT = 5;

/* ---------- Horizontal carousel with optional desktop/tablet arrow controls ---------- */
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
        <SectionHeader
          title={title}
          actionLabel={actionLabel}
          onAction={onAction}
          style={{ flex: 1 }}
        />
        {arrows && overflow ? (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <IconButton
              icon="chevron-left"
              size={34}
              variant="outline"
              accessibilityLabel={`Scroll ${title} back`}
              disabled={!canPrev}
              onPress={() => page(-1)}
            />
            <IconButton
              icon="chevron-right"
              size={34}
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

/* ---------- Archival recent document preview card (recessed tonal mat, no ghost shadow) ---------- */
const DocCard: React.FC<{
  file: UniversalFileItem;
  width: number;
  onPress: () => void;
  onMore: () => void;
}> = ({ file, width, onPress, onMore }) => {
  const theme = useTheme();
  const innerW = width - 20;
  const thumbH = Math.round(innerW * 1.02);
  const palette = NATIVE_FORMAT_PALETTE[file.category] || NATIVE_FORMAT_PALETTE.binary;

  return (
    <View
      style={{
        width,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: theme.border,
        backgroundColor: theme.card,
        overflow: 'hidden',
      }}
    >
      <Touchable
        onPress={onPress}
        onLongPress={onMore}
        delayLongPress={340}
        scaleOnPress={false}
        accessibilityRole="button"
        accessibilityLabel={`Open ${file.name}`}
        hoverStyle={{ opacity: 0.94 }}
        style={{
          backgroundColor: theme.cardAlt,
          paddingTop: 12,
          paddingHorizontal: 10,
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <View
          style={[
            {
              borderTopLeftRadius: 6,
              borderTopRightRadius: 6,
              overflow: 'hidden',
            },
            elevation(theme, 1),
          ]}
        >
          <FileThumbnail file={file} width={innerW} height={thumbH} />
        </View>
      </Touchable>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 12,
          paddingRight: 4,
          paddingVertical: 10,
          borderTopWidth: StyleSheet.hairlineWidth,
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
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: palette.solidHex,
                flexShrink: 0,
              }}
            />
            <Text
              numberOfLines={1}
              style={[
                fontWeightStyle('600'),
                {
                  flex: 1,
                  fontSize: 13.5,
                  color: theme.text,
                  letterSpacing: -0.1,
                },
              ]}
            >
              {file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ')}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[
              TYPE.caption,
              TABULAR_NUMS,
              { color: theme.muted, marginTop: 2, marginLeft: 12 },
            ]}
          >
            {file.extension} · {whenLabel(file)}
          </Text>
        </Touchable>

        <Touchable
          onPress={onMore}
          scaleOnPress={false}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`More options for ${file.name}`}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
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

/* ---------- Minimalist editorial template pill ---------- */
const TemplateCard: React.FC<{ tpl: DocumentTemplateSpec; onPress: () => void }> = ({
  tpl,
  onPress,
}) => {
  const theme = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Use template ${tpl.title}`}
      hoverStyle={{ borderColor: theme.borderStrong }}
      style={{
        width: 228,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: RADIUS.lg,
        backgroundColor: theme.card,
        borderWidth: 1,
        borderColor: theme.border,
      }}
    >
      <FormatEmblem category={tpl.category} size="md" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={[
            fontWeightStyle('600'),
            { fontSize: 13.5, color: theme.text, letterSpacing: -0.1 },
          ]}
        >
          {tpl.title}
        </Text>
        <Text
          numberOfLines={1}
          style={[TYPE.caption, { color: theme.muted, marginTop: 2 }]}
        >
          {tpl.desc}
        </Text>
      </View>
      <Text
        style={[
          fontWeightStyle('700'),
          { fontSize: 10.5, color: formatInk(tpl.category, theme), letterSpacing: 0.3 },
        ]}
      >
        {tpl.badge}
      </Text>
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
  const cardW = isPhone
    ? Math.round((usable - SPACE.md) / (isCompact ? 1.75 : 2.08))
    : 188;

  const quickPills: { icon: FeatherName; label: string; onPress: () => void }[] = [
    { icon: 'folder-plus', label: 'Open file', onPress: onPickFile },
    { icon: 'file-plus', label: 'New doc', onPress: onNew },
    { icon: 'repeat', label: 'Convert', onPress: onOpenTools },
  ];

  return (
    <View style={{ gap: SPACE.xxl }}>
      {/* 1. Calm Top App Bar — Brand, Status, Search & Theme (48dp touch targets) */}
      <Reveal index={0}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 11,
              flex: 1,
              minWidth: 0,
            }}
          >
            {isPhone ? <FolioBrandMark size={36} accent={theme.accent} /> : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[TYPE.display, { color: theme.text }]} numberOfLines={1}>
                Workspace
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 1,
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
                  style={[TYPE.caption, TABULAR_NUMS, { color: theme.muted }]}
                  numberOfLines={1}
                >
                  {files.length} {files.length === 1 ? 'document' : 'documents'} · Offline
                </Text>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {starred > 0 ? (
              <Touchable
                onPress={onSeeStarred}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={`Show ${starred} starred files`}
                style={{
                  height: 40,
                  paddingHorizontal: 12,
                  borderRadius: RADIUS.pill,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: theme.card,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Feather name="star" size={14} color="#E5A000" />
                <Text
                  style={[
                    fontWeightStyle('600'),
                    TABULAR_NUMS,
                    { fontSize: 13, color: theme.text },
                  ]}
                >
                  {starred}
                </Text>
              </Touchable>
            ) : null}
            <IconButton
              icon="search"
              size={40}
              variant="outline"
              accessibilityLabel="Search workspace files"
              onPress={onSearch}
            />
            <IconButton
              icon={isDark ? 'sun' : 'moon'}
              size={40}
              variant="outline"
              accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              onPress={onToggleTheme}
            />
          </View>
        </View>
      </Reveal>

      {/* 2. Signature Action Dock — One Focal Scanner Surface + Quiet 3-Action Bar (No 2x2 Box Slop) */}
      <Reveal index={1}>
        <View
          style={{
            flexDirection: isPhone ? 'column' : 'row',
            gap: SPACE.sm,
            alignItems: 'stretch',
          }}
        >
          {/* Primary Camera & Document Scanner Focal Card */}
          <Touchable
            onPress={onScan}
            pressScale={0.98}
            accessibilityRole="button"
            accessibilityLabel="Scan document or ID card to PDF"
            style={[
              {
                flex: isPhone ? undefined : 1.15,
                borderRadius: RADIUS.xl,
                paddingHorizontal: SPACE.lg,
                paddingVertical: SPACE.md + 3,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                backgroundColor: theme.primaryBg,
              },
              elevation(theme, 2),
            ]}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: RADIUS.md,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: theme.isDark
                  ? 'rgba(10, 11, 14, 0.12)'
                  : 'rgba(255, 255, 255, 0.14)',
                flexShrink: 0,
              }}
            >
              <ScannerViewfinderIcon size={21} color={theme.primaryText} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                numberOfLines={1}
                style={[
                  fontWeightStyle('600'),
                  {
                    fontSize: 15,
                    color: theme.primaryText,
                    letterSpacing: -0.2,
                  },
                ]}
              >
                Scan Document or ID
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  fontWeightStyle('400'),
                  {
                    fontSize: 12,
                    color: theme.isDark
                      ? 'rgba(10, 11, 14, 0.66)'
                      : 'rgba(255, 255, 255, 0.72)',
                    marginTop: 2,
                  },
                ]}
              >
                Auto-crop · Magic Color · Offline OCR
              </Text>
            </View>
            <Feather
              name="arrow-right"
              size={18}
              color={theme.primaryText}
              style={{ opacity: 0.8 }}
            />
          </Touchable>

          {/* Quiet 3-Pill Utility Strip */}
          <View
            style={{
              flex: isPhone ? undefined : 1,
              flexDirection: 'row',
              borderRadius: RADIUS.xl,
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
              padding: 4,
              gap: 4,
            }}
          >
            {quickPills.map((act) => (
              <Touchable
                key={act.label}
                onPress={act.onPress}
                pressScale={0.96}
                accessibilityRole="button"
                accessibilityLabel={act.label}
                hoverStyle={{ backgroundColor: theme.cardAlt }}
                style={{
                  flex: 1,
                  minHeight: 52,
                  borderRadius: RADIUS.lg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  paddingHorizontal: 6,
                  paddingVertical: 8,
                }}
              >
                <Feather name={act.icon} size={17} color={theme.text} />
                <Text
                  numberOfLines={1}
                  style={[
                    fontWeightStyle('600'),
                    {
                      fontSize: isCompact ? 11.5 : 12.5,
                      color: theme.text,
                      letterSpacing: -0.1,
                    },
                  ]}
                >
                  {act.label}
                </Text>
              </Touchable>
            ))}
          </View>
        </View>
      </Reveal>

      {/* 3. Continue Working — Breathable Miniature Document Sheets */}
      <Reveal index={2}>
        <Carousel
          title="Recent"
          actionLabel="All files"
          onAction={onSeeAllFiles}
          gutter={gutter}
          arrows={!isPhone}
          gap={SPACE.md}
        >
          {jumpBack.map((f) => (
            <DocCard
              key={f.id}
              file={f}
              width={cardW}
              onPress={() => onOpenFile(f)}
              onMore={() => onMore(f)}
            />
          ))}
        </Carousel>
      </Reveal>

      {/* 4. Clean Hairline File Ledger */}
      {earlier.length > 0 ? (
        <Reveal index={3} style={{ gap: SPACE.md }}>
          <SectionHeader
            title="More in workspace"
            actionLabel="Browse all"
            onAction={onSeeAllFiles}
          />
          <View
            style={{
              borderRadius: RADIUS.lg,
              overflow: 'hidden',
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
            }}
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

      {/* 5. Minimalist Starter Templates */}
      <Reveal index={4}>
        <Carousel
          title="Start from a template"
          gutter={gutter}
          arrows={!isPhone}
          gap={SPACE.sm + 2}
        >
          {PROFESSIONAL_TEMPLATES.map((tpl) => (
            <TemplateCard key={tpl.id} tpl={tpl} onPress={() => onTemplate(tpl)} />
          ))}
        </Carousel>
      </Reveal>
    </View>
  );
};
