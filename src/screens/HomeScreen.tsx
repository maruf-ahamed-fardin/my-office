import React from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { UniversalFileItem } from '../core/file-types';
import { ConvertibleTargetFormat } from '../core/format-converter';
import { DocumentTemplateSpec, PROFESSIONAL_TEMPLATES } from '../core/templates';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import {
  elevation,
  formatInk,
  NATIVE_FORMAT_PALETTE,
  RADIUS,
  SPACE,
  TYPE,
} from '../theme/theme';
import { FormatEmblem } from '../components/icons/FormatEmblem';
import { FileRow } from '../components/files/FileItems';
import {
  Card,
  IconButton,
  ResponsiveGrid,
  SectionHeader,
  Touchable,
} from '../components/ui/primitives';

interface HomeScreenProps {
  files: UniversalFileItem[];
  isDark: boolean;
  onOpenFile: (f: UniversalFileItem) => void;
  onMore: (f: UniversalFileItem) => void;
  onToggleStar: (id: string) => void;
  onPickFile: () => void;
  onScan: () => void;
  onCreate: (format: ConvertibleTargetFormat) => void;
  onTemplate: (tpl: DocumentTemplateSpec) => void;
  onSeeAllFiles: () => void;
  onSearch: () => void;
  onToggleTheme: () => void;
}

const CREATE_TILES: { format: ConvertibleTargetFormat; title: string; hint: string }[] = [
  { format: 'word', title: 'Document', hint: 'Word · DOCX' },
  { format: 'excel', title: 'Spreadsheet', hint: 'Excel · XLSX' },
  { format: 'pptx', title: 'Presentation', hint: 'Slides · PPTX' },
  { format: 'pdf', title: 'PDF', hint: 'Portable · PDF' },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  files,
  isDark,
  onOpenFile,
  onMore,
  onToggleStar,
  onPickFile,
  onScan,
  onCreate,
  onTemplate,
  onSeeAllFiles,
  onSearch,
  onToggleTheme,
}) => {
  const theme = useTheme();
  const { isPhone, isDesktop, isCompact, gutter } = useLayout();
  const recent = files.slice(0, isDesktop ? 6 : 5);
  const starredCount = files.filter((f) => f.starred).length;

  return (
    <View style={{ gap: SPACE.xxxl - 4 }}>
      {/* Top bar (phone only — larger screens have the sidebar brand) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {isPhone ? (
          <Image
            source={require('../../assets/icon.png')}
            style={{ width: 40, height: 40, borderRadius: 13 }}
          />
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[TYPE.caption, { color: theme.muted }]}>{greeting()}</Text>
          <Text style={[isPhone ? TYPE.headline : TYPE.title, { color: theme.text }]}>
            {isPhone ? 'Folio' : 'Welcome back'}
          </Text>
        </View>
        <IconButton icon="search" accessibilityLabel="Search files" onPress={onSearch} variant="outline" />
        <IconButton
          icon={isDark ? 'sun' : 'moon'}
          accessibilityLabel="Toggle theme"
          onPress={onToggleTheme}
          variant="outline"
        />
      </View>

      {/* Hero — ink card with a champagne-gold accent (same in both themes) */}
      <View
        style={[
          {
            borderRadius: RADIUS.xxl,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: 'rgba(230, 200, 140, 0.22)',
          },
          elevation(theme, 2),
        ]}
      >
        <LinearGradient
          colors={['#24211B', '#12110E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: isCompact ? SPACE.xl : SPACE.xxl + 4, paddingVertical: isPhone ? SPACE.xxxl : SPACE.xxl + 4 }}
        >
          {/* Soft gold light */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: 20,
              height: 20,
              borderRadius: 10,
              right: isPhone ? '50%' : 80,
              top: -10,
              backgroundColor: 'rgba(230, 196, 128, 0.5)',
              boxShadow: '0px 0px 120px 90px rgba(217, 178, 106, 0.16)',
            }}
          />
          {/* Fine gold rule */}
          <View
            pointerEvents="none"
            style={{ position: 'absolute', top: 0, left: '15%', right: '15%', height: 1, backgroundColor: 'rgba(230, 200, 140, 0.45)' }}
          />

          <View
            style={{
              flexDirection: isPhone ? 'column' : 'row',
              gap: SPACE.xl,
              alignItems: 'center',
            }}
          >
            <View style={{ flex: isPhone ? undefined : 1, gap: 10, alignItems: isPhone ? 'center' : 'flex-start' }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 11,
                  paddingVertical: 5,
                  borderRadius: RADIUS.pill,
                  backgroundColor: 'rgba(217, 178, 106, 0.12)',
                  borderWidth: 1,
                  borderColor: 'rgba(217, 178, 106, 0.28)',
                }}
              >
                <Feather name="shield" size={12} color="#E7C688" />
                <Text style={{ color: '#E7C688', fontSize: 12, fontWeight: '700', letterSpacing: 0.3 }}>
                  Private · Works offline
                </Text>
              </View>
              <Text
                style={{
                  color: '#F7F3EA',
                  fontSize: isCompact ? 25 : isPhone ? 28 : 32,
                  lineHeight: isCompact ? 31 : isPhone ? 34 : 39,
                  fontWeight: '800',
                  letterSpacing: -0.9,
                  textAlign: isPhone ? 'center' : 'left',
                }}
              >
                All your documents,{'\n'}
                <Text style={{ color: '#E2BD76' }}>beautifully handled.</Text>
              </Text>
              <Text style={{ color: 'rgba(247, 243, 234, 0.6)', fontSize: 14.5, lineHeight: 20, textAlign: isPhone ? 'center' : 'left' }}>
                {files.length} files · {starredCount} starred
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, alignSelf: isPhone ? 'stretch' : 'auto' }}>
              <Touchable
                onPress={onPickFile}
                accessibilityRole="button"
                style={{
                  flex: isPhone ? 1 : undefined,
                  height: 50,
                  paddingHorizontal: 22,
                  borderRadius: RADIUS.md,
                  overflow: 'hidden',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0px 8px 22px rgba(217, 178, 106, 0.28)',
                }}
              >
                <LinearGradient
                  colors={['#F1D697', '#C2944C']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                />
                <Feather name="folder-plus" size={18} color="#1A1408" />
                <Text style={{ color: '#1A1408', fontSize: 14.5, fontWeight: '800' }}>Open file</Text>
              </Touchable>
              <Touchable
                onPress={onScan}
                accessibilityRole="button"
                style={{
                  flex: isPhone ? 1 : undefined,
                  height: 50,
                  paddingHorizontal: 22,
                  borderRadius: RADIUS.md,
                  backgroundColor: 'rgba(255, 248, 235, 0.07)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 248, 235, 0.16)',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Feather name="camera" size={18} color="#F7F3EA" />
                <Text style={{ color: '#F7F3EA', fontSize: 14.5, fontWeight: '700' }}>Scan</Text>
              </Touchable>
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Create new */}
      <View style={{ gap: SPACE.md }}>
        <SectionHeader title="Create new" />
        <ResponsiveGrid
          data={CREATE_TILES}
          minItemWidth={isPhone ? 140 : 180}
          maxColumns={4}
          keyExtractor={(t) => t.format}
          renderItem={(t) => {
            const ink = formatInk(t.format, theme);
            const palette = NATIVE_FORMAT_PALETTE[t.format];
            return (
              <Card
                onPress={() => onCreate(t.format)}
                padding={SPACE.lg}
                accessibilityLabel={`New ${t.title}`}
                style={{ alignItems: 'center', paddingVertical: SPACE.xl }}
              >
                <View>
                  <FormatEmblem category={t.format} size="lg" showLabel={false} />
                  <View
                    style={{
                      position: 'absolute',
                      right: -6,
                      bottom: -6,
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: theme.card,
                      borderWidth: 1.5,
                      borderColor: palette.borderHex,
                    }}
                  >
                    <Feather name="plus" size={12} color={ink} />
                  </View>
                </View>
                <Text style={[TYPE.subhead, { color: theme.text, marginTop: 14, textAlign: 'center' }]}>{t.title}</Text>
                <Text style={[TYPE.caption, { color: theme.muted, marginTop: 2, textAlign: 'center' }]}>{t.hint}</Text>
              </Card>
            );
          }}
        />
      </View>

      {/* Templates */}
      <View style={{ gap: SPACE.md }}>
        <SectionHeader title="Templates" subtitle="Start from a professionally designed file" />
        {isPhone ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -gutter }}
            contentContainerStyle={{ paddingHorizontal: gutter, gap: SPACE.md }}
          >
            {PROFESSIONAL_TEMPLATES.map((tpl) => (
              <View key={tpl.id} style={{ width: 230 }}>
                <TemplateCard tpl={tpl} onPress={() => onTemplate(tpl)} />
              </View>
            ))}
          </ScrollView>
        ) : (
          <ResponsiveGrid
            data={PROFESSIONAL_TEMPLATES}
            minItemWidth={220}
            maxColumns={4}
            keyExtractor={(t) => t.id}
            renderItem={(tpl) => <TemplateCard tpl={tpl} onPress={() => onTemplate(tpl)} />}
          />
        )}
      </View>

      {/* Recent */}
      <View style={{ gap: SPACE.md }}>
        <SectionHeader title="Recent files" actionLabel="See all" onAction={onSeeAllFiles} />
        <Card padding={0} style={{ overflow: 'hidden' }}>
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
        </Card>
      </View>
    </View>
  );
};

