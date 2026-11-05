import React, { useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { FileCategory, UniversalFileItem } from './src/core/file-types';
import { SAMPLE_WORKSPACE_FILES } from './src/core/sample-files';
import { parsePickedMobileAsset } from './src/core/native-parser';
import {
  CONVERTIBLE_TARGETS,
  ConvertibleTargetFormat,
  convertUniversalFile,
  exportAndShareConvertedFile,
} from './src/core/format-converter';
import { DARK_SLATE_THEME, DAYLIGHT_PAPER_THEME } from './src/theme/theme';
import { FormatEmblem } from './src/components/icons/FormatEmblem';
import { PreloaderSplash } from './src/components/layout/PreloaderSplash';
import { BottomTabBar, NavTabId } from './src/components/layout/BottomTabBar';
import { UniversalViewerStage } from './src/components/engines/UniversalViewerStage';

export default function App() {
  const { width: windowWidth } = useWindowDimensions();
  const isTabletOrDesktop = windowWidth >= 768;

  const [files, setFiles] = useState<UniversalFileItem[]>(SAMPLE_WORKSPACE_FILES);
  const [activeTab, setActiveTab] = useState<NavTabId>('home');
  const [activeFile, setActiveFile] = useState<UniversalFileItem>(SAMPLE_WORKSPACE_FILES[0]);
  const [converterSourceFile, setConverterSourceFile] = useState<UniversalFileItem>(
    SAMPLE_WORKSPACE_FILES[0]
  );
  const [categoryFilter, setCategoryFilter] = useState<FileCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDark, setIsDark] = useState(true);
  const [showPreloader, setShowPreloader] = useState(true);
  const [canvaUrlInput, setCanvaUrlInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const fadeSlideAnim = useRef(new Animated.Value(1)).current;
  const theme = isDark ? DARK_SLATE_THEME : DAYLIGHT_PAPER_THEME;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const animateScreenTransition = () => {
    fadeSlideAnim.setValue(0);
    Animated.timing(fadeSlideAnim, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const switchTab = (tab: NavTabId) => {
    setActiveTab(tab);
    animateScreenTransition();
  };

  const openFileInViewer = (item: UniversalFileItem) => {
    setActiveFile(item);
    setConverterSourceFile(item);
    setActiveTab('viewer');
    animateScreenTransition();
  };

  const handlePickNativeFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const parsedItem = await parsePickedMobileAsset({
        name: asset.name,
        size: asset.size,
        uri: asset.uri,
        mimeType: asset.mimeType,
      });

      setFiles((prev) => [parsedItem, ...prev]);
      openFileInViewer(parsedItem);
      showToast(`Opened ${parsedItem.name} in ${parsedItem.openLatencyMs}ms`);
    } catch {
      showToast('Could not read file stream');
    }
  };

  // Bidirectional Format Conversion (PDF <-> DOCX <-> PPTX <-> XLSX)
  const handleConvertFormat = (
    sourceFile: UniversalFileItem,
    targetFormat: ConvertibleTargetFormat
  ) => {
    const convertedItem = convertUniversalFile(sourceFile, targetFormat);
    setFiles((prev) => [convertedItem, ...prev]);
    openFileInViewer(convertedItem);
    showToast(
      `Converted ${sourceFile.extension} → ${convertedItem.extension} (${convertedItem.openLatencyMs}ms)`
    );
  };

  const handleMountCanvaUrl = () => {
    if (!canvaUrlInput.trim()) return;
    const clean = canvaUrlInput.replace(/^https?:\/\//i, '').slice(0, 22);
    const newCanva: UniversalFileItem = {
      id: `canva-${Date.now()}`,
      name: `Canva_Artboard_${clean.replace(/[^a-zA-Z0-9]/g, '_')}.canva`,
      extension: 'CANVA',
      category: 'canva',
      sizeFormatted: '9.20 MB',
      sizeBytes: 9646899,
      updatedAt: 'Just now',
      source: 'Canva Connect',
      starred: true,
      openLatencyMs: 44,
      subtitle: 'Synced via Canva Connect • 4 Vector Layers',
      canvaData: {
        artboardTitle: `Synced Canva Artboard (${clean})`,
        dimensions: '1080 × 1350 px (Portrait Social Canvas)',
        canvaUrl: canvaUrlInput,
        brandColors: ['#00C4CC', '#7D2AE8', '#2563EB', '#10B981', '#F43F5E'],
        headline: 'Synced Canva Cloud Artboard',
        subheadline: `Live artboard mounted from ${canvaUrlInput}`,
        ctaText: 'Export High-DPI PNG / PDF',
        layers: [
          {
            id: 'layer-1',
            name: 'Headline Display Layer',
            type: 'text',
            detail: 'Canva Sans ExtraBold • 68pt',
            colorHex: '#FFFFFF',
            visible: true,
          },
          {
            id: 'layer-2',
            name: 'Subheadline Copy Block',
            type: 'text',
            detail: 'Canva Sans Regular • 28pt',
            colorHex: '#00C4CC',
            visible: true,
          },
          {
            id: 'layer-3',
            name: 'Aurora Gradient Vector Mesh',
            type: 'vector',
            detail: 'GPU Vector Shader',
            colorHex: '#7D2AE8',
            visible: true,
          },
          {
            id: 'layer-4',
            name: 'Interactive CTA Pill',
            type: 'shape',
            detail: 'Rounded Vector Button',
            colorHex: '#2563EB',
            visible: true,
          },
        ],
      },
    };
    setFiles((prev) => [newCanva, ...prev]);
    setCanvaUrlInput('');
    openFileInViewer(newCanva);
    showToast('Mounted Canva Artboard in 44ms');
  };

  if (showPreloader) {
    return (
      <PreloaderSplash
        visible={showPreloader}
        onComplete={() => setShowPreloader(false)}
      />
    );
  }

  const filteredFiles = files.filter((f) => {
    const matchCat = categoryFilter === 'all' || f.category === categoryFilter;
    const matchQuery =
      !searchQuery.trim() ||
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.extension.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.subtitle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQuery;
  });

  const renderMainContent = () => {
    if (activeTab === 'viewer') {
      return (
        <UniversalViewerStage
          file={activeFile}
          theme={theme}
          onBack={() => switchTab('home')}
          onConvertFormat={handleConvertFormat}
          onShowToast={showToast}
        />
      );
    }

    // =========================================================================
    // TAB 1: SPACIOUS, CLEAN HOME WORKSPACE
    // =========================================================================
    if (activeTab === 'home') {
      return (
        <View style={styles.sectionStack}>
          {/* 1. Spacious Top Header Bar */}
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <View style={styles.brandLogoBox}>
                <Image
                  source={require('./assets/icon.png')}
                  style={styles.brandLogoImg}
                />
              </View>
              <View>
                <View style={styles.rowCenter}>
                  <View style={styles.liveDot} />
                  <Text style={styles.brandKicker}>FOLIO UNIVERSAL SUITE</Text>
                </View>
                <Text style={[styles.screenTitle, { color: theme.text }]}>
                  Workspace
                </Text>
              </View>
            </View>

            <View style={styles.rowCenter}>
              <TouchableOpacity
                onPress={() => setShowPreloader(true)}
                activeOpacity={0.75}
                style={[
                  styles.iconCircleBtn,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Feather name="refresh-cw" size={16} color="#38BDF8" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsDark((d) => !d)}
                activeOpacity={0.75}
                style={[
                  styles.iconCircleBtn,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    marginLeft: 10,
                  },
                ]}
              >
                <Feather
                  name={isDark ? 'sun' : 'moon'}
                  size={16}
                  color={isDark ? '#FBBF24' : '#334155'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* 2. Hero Action Card: Open Any File + CamScanner & Converter */}
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: isDark ? '#111A2E' : '#EFF6FF',
                borderColor: isDark ? '#1E3A8A' : '#BFDBFE',
              },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <View style={styles.heroBadge}>
                  <MaterialCommunityIcons
                    name="lightning-bolt"
                    size={13}
                    color="#38BDF8"
                  />
                  <Text style={styles.heroBadgeText}>
                    ZERO-LAG STREAM • CAMSCANNER HD
                  </Text>
                </View>
                <Text style={[styles.heroTitle, { color: theme.text }]}>
                  Open & Convert Any File Instantly
                </Text>
                <Text style={[styles.heroSubtitle, { color: theme.subtext }]}>
                  Word, Excel, PowerPoint, CamScanner PDF, Canva & Archives — with 1-tap format conversion.
                </Text>
              </View>
            </View>

            <View style={[styles.heroActionsRow, { marginTop: 18 }]}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handlePickNativeFile}
                style={styles.heroPrimaryBtn}
              >
                <Feather name="upload" size={16} color="#FFFFFF" />
                <Text style={styles.heroPrimaryBtnText}>
                  Open File from Phone
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => switchTab('tools')}
                style={[
                  styles.heroSecondaryBtn,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Feather name="repeat" size={15} color="#3B82F6" />
                <Text style={[styles.heroSecondaryBtnText, { color: theme.text }]}>
                  Converter
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 3. Clean Omnibox Search Bar */}
          <View
            style={[
              styles.searchBar,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Feather
              name="search"
              size={17}
              color="#3B82F6"
              style={{ marginRight: 10 }}
            />
            <TextInput
              value={searchQuery}
              onChangeText={(txt) => {
                setSearchQuery(txt);
                if (txt.trim()) {
                  setActiveTab('files');
                }
              }}
              placeholder="Search Word, PDF Scan, Excel, PPTX, Canva..."
              placeholderTextColor={theme.subtext}
              style={[styles.searchInput, { color: theme.text }]}
            />
            <View style={styles.formatCountBadge}>
              <Text style={styles.formatCountText}>50+ Types</Text>
            </View>
          </View>

          {/* 4. Smooth Horizontal Format Engine Carousel (Never Cramped) */}
          <View>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={[styles.sectionLabel, { color: theme.subtext }]}>
                FORMAT ENGINES
              </Text>
              <TouchableOpacity onPress={() => switchTab('files')}>
                <Text style={{ color: '#3B82F6', fontSize: 13, fontWeight: '700' }}>
                  See All ({files.length})
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalFormatScroll}
            >
              {(
                [
                  {
                    cat: 'pdf',
                    title: 'PDF Scanner',
                    sub: 'CamScanner HD',
                    id: 'doc-pdf-termsheet',
                  },
                  {
                    cat: 'word',
                    title: 'MS Word',
                    sub: '.docx / Reflow',
                    id: 'doc-word-q4',
                  },
                  {
                    cat: 'excel',
                    title: 'MS Excel',
                    sub: '.xlsx / Formulas',
                    id: 'doc-excel-arr',
                  },
                  {
                    cat: 'pptx',
                    title: 'PowerPoint',
                    sub: '16:9 Slides',
                    id: 'doc-pptx-keynote',
                  },
                  {
                    cat: 'canva',
                    title: 'Canva Studio',
                    sub: 'Vector Layers',
                    id: 'doc-canva-brand',
                  },
                  {
                    cat: 'archive',
                    title: 'ZIP & Code',
                    sub: 'Archive Stream',
                    id: 'doc-zip-bundle',
                  },
                ] as const
              ).map((item) => {
                const target =
                  files.find((f) => f.id === item.id) ||
                  files.find((f) => f.category === item.cat) ||
                  files[0];
                return (
                  <TouchableOpacity
                    key={item.cat}
                    activeOpacity={0.8}
                    onPress={() => openFileInViewer(target)}
                    style={[
                      styles.formatCarouselCard,
                      { backgroundColor: theme.card, borderColor: theme.border },
                    ]}
                  >
                    <FormatEmblem category={item.cat} size="md" />
                    <Text
                      style={{
                        color: theme.text,
                        fontWeight: '800',
                        fontSize: 14,
                        marginTop: 12,
                      }}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={{
                        color: theme.subtext,
                        fontSize: 11.5,
                        marginTop: 3,
                      }}
                    >
                      {item.sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* 5. Recent Documents with 1-Tap Quick Convert Action */}
          <View>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={[styles.sectionLabel, { color: theme.subtext }]}>
                RECENT DOCUMENTS
              </Text>
              <Text style={{ color: '#10B981', fontSize: 11.5, fontWeight: '700' }}>
                ● Instant Stream Ready
              </Text>
            </View>

            <View
              style={
                isTabletOrDesktop ? styles.responsiveTwoColGrid : styles.singleColList
              }
            >
              {files.map((item) => {
                const nextQuickTarget: ConvertibleTargetFormat =
                  item.category === 'pdf'
                    ? 'word'
                    : item.category === 'word'
                    ? 'pdf'
                    : item.category === 'pptx'
                    ? 'pdf'
                    : 'pdf';
                const quickLabel =
                  item.category === 'pdf'
                    ? '→ DOCX'
                    : item.category === 'word'
                    ? '→ PDF'
                    : '→ PDF';

                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.8}
                    onPress={() => openFileInViewer(item)}
                    style={[
                      styles.fileCard,
                      isTabletOrDesktop && styles.fileCardTabletWidth,
                      { backgroundColor: theme.card, borderColor: theme.border },
                    ]}
                  >
                    <FormatEmblem
                      category={item.category}
                      extension={item.extension}
                      size="md"
                    />
                    <View style={{ flex: 1, marginLeft: 14, marginRight: 8 }}>
                      <Text
                        numberOfLines={1}
                        style={[styles.fileTitle, { color: theme.text }]}
                      >
                        {item.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.subtext,
                          fontSize: 12,
                          marginTop: 3,
                        }}
                      >
                        {item.subtitle}
                      </Text>
                      <View style={[styles.rowCenter, { marginTop: 6 }]}>
                        <Text
                          style={{
                            color: '#10B981',
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          {item.openLatencyMs}ms
                        </Text>
                        <Text style={{ color: theme.subtext, fontSize: 11 }}>
                          {' '}
                          • {item.sizeFormatted}
                        </Text>
                      </View>
                    </View>

                    {/* Quick 1-Tap Convert Pill on every File Card */}
                    <TouchableOpacity
                      onPress={() => handleConvertFormat(item, nextQuickTarget)}
                      style={[
                        styles.quickConvertPill,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Feather name="repeat" size={11} color="#38BDF8" />
                      <Text style={styles.quickConvertPillText}>{quickLabel}</Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      );
    }

    // =========================================================================
    // TAB 2: UNIVERSAL FILE BROWSER
    // =========================================================================
    if (activeTab === 'files') {
      const pills: { id: FileCategory | 'all'; label: string }[] = [
        { id: 'all', label: `All (${files.length})` },
        { id: 'pdf', label: 'PDF Scans' },
        { id: 'word', label: 'Word' },
        { id: 'excel', label: 'Excel' },
        { id: 'pptx', label: 'Slides' },
        { id: 'canva', label: 'Canva' },
        { id: 'archive', label: 'ZIP' },
      ];

      return (
        <View style={styles.sectionStack}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.screenTitle, { color: theme.text }]}>
                Universal Files
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 13, marginTop: 2 }}>
                Browse, search, or convert any document on your device
              </Text>
            </View>
            <TouchableOpacity
              onPress={handlePickNativeFile}
              style={[styles.primaryBtnSmall, styles.rowCenter]}
            >
              <Feather name="plus" size={15} color="#FFFFFF" />
              <Text style={styles.primaryBtnSmallText}>Import</Text>
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.searchBar,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Feather
              name="search"
              size={17}
              color="#3B82F6"
              style={{ marginRight: 10 }}
            />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Filter by filename or extension..."
              placeholderTextColor={theme.subtext}
              style={[styles.searchInput, { color: theme.text }]}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.rowCenter}>
              {pills.map((p) => {
                const active = categoryFilter === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setCategoryFilter(p.id)}
                    style={[
                      styles.filterPillBtn,
                      {
                        backgroundColor: active ? '#2563EB' : theme.card,
                        borderColor: active ? '#2563EB' : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : theme.text,
                        fontSize: 12.5,
                        fontWeight: '700',
                      }}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View
            style={
              isTabletOrDesktop ? styles.responsiveTwoColGrid : styles.singleColList
            }
          >
            {filteredFiles.map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => openFileInViewer(item)}
                style={[
                  styles.fileCard,
                  isTabletOrDesktop && styles.fileCardTabletWidth,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <FormatEmblem
                  category={item.category}
                  extension={item.extension}
                  size="md"
                />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text
                    numberOfLines={1}
                    style={[styles.fileTitle, { color: theme.text }]}
                  >
                    {item.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ color: theme.subtext, fontSize: 12, marginTop: 3 }}
                  >
                    {item.subtitle}
                  </Text>
                </View>
                <Text
                  style={{
                    color: theme.subtext,
                    fontSize: 11.5,
                    fontWeight: '600',
                  }}
                >
                  {item.sizeFormatted}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      );
    }

    // =========================================================================
    // TAB 4: UNIVERSAL FORMAT CONVERTER STUDIO & CAMSCANNER TOOLS
    // =========================================================================
    if (activeTab === 'tools') {
      return (
        <View style={styles.sectionStack}>
          <View>
            <Text style={[styles.screenTitle, { color: theme.text }]}>
              Converter & Scanner Studio
            </Text>
            <Text style={{ color: theme.subtext, fontSize: 13, marginTop: 2 }}>
              Convert between PDF, Word (.docx), PowerPoint (.pptx), and Excel (.xlsx) in &lt;35ms
            </Text>
          </View>

          {/* Step 1: Select Source File for Conversion */}
          <View
            style={[
              styles.studioCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={[styles.sectionLabel, { color: '#38BDF8' }]}>
                STEP 1 • SELECT SOURCE FILE
              </Text>
              <TouchableOpacity onPress={handlePickNativeFile}>
                <Text style={{ color: '#3B82F6', fontSize: 12, fontWeight: '700' }}>
                  + Pick from Phone
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.rowCenter}>
                {files.map((f) => {
                  const isSelected = converterSourceFile.id === f.id;
                  return (
                    <TouchableOpacity
                      key={f.id}
                      onPress={() => setConverterSourceFile(f)}
                      style={[
                        styles.sourceSelectChip,
                        {
                          backgroundColor: isSelected
                            ? 'rgba(37, 99, 235, 0.16)'
                            : theme.cardAlt,
                          borderColor: isSelected ? '#3B82F6' : theme.border,
                        },
                      ]}
                    >
                      <FormatEmblem
                        category={f.category}
                        extension={f.extension}
                        size="sm"
                      />
                      <View style={{ marginLeft: 10, maxWidth: 150 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: theme.text,
                            fontSize: 12.5,
                            fontWeight: '700',
                          }}
                        >
                          {f.name}
                        </Text>
                        <Text style={{ color: theme.subtext, fontSize: 11 }}>
                          {f.extension} • {f.sizeFormatted}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Step 2: Choose Target Output Format (PDF / DOCX / PPTX / XLSX) */}
          <View
            style={[
              styles.studioCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text
              style={[
                styles.sectionLabel,
                { color: '#10B981', marginBottom: 12 },
              ]}
            >
              STEP 2 • TAP TARGET FORMAT TO CONVERT "{converterSourceFile.name}"
            </Text>

            <View style={styles.converterTargetGrid}>
              {CONVERTIBLE_TARGETS.map((target) => (
                <TouchableOpacity
                  key={target.format}
                  activeOpacity={0.8}
                  onPress={() =>
                    handleConvertFormat(converterSourceFile, target.format)
                  }
                  style={[
                    styles.converterTargetCard,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor: target.color,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <FormatEmblem
                      category={target.format}
                      extension={target.ext}
                      size="sm"
                    />
                    <View
                      style={[
                        styles.targetArrowBadge,
                        { backgroundColor: target.bgTint },
                      ]}
                    >
                      <Text
                        style={{
                          color: target.color,
                          fontSize: 11,
                          fontWeight: '800',
                        }}
                      >
                        {converterSourceFile.extension} → {target.ext}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={{
                      color: theme.text,
                      fontSize: 14,
                      fontWeight: '800',
                      marginTop: 12,
                    }}
                  >
                    Convert to {target.label}
                  </Text>
                  <Text
                    style={{
                      color: theme.subtext,
                      fontSize: 11.5,
                      marginTop: 3,
                      lineHeight: 16,
                    }}
                  >
                    {target.desc}
                  </Text>

                  <View style={[styles.rowBetween, { marginTop: 12 }]}>
                    <TouchableOpacity
                      onPress={() =>
                        handleConvertFormat(converterSourceFile, target.format)
                      }
                      style={[
                        styles.targetActionBtn,
                        {
                          backgroundColor: target.bgTint,
                          borderColor: target.color,
                        },
                      ]}
                    >
                      <Feather name="eye" size={12} color={target.color} />
                      <Text
                        style={[
                          styles.targetActionText,
                          { color: target.color },
                        ]}
                      >
                        Convert & Open
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={async () => {
                        showToast(`Exporting ${target.ext}...`);
                        const converted = convertUniversalFile(
                          converterSourceFile,
                          target.format
                        );
                        setFiles((prev) => [converted, ...prev]);
                        const res = await exportAndShareConvertedFile(
                          converted,
                          target.format
                        );
                        showToast(res.message);
                      }}
                      style={[
                        styles.targetActionBtn,
                        {
                          backgroundColor: 'rgba(255, 255, 255, 0.08)',
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Feather name="share-2" size={12} color="#FFFFFF" />
                      <Text
                        style={[
                          styles.targetActionText,
                          { color: theme.text },
                        ]}
                      >
                        Share
                      </Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* CamScanner HD PDF Scanner Quick Launch */}
          <TouchableOpacity
            onPress={() => {
              const pdfDoc = files.find((f) => f.category === 'pdf') || files[2];
              openFileInViewer(pdfDoc);
            }}
            style={[
              styles.studioCard,
              styles.rowBetween,
              {
                backgroundColor: theme.card,
                borderColor: 'rgba(16, 185, 129, 0.45)',
              },
            ]}
          >
            <View style={styles.rowCenterFlex}>
              <View style={styles.scannerIconBox}>
                <MaterialCommunityIcons
                  name="line-scan"
                  size={22}
                  color="#10B981"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ color: theme.text, fontWeight: '800', fontSize: 14 }}>
                  CamScanner Pro HD View & OCR
                </Text>
                <Text style={{ color: theme.subtext, fontSize: 12, marginTop: 3 }}>
                  Magic Color filter, auto-crop guides, OCR text extraction & SHA-256 e-Sign
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={20} color="#10B981" />
          </TouchableOpacity>

          {/* Canva Connect URL Importer */}
          <View
            style={[
              styles.studioCard,
              {
                backgroundColor: theme.card,
                borderColor: 'rgba(6, 182, 212, 0.45)',
              },
            ]}
          >
            <View style={styles.rowCenter}>
              <Feather name="layers" size={15} color="#22D3EE" />
              <Text
                style={{
                  color: '#22D3EE',
                  fontWeight: '700',
                  fontSize: 13.5,
                  marginLeft: 6,
                }}
              >
                Canva Connect Artboard Importer
              </Text>
            </View>
            <Text style={{ color: theme.subtext, fontSize: 12, marginTop: 4 }}>
              Paste a Canva design URL or campaign title to mount its vector layer tree:
            </Text>
            <View style={[styles.rowCenter, { marginTop: 12 }]}>
              <TextInput
                value={canvaUrlInput}
                onChangeText={setCanvaUrlInput}
                placeholder="https://www.canva.com/design/DAF..."
                placeholderTextColor={theme.subtext}
                style={[
                  styles.textInputField,
                  {
                    flex: 1,
                    color: theme.text,
                    borderColor: theme.border,
                    backgroundColor: theme.cardAlt,
                  },
                ]}
              />
              <TouchableOpacity
                onPress={handleMountCanvaUrl}
                style={[
                  styles.primaryBtnSmall,
                  { marginLeft: 10, backgroundColor: '#00C4CC' },
                ]}
              >
                <Text style={styles.primaryBtnSmallText}>Mount</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    }

    // =========================================================================
    // TAB 5: CONNECTED CLOUD & DEVICE SOURCES
    // =========================================================================
    return (
      <View style={styles.sectionStack}>
        <View>
          <Text style={[styles.screenTitle, { color: theme.text }]}>
            Connected Storage
          </Text>
          <Text style={{ color: theme.subtext, fontSize: 13, marginTop: 2 }}>
            Zero-copy streaming across local phone storage and cloud drives
          </Text>
        </View>

        {[
          {
            name: 'Local Mobile Storage (DocumentPicker)',
            desc: 'Direct OS file descriptor streaming • Offline Ready',
            status: 'Active',
            color: '#10B981',
            icon: 'smartphone' as const,
          },
          {
            name: 'CamScanner HD & OCR Pipeline',
            desc: 'Magic Color raster enhancement & instant PDF ↔ DOCX/PPTX/XLSX',
            status: 'Ready',
            color: '#34D399',
            icon: 'Aperture' as const,
          },
          {
            name: 'Canva Connect Workspace',
            desc: 'Vector artboards, SVG nodes & Brand Kit palettes synced',
            status: 'Connected',
            color: '#22D3EE',
            icon: 'layers' as const,
          },
          {
            name: 'Microsoft OneDrive / Office 365',
            desc: 'Direct OpenXML (.docx, .xlsx, .pptx) streaming',
            status: 'Connected',
            color: '#60A5FA',
            icon: 'cloud' as const,
          },
          {
            name: 'Google Drive & Workspace',
            desc: 'PDF contracts, Sheets & Slides instant hydration',
            status: 'Connected',
            color: '#FBBF24',
            icon: 'hard-drive' as const,
          },
        ].map((src) => (
          <View
            key={src.name}
            style={[
              styles.studioCard,
              styles.rowBetween,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 14 }}>
                {src.name}
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 12, marginTop: 4 }}>
                {src.desc}
              </Text>
            </View>
            <Text style={{ color: src.color, fontSize: 12, fontWeight: '800' }}>
              ● {src.status}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {toastMsg && (
        <View style={styles.toastBanner}>
          <Feather name="check-circle" size={15} color="#FFFFFF" />
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollViewport}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: isTabletOrDesktop ? 28 : 18 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: fadeSlideAnim,
            transform: [
              {
                translateY: fadeSlideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 0],
                }),
              },
            ],
          }}
        >
          {renderMainContent()}
        </Animated.View>
      </ScrollView>

      <BottomTabBar
        activeTab={activeTab}
        onSelectTab={switchTab}
        theme={theme}
        activeFileBadge={activeFile.extension}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
  },
  scrollViewport: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 36,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  sectionStack: {
    gap: 20,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowCenterFlex: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 7,
  },
  brandKicker: {
    color: '#3B82F6',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  iconCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 10,
  },
  heroBadgeText: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 5,
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  heroActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 15,
    gap: 8,
  },
  heroPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  heroSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 15,
    gap: 6,
  },
  heroSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtnSmall: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 13,
    gap: 6,
  },
  primaryBtnSmallText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    padding: 0,
  },
  formatCountBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  formatCountText: {
    color: '#60A5FA',
    fontSize: 11,
    fontWeight: '700',
  },
  horizontalFormatScroll: {
    paddingRight: 8,
    gap: 12,
  },
  formatCarouselCard: {
    width: 138,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
  },
  singleColList: {
    gap: 12,
  },
  responsiveTwoColGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
  },
  fileCardTabletWidth: {
    width: '48.8%',
  },
  fileTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  quickConvertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 11,
    gap: 4,
  },
  quickConvertPillText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '800',
  },
  filterPillBtn: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
    marginRight: 8,
  },
  studioCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
  },
  sourceSelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 12,
    marginRight: 10,
  },
  converterTargetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  converterTargetCard: {
    width: '48.5%',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  targetArrowBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  scannerIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInputField: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
  },
  toastBanner: {
    position: 'absolute',
    top: 52,
    alignSelf: 'center',
    zIndex: 99,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 99,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  targetActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  targetActionText: {
    fontSize: 10.5,
    fontWeight: '700',
    marginLeft: 4,
  },
  brandLogoBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    overflow: 'hidden',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.45)',
  },
  brandLogoImg: {
    width: '100%',
    height: '100%',
  },
});
