import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem } from '../core/file-types';
import { CONVERTIBLE_TARGETS, ConvertibleTargetFormat } from '../core/format-converter';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import {
  elevation,
  fontWeightStyle,
  formatInk,
  RADIUS,
  SPACE,
  TABULAR_NUMS,
  TYPE,
} from '../theme/theme';
import { FormatEmblem } from '../components/icons/FormatEmblem';
import { ScannerViewfinderIcon } from '../components/icons/StudioIcons';
import {
  Button,
  Card,
  PageHeader,
  Segmented,
  TextField,
  Touchable,
} from '../components/ui/primitives';

interface ToolsScreenProps {
  files: UniversalFileItem[];
  initialSourceId?: string;
  onConvert: (src: UniversalFileItem, target: ConvertibleTargetFormat) => void;
  onConvertAndExport: (src: UniversalFileItem, target: ConvertibleTargetFormat) => void;
  onMerge: (ids: string[]) => void;
  onScan: () => void;
  onPickFile: () => void;
  onImportDesign: (url: string) => void;
}

type StudioTab = 'convert' | 'merge' | 'design';

/**
 * Studio Screen — Redesigned to eliminate nested-card congestion & endless scrolling.
 * Features a single tactile Scanner launch bar + spring-switched Studio Workbench tabs.
 */