const TemplateCard: React.FC<{ tpl: DocumentTemplateSpec; onPress: () => void }> = ({ tpl, onPress }) => {
  const theme = useTheme();
  const palette = NATIVE_FORMAT_PALETTE[tpl.category];
  return (
    <Card onPress={onPress} padding={0} style={{ overflow: 'hidden' }} accessibilityLabel={tpl.title}>
      {/* Mini page preview */}
      <View style={{ height: 112, backgroundColor: palette.tintBg, padding: 16, justifyContent: 'flex-end' }}>
        <View
          style={{
            backgroundColor: theme.isDark ? 'rgba(255,255,255,0.92)' : '#FFFFFF',
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
            height: 74,
            padding: 10,
            gap: 6,
            marginBottom: -16,
          }}
        >
          <View style={{ width: '55%', height: 6, borderRadius: 3, backgroundColor: palette.solidHex }} />
          <View style={{ width: '85%', height: 4, borderRadius: 2, backgroundColor: '#D9DCE5' }} />
          <View style={{ width: '70%', height: 4, borderRadius: 2, backgroundColor: '#D9DCE5' }} />
          <View style={{ width: '78%', height: 4, borderRadius: 2, backgroundColor: '#D9DCE5' }} />
        </View>
      </View>
      <View style={{ padding: 14, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 6,
              backgroundColor: palette.tintBg,
            }}
          >
            <Text style={{ fontSize: 10.5, fontWeight: '800', color: formatInk(tpl.category, theme) }}>
              {tpl.badge}
            </Text>
          </View>
        </View>
        <Text numberOfLines={1} style={[TYPE.subhead, { color: theme.text, fontSize: 14.5 }]}>
          {tpl.title}
        </Text>
        <Text numberOfLines={2} style={[TYPE.caption, { color: theme.muted }]}>
          {tpl.desc}
        </Text>
      </View>
    </Card>
  );
};
