import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem } from '../core/file-types';
import { CONVERTIBLE_TARGETS, ConvertibleTargetFormat } from '../core/format-converter';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import { formatInk, NATIVE_FORMAT_PALETTE, RADIUS, SPACE, TYPE } from '../theme/theme';
import { FormatEmblem } from '../components/icons/FormatEmblem';
import {
  Button,
  Card,
  FeatherName,
  PageHeader,
  ResponsiveGrid,
  SectionHeader,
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

const CARD_PAD = SPACE.lg + 4;

const StepBadge: React.FC<{ n: number }> = ({ n }) => {
  const theme = useTheme();
  return (
    <View
      style={{
        width: 26,
        height: 26,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.accentSoft,
      }}
    >
      <Text style={{ color: theme.accentText, fontSize: 13, fontWeight: '800' }}>{n}</Text>
    </View>
  );
};

/** Horizontally scrolling selectable file tile */
const SelectableFile: React.FC<{
  file: UniversalFileItem;
  selected: boolean;
  onPress: () => void;
  mode: 'radio' | 'check';
}> = ({ file, selected, onPress, mode }) => {
  const theme = useTheme();
  const icon: FeatherName = mode === 'check' ? (selected ? 'check' : 'plus') : 'check';
  return (
    <Touchable
      onPress={onPress}
      scaleOnPress={false}
      accessibilityRole={mode === 'check' ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected }}
      style={{
        width: 200,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 10,
        borderRadius: RADIUS.lg,
        borderWidth: 1.5,
        borderColor: selected ? theme.accent : theme.border,
        backgroundColor: selected ? theme.accentSoft : theme.cardAlt,
      }}
    >
      <FormatEmblem category={file.category} size="sm" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: theme.text, fontSize: 13.5, fontWeight: '700' }}>
          {file.name}
        </Text>
        <Text numberOfLines={1} style={{ color: theme.muted, fontSize: 12, marginTop: 1 }}>
          {file.extension} · {file.sizeFormatted}
        </Text>
      </View>
      {(selected || mode === 'check') && (
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: selected ? theme.accent : 'transparent',
            borderWidth: selected ? 0 : 1.5,
            borderColor: theme.borderStrong,
          }}
        >
          {selected ? <Feather name={icon} size={13} color="#FFFFFF" /> : null}
        </View>
      )}
    </Touchable>
  );
};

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
  const { isPhone } = useLayout();
  const [sourceId, setSourceId] = useState(initialSourceId || files[0]?.id);
  const [mergeIds, setMergeIds] = useState<string[]>([]);
  const [designUrl, setDesignUrl] = useState('');

  useEffect(() => {
    if (!files.find((f) => f.id === sourceId)) setSourceId(files[0]?.id);
    setMergeIds((prev) => prev.filter((id) => files.some((f) => f.id === id)));
  }, [files, sourceId]);

  const source = files.find((f) => f.id === sourceId) || files[0];

  const quickTools: { icon: FeatherName; title: string; desc: string; tint: string; onPress: () => void }[] = [
    { icon: 'camera', title: 'Photos to PDF', desc: 'Capture pages & build a multi-page PDF', tint: NATIVE_FORMAT_PALETTE.pdf.solidHex, onPress: onScan },
    { icon: 'upload', title: 'Open from device', desc: 'Word, PDF, Slides, Sheets & ZIP', tint: NATIVE_FORMAT_PALETTE.word.solidHex, onPress: onPickFile },
    {
      icon: 'layers',
      title: 'Merge files',
      desc: 'Combine multiple docs into one PDF',
      tint: NATIVE_FORMAT_PALETTE.excel.solidHex,
      onPress: () => setMergeIds(files.slice(0, 2).map((f) => f.id)),
    },
    {
      icon: 'refresh-cw',
      title: 'Convert format',
      desc: 'Switch between PDF, Word, Slides',
      tint: NATIVE_FORMAT_PALETTE.pptx.solidHex,
      onPress: () => setSourceId(source?.id),
    },
  ];

  // Rows bleed to the card edges so tiles scroll edge-to-edge
  const scrollRowStyle = { marginHorizontal: -CARD_PAD };
  const scrollRowContent = { paddingHorizontal: CARD_PAD, gap: SPACE.sm };

  return (
    <View style={{ gap: SPACE.xxl }}>
      <PageHeader title="Tools" subtitle="Convert, merge and scan your documents" />

      <ResponsiveGrid
        data={quickTools}
        minItemWidth={isPhone ? 150 : 210}
        maxColumns={4}
        keyExtractor={(t) => t.title}
        renderItem={(t) => (
          <Card onPress={t.onPress} accessibilityLabel={t.title}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: RADIUS.md,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: `${t.tint}22`,
              }}
            >
              <Feather name={t.icon} size={20} color={t.tint} />
            </View>
            <Text style={[TYPE.subhead, { color: theme.text, marginTop: 14 }]}>{t.title}</Text>
            <Text numberOfLines={2} style={[TYPE.caption, { color: theme.muted, marginTop: 3 }]}>
              {t.desc}
            </Text>
          </Card>
        )}
      />

      {/* Converter */}
      {source ? (
        <Card padding={CARD_PAD}>
          <SectionHeader title="Convert a file" subtitle="Pick a file, then choose the format you want" />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: SPACE.xl, marginBottom: SPACE.md }}>
            <StepBadge n={1} />
            <Text style={[TYPE.callout, { color: theme.text, fontWeight: '700' }]}>Choose a file</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={scrollRowStyle}
            contentContainerStyle={scrollRowContent}
          >
            {files.map((f) => (
              <SelectableFile
                key={f.id}
                file={f}
                mode="radio"
                selected={f.id === source.id}
                onPress={() => setSourceId(f.id)}
              />
            ))}
          </ScrollView>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: SPACE.xl, marginBottom: SPACE.md }}>
            <StepBadge n={2} />
            <Text style={[TYPE.callout, { color: theme.text, fontWeight: '700' }]}>Convert to</Text>
          </View>
          <ResponsiveGrid
            data={CONVERTIBLE_TARGETS.filter((t) => t.format !== source.category)}
            minItemWidth={isPhone ? 260 : 240}
            maxColumns={3}
            keyExtractor={(t) => t.format}
            renderItem={(t) => (
              <View
                style={{
                  borderRadius: RADIUS.lg,
                  padding: SPACE.md + 2,
                  backgroundColor: theme.cardAlt,
                  gap: SPACE.md,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <FormatEmblem category={t.format} size="sm" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[TYPE.subhead, { color: theme.text, fontSize: 14.5 }]}>{t.label}</Text>
                    <Text numberOfLines={1} style={[TYPE.caption, { color: theme.muted }]}>
                      {t.desc}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: formatInk(t.format, theme) }}>
                    .{t.ext.toLowerCase()}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: SPACE.sm }}>
                  <Button label="Convert" icon="zap" size="sm" flex onPress={() => onConvert(source, t.format)} />
                  <Button
                    label="Export"
                    icon="share"
                    size="sm"
                    variant="secondary"
                    flex
                    onPress={() => onConvertAndExport(source, t.format)}
                  />
                </View>
              </View>
            )}
          />
        </Card>
      ) : null}

      {/* Merge */}
      <Card padding={CARD_PAD}>
        <SectionHeader
          title="Merge into one PDF"
          subtitle={
            mergeIds.length > 0
              ? `${mergeIds.length} selected — order follows your selection`
              : 'Select two or more files of any type'
          }
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[scrollRowStyle, { marginTop: SPACE.lg }]}
          contentContainerStyle={scrollRowContent}
        >
          {files.map((f) => {
            const selected = mergeIds.includes(f.id);
            return (
              <SelectableFile
                key={f.id}
                file={f}
                mode="check"
                selected={selected}
                onPress={() =>
                  setMergeIds((prev) => (selected ? prev.filter((x) => x !== f.id) : [...prev, f.id]))
                }
              />
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.lg }}>
          <Button
            label={mergeIds.length >= 2 ? `Merge ${mergeIds.length} files` : 'Merge files'}
            icon="layers"
            flex={isPhone}
            disabled={mergeIds.length < 2}
            onPress={() => onMerge(mergeIds)}
          />
          {mergeIds.length > 0 ? (
            <Button label="Clear" variant="ghost" onPress={() => setMergeIds([])} />
          ) : null}
        </View>
      </Card>

      {/* Import design link */}
      <Card padding={CARD_PAD}>
        <SectionHeader title="Import a design link" subtitle="Paste a Canva or design URL to inspect its layers" />
        <View
          style={{
            flexDirection: isPhone ? 'column' : 'row',
            gap: SPACE.sm,
            marginTop: SPACE.lg,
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
            label="Import"
            icon="download"
            disabled={!designUrl.trim()}
            onPress={() => {
              onImportDesign(designUrl);
              setDesignUrl('');
            }}
          />
        </View>
      </Card>
    </View>
  );
};