export const ToolsScreen: React.FC<ToolsScreenProps> = ({
  files,
  initialSourceId,
  onConvert,
  onConvertAndExport,
  onMerge,
  onScan,
  onPickFile,
  onImportDesign,
}) => {
  const theme = useTheme();
  const { isPhone, isCompact } = useLayout();
  const [studioTab, setStudioTab] = useState<StudioTab>('convert');
  const [sourceId, setSourceId] = useState(initialSourceId || files[0]?.id);
  const [mergeIds, setMergeIds] = useState<string[]>([]);
  const [designUrl, setDesignUrl] = useState('');

  useEffect(() => {
    if (!files.find((f) => f.id === sourceId)) setSourceId(files[0]?.id);
    setMergeIds((prev) => prev.filter((id) => files.some((f) => f.id === id)));
  }, [files, sourceId]);

  const source = files.find((f) => f.id === sourceId) || files[0];

  return (
    <View style={{ gap: SPACE.xl }}>
      <PageHeader
        title="Studio"
        subtitle="Offline scanner, format compiler & PDF combiner"
        right={
          <Button
            label={isCompact ? 'Import' : 'Import file'}
            icon="folder-plus"
            variant="secondary"
            size="sm"
            onPress={onPickFile}
          />
        }
      />

      {/* 1. Featured Pro Scanner Hero Strip */}
      <Touchable
        onPress={onScan}
        pressScale={0.98}
        accessibilityRole="button"
        accessibilityLabel="Open Pro Document and ID Card Scanner"
        style={[
          {
            borderRadius: RADIUS.xl,
            padding: SPACE.lg,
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
            width: 46,
            height: 46,
            borderRadius: RADIUS.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.isDark
              ? 'rgba(10, 11, 14, 0.14)'
              : 'rgba(255, 255, 255, 0.14)',
            flexShrink: 0,
          }}
        >
          <ScannerViewfinderIcon size={22} color={theme.primaryText} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={[
              fontWeightStyle('600'),
              { fontSize: 15.5, color: theme.primaryText, letterSpacing: -0.2 },
            ]}
          >
            CamScanner Pro Studio
          </Text>
          <Text
            numberOfLines={2}
            style={[
              fontWeightStyle('400'),
              {
                fontSize: 12.5,
                lineHeight: 17.5,
                color: theme.isDark
                  ? 'rgba(10, 11, 14, 0.68)'
                  : 'rgba(255, 255, 255, 0.74)',
                marginTop: 2,
              },
            ]}
          >
            4-corner deskew · Magic Color · 2-sided ID Card · Ink sign · Offline OCR
          </Text>
        </View>
        <View
          style={{
            height: 34,
            paddingHorizontal: 12,
            borderRadius: RADIUS.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.isDark
              ? 'rgba(10, 11, 14, 0.12)'
              : 'rgba(255, 255, 255, 0.16)',
          }}
        >
          <Text
            style={[
              fontWeightStyle('600'),
              { fontSize: 12.5, color: theme.primaryText },
            ]}
          >
            Launch
          </Text>
        </View>
      </Touchable>

      {/* 2. Fluid Segmented Workbench Selector — One Tool at a Time, Zero Clutter */}
      <Segmented<StudioTab>
        value={studioTab}
        onChange={setStudioTab}
        options={[
          { value: 'convert', label: 'Convert', icon: 'repeat' },
          { value: 'merge', label: 'Merge PDF', icon: 'layers' },
          { value: 'design', label: 'Design URL', icon: 'link' },
        ]}
      />

      {/* 3A. Format Converter Workbench */}
      {studioTab === 'convert' && source ? (
        <View style={{ gap: SPACE.lg }}>
          <View style={{ gap: SPACE.sm }}>
            <Text style={[TYPE.subhead, { color: theme.text }]}>Source document</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: SPACE.sm }}
            >
              {files.map((f) => {
                const selected = f.id === source.id;
                return (
                  <Touchable
                    key={f.id}
                    onPress={() => setSourceId(f.id)}
                    scaleOnPress={false}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    style={{
                      width: 196,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      padding: 10,
                      borderRadius: RADIUS.md,
                      borderWidth: 1.5,
                      borderColor: selected ? theme.accent : theme.border,
                      backgroundColor: selected ? theme.accentSoft : theme.card,
                    }}
                  >
                    <FormatEmblem category={f.category} size="sm" />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        numberOfLines={1}
                        style={[
                          fontWeightStyle('600'),
                          { color: theme.text, fontSize: 13.5 },
                        ]}
                      >
                        {f.name.replace(/\.[^.]+$/, '')}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          TYPE.caption,
                          TABULAR_NUMS,
                          { color: theme.muted, marginTop: 1 },
                        ]}
                      >
                        {f.extension} · {f.sizeFormatted}
                      </Text>
                    </View>
                  </Touchable>
                );
              })}
            </ScrollView>
          </View>

          <View style={{ gap: SPACE.sm }}>
            <Text style={[TYPE.subhead, { color: theme.text }]}>
              Output format for “{source.name.replace(/\.[^.]+$/, '')}”
            </Text>
            <Card padding={0} style={{ overflow: 'hidden' }}>
              {CONVERTIBLE_TARGETS.filter((t) => t.format !== source.category).map(
                (t, idx, arr) => (
                  <View
                    key={t.format}
                    style={{
                      flexDirection: isCompact ? 'column' : 'row',
                      alignItems: isCompact ? 'stretch' : 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      paddingHorizontal: SPACE.lg,
                      paddingVertical: 14,
                      borderBottomWidth:
                        idx < arr.length - 1 ? StyleSheet.hairlineWidth : 0,
                      borderBottomColor: theme.borderStrong,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <FormatEmblem category={t.format} size="md" />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <Text style={[TYPE.subhead, { color: theme.text }]}>
                            {t.label}
                          </Text>
                          <Text
                            style={[
                              fontWeightStyle('700'),
                              {
                                fontSize: 11.5,
                                color: formatInk(t.format, theme),
                              },
                            ]}
                          >
                            .{t.ext.toLowerCase()}
                          </Text>
                        </View>
                        <Text
                          numberOfLines={1}
                          style={[TYPE.caption, { color: theme.muted, marginTop: 2 }]}
                        >
                          {t.desc}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Button
                        label="Convert"
                        size="sm"
                        flex={isCompact}
                        onPress={() => onConvert(source, t.format)}
                      />
                      <Button
                        label="Share"
                        icon="share"
                        size="sm"
                        variant="secondary"
                        flex={isCompact}
                        onPress={() => onConvertAndExport(source, t.format)}
                      />
                    </View>
                  </View>
                )
              )}
            </Card>
          </View>
        </View>
      ) : null}

      {/* 3B. Multi-Document PDF Combiner Workbench */}
      {studioTab === 'merge' ? (
        <View style={{ gap: SPACE.md }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text style={[TYPE.callout, { color: theme.subtext }]}>
              {mergeIds.length > 0
                ? `${mergeIds.length} documents selected in numbered order`
                : 'Tap two or more documents in the order to combine'}
            </Text>
            {mergeIds.length > 0 ? (
              <Touchable onPress={() => setMergeIds([])} hitSlop={8}>
                <Text
                  style={[
                    fontWeightStyle('600'),
                    { fontSize: 13, color: theme.accentText },
                  ]}
                >
                  Clear
                </Text>
              </Touchable>
            ) : null}
          </View>

          <Card padding={0} style={{ overflow: 'hidden' }}>
            {files.map((f, idx) => {
              const orderIdx = mergeIds.indexOf(f.id);
              const selected = orderIdx >= 0;
              return (
                <Touchable
                  key={f.id}
                  onPress={() =>
                    setMergeIds((prev) =>
                      selected ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                    )
                  }
                  scaleOnPress={false}
                  pressedStyle={{ backgroundColor: theme.cardAlt, opacity: 1 }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 13,
                    paddingHorizontal: SPACE.lg,
                    paddingVertical: 12,
                    backgroundColor: selected ? theme.accentSoft : 'transparent',
                    borderBottomWidth:
                      idx < files.length - 1 ? StyleSheet.hairlineWidth : 0,
                    borderBottomColor: theme.borderStrong,
                  }}
                >
                  <FormatEmblem category={f.category} size="sm" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      numberOfLines={1}
                      style={[TYPE.subhead, { color: theme.text }]}
                    >
                      {f.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        TYPE.caption,
                        TABULAR_NUMS,
                        { color: theme.muted, marginTop: 1 },
                      ]}
                    >
                      {f.extension} · {f.sizeFormatted}
                    </Text>
                  </View>
                  <View
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: selected ? theme.accent : 'transparent',
                      borderWidth: selected ? 0 : 1.5,
                      borderColor: theme.borderStrong,
                    }}
                  >
                    {selected ? (
                      <Text
                        style={[
                          fontWeightStyle('700'),
                          TABULAR_NUMS,
                          { color: '#FFFFFF', fontSize: 12 },
                        ]}
                      >
                        {orderIdx + 1}
                      </Text>
                    ) : null}
                  </View>
                </Touchable>
              );
            })}
          </Card>

          <Button
            label={
              mergeIds.length >= 2
                ? `Combine ${mergeIds.length} Documents into PDF`
                : 'Select at least 2 documents'
            }
            icon="layers"
            size="lg"
            fullWidth
            disabled={mergeIds.length < 2}
            onPress={() => onMerge(mergeIds)}
          />
        </View>
      ) : null}

      {/* 3C. Design Link Inspector Workbench */}
      {studioTab === 'design' ? (
        <Card style={{ gap: SPACE.md }}>
          <View>
            <Text style={[TYPE.headline, { color: theme.text }]}>
              Import Design Artboard
            </Text>
            <Text style={[TYPE.callout, { color: theme.subtext, marginTop: 3 }]}>
              Paste a Canva or SVG design link to inspect vector layers and color tokens.
            </Text>
          </View>
          <View
            style={{
              flexDirection: isPhone ? 'column' : 'row',
              gap: SPACE.sm,
              marginTop: SPACE.xs,
            }}
          >
            <TextField
              value={designUrl}
              onChangeText={setDesignUrl}
              placeholder="https://www.canva.com/design/…"
              icon="link"
              autoCapitalize="none"
              style={{ flex: isPhone ? undefined : 1 }}
            />
            <Button
              label="Import Artboard"
              icon="arrow-down-circle"
              disabled={!designUrl.trim()}
              onPress={() => {
                onImportDesign(designUrl);
                setDesignUrl('');
              }}
            />
          </View>
        </Card>
      ) : null}
    </View>
  );
};
