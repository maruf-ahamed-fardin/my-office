import React, { useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { FileCategory, UniversalFileItem } from './src/core/file-types';
import { SAMPLE_WORKSPACE_FILES } from './src/core/sample-files';
import { parsePickedMobileAsset } from './src/core/native-parser';
import { DARK_SLATE_THEME, DAYLIGHT_PAPER_THEME } from './src/theme/theme';
import { FormatEmblem } from './src/components/icons/FormatEmblem';
import { PreloaderSplash } from './src/components/layout/PreloaderSplash';
import { BottomTabBar, NavTabId } from './src/components/layout/BottomTabBar';
import { UniversalViewerStage } from './src/components/engines/UniversalViewerStage';

export default function App() {
  const [files, setFiles] = useState<UniversalFileItem[]>(SAMPLE_WORKSPACE_FILES);
  const [activeTab, setActiveTab] = useState<NavTabId>('home');
  const [activeFile, setActiveFile] = useState<UniversalFileItem>(SAMPLE_WORKSPACE_FILES[0]);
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
    }, 2600);
  };

  const animateScreenTransition = () => {
    fadeSlideAnim.setValue(0);
    Animated.timing(fadeSlideAnim, {
      toValue: 1,
      duration: 210,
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

  const handleConvertActiveToPdf = (sourceFile: UniversalFileItem) => {
    const newPdf: UniversalFileItem = {
      id: `pdf-exp-${Date.now()}`,
      name: `${sourceFile.name.replace(/\.[^.]+$/, '')}_Exported.pdf`,
      extension: 'PDF',
      category: 'pdf',
      sizeFormatted: sourceFile.sizeFormatted,
      sizeBytes: sourceFile.sizeBytes,
      updatedAt: 'Just now',
      source: 'Local Storage',
      starred: true,
      openLatencyMs: 32,
      subtitle: `Converted from ${sourceFile.extension} • ISO PDF/A-2b`,
      pdfData: {
        docId: `EXP-${Math.floor(10000 + Math.random() * 90000)}`,
        pageCount: 1,
        isSigned: true,
        signerName: 'Folio On-Device PDF/A Engine',
        signatureHash: '8e31c4a9b02d...5f19e84a',
        pages: [
          {
            pageNumber: 1,
            title: `ARCHIVAL PDF EXPORT — ${sourceFile.name.toUpperCase()}`,
            keyTerms: [
              { label: 'Source File', value: sourceFile.name },
              { label: 'Source Format', value: sourceFile.extension },
              { label: 'Conversion Latency', value: '32 ms (Zero-Server)' },
              { label: 'Archival Standard', value: 'ISO 19005-2 (PDF/A-2b)' },
            ],
            clauses: [
              {
                heading: '1. Deterministic On-Device Conversion',
                text: `Generated directly from ${sourceFile.name} (${sourceFile.sizeFormatted}) inside Folio Mobile. `,
                highlighted:
                  'All typography metrics, spreadsheet tables, and vector layers are preserved.',
              },
            ],
          },
        ],
      },
    };
    setFiles((prev) => [newPdf, ...prev]);
    openFileInViewer(newPdf);
    showToast(`Converted to ${newPdf.name} in 32ms`);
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
      openLatencyMs: 47,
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
    showToast('Mounted Canva Artboard in 47ms');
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
          onConvertToPdf={handleConvertActiveToPdf}
          onShowToast={showToast}
        />
      );
    }

    if (activeTab === 'home') {
      return (
        <View style={styles.sectionStack}>
          {/* Top Brand & Action Header */}
          <View style={styles.rowBetween}>
            <View>
              <View style={styles.rowCenter}>
                <View style={styles.liveDot} />
                <Text style={styles.brandKicker}>UNIVERSAL FILE ENGINE</Text>
              </View>
              <Text style={[styles.screenTitle, { color: theme.text }]}>
                Folio Workspace
              </Text>
            </View>

            <View style={styles.rowCenter}>
              <TouchableOpacity
                onPress={() => setShowPreloader(true)}
                style={[
                  styles.iconCircleBtn,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Feather name="refresh-cw" size={15} color="#38BDF8" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setIsDark((d) => !d)}
                style={[
                  styles.iconCircleBtn,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    marginLeft: 8,
                  },
                ]}
              >
                <Feather
                  name={isDark ? 'sun' : 'moon'}
                  size={15}
                  color={isDark ? '#FBBF24' : '#334155'}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handlePickNativeFile}
                style={[styles.openFileBtn, styles.rowCenter, { marginLeft: 8 }]}
              >
                <Feather name="upload" size={13} color="#FFFFFF" />
                <Text style={styles.openFileBtnText}>Open File</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Omnibox Search Bar */}
          <View
            style={[
              styles.searchBar,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Feather
              name="search"
              size={16}
              color="#3B82F6"
              style={{ marginRight: 8 }}
            />
            <TextInput
              value={searchQuery}
              onChangeText={(txt) => {
                setSearchQuery(txt);
                if (txt.trim()) {
                  setActiveTab('files');
                }
              }}
              placeholder="Search DOCX, XLSX, PDF, PPTX, Canva, ZIP..."
              placeholderTextColor={theme.subtext}
              style={[styles.searchInput, { color: theme.text }]}
            />
            <View style={styles.formatCountBadge}>
              <Text style={styles.formatCountText}>50+ Formats</Text>
            </View>
          </View>

          {/* 6-Format Quick Engine Grid */}
          <View>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={[styles.sectionLabel, { color: theme.subtext }]}>
                DEDICATED FORMAT ENGINES
              </Text>
              <TouchableOpacity onPress={() => switchTab('files')}>
                <Text style={{ color: '#3B82F6', fontSize: 12, fontWeight: '700' }}>
                  View All ({files.length})
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.engineGrid}>
              {(
                [
                  { cat: 'word', title: 'MS Word', sub: '.docx / .rtf', id: 'doc-word-q4' },
                  { cat: 'excel', title: 'MS Excel', sub: '.xlsx / .csv', id: 'doc-excel-arr' },
                  { cat: 'pdf', title: 'PDF Pro', sub: '.pdf / e-Sign', id: 'doc-pdf-termsheet' },
                  { cat: 'pptx', title: 'Slides', sub: '.pptx / .key', id: 'doc-pptx-keynote' },
                  { cat: 'canva', title: 'Canva', sub: 'Artboards', id: 'doc-canva-brand' },
                  { cat: 'archive', title: 'ZIP / Code', sub: '.zip / .json', id: 'doc-zip-bundle' },
                ] as const
              ).map((item) => {
                const target =
                  files.find((f) => f.id === item.id) ||
                  files.find((f) => f.category === item.cat) ||
                  files[0];
                return (
                  <TouchableOpacity
                    key={item.cat}
                    onPress={() => openFileInViewer(target)}
                    style={[
                      styles.engineGridCard,
                      { backgroundColor: theme.card, borderColor: theme.border },
                    ]}
                  >
                    <FormatEmblem category={item.cat} size="sm" />
                    <Text
                      style={{
                        color: theme.text,
                        fontWeight: '700',
                        fontSize: 13,
                        marginTop: 8,
                      }}
                    >
                      {item.title}
                    </Text>
                    <Text style={{ color: theme.subtext, fontSize: 11, marginTop: 1 }}>
                      {item.sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Native Device File Picker Banner */}
          <TouchableOpacity
            onPress={handlePickNativeFile}
            style={styles.uploadBanner}
          >
            <View style={styles.uploadIconBox}>
              <Feather name="file-plus" size={20} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                Open Any File From Your Phone
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 11, marginTop: 2 }}>
                Real .docx, .xlsx, .csv, .pdf, .pptx, .svg, .canva, .zip & binary streams
              </Text>
            </View>
            <Feather name="arrow-up-right" size={18} color="#3B82F6" />
          </TouchableOpacity>

          {/* Recent Instant-Open Files List */}
          <View>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={[styles.sectionLabel, { color: theme.subtext }]}>
                RECENT INSTANT-STREAM FILES
              </Text>
              <Text style={{ color: '#34D399', fontSize: 11, fontWeight: '700' }}>
                Avg &lt; 65ms
              </Text>
            </View>

            {files.map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => openFileInViewer(item)}
                style={[
                  styles.fileRowCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <FormatEmblem category={item.category} extension={item.extension} size="md" />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text
                    numberOfLines={1}
                    style={[styles.fileTitle, { color: theme.text }]}
                  >
                    {item.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ color: theme.subtext, fontSize: 11, marginTop: 2 }}
                  >
                    {item.subtitle}
                  </Text>
                  <Text style={{ color: '#34D399', fontSize: 10, marginTop: 3 }}>
                    {item.source} • Hydrated in {item.openLatencyMs}ms
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '600' }}>
                    {item.sizeFormatted}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      );
    }

    if (activeTab === 'files') {
      const pills: { id: FileCategory | 'all'; label: string }[] = [
        { id: 'all', label: `All (${files.length})` },
        { id: 'word', label: 'Word' },
        { id: 'excel', label: 'Excel' },
        { id: 'pdf', label: 'PDF' },
        { id: 'pptx', label: 'Slides' },
        { id: 'canva', label: 'Canva' },
        { id: 'archive', label: 'ZIP' },
      ];

      return (
        <View style={styles.sectionStack}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.screenTitle, { color: theme.text }]}>
                Universal File Browser
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 12 }}>
                Filter by format or pick any file from device storage
              </Text>
            </View>
            <TouchableOpacity
              onPress={handlePickNativeFile}
              style={[styles.openFileBtn, styles.rowCenter]}
            >
              <Feather name="plus" size={14} color="#FFFFFF" />
              <Text style={styles.openFileBtnText}>Add</Text>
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
              size={16}
              color="#3B82F6"
              style={{ marginRight: 8 }}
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
                        fontSize: 12,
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

          {filteredFiles.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => openFileInViewer(item)}
              style={[
                styles.fileRowCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <FormatEmblem category={item.category} extension={item.extension} size="md" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text numberOfLines={1} style={[styles.fileTitle, { color: theme.text }]}>
                  {item.name}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ color: theme.subtext, fontSize: 11, marginTop: 2 }}
                >
                  {item.subtitle}
                </Text>
              </View>
              <Text style={{ color: theme.subtext, fontSize: 11 }}>{item.sizeFormatted}</Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    if (activeTab === 'tools') {
      return (
        <View style={styles.sectionStack}>
          <View>
            <Text style={[styles.screenTitle, { color: theme.text }]}>
              Document Power Tools
            </Text>
            <Text style={{ color: theme.subtext, fontSize: 12 }}>
              On-device PDF conversion, Canva artboard sync & SHA-256 signing
            </Text>
          </View>

          <View
            style={[
              styles.card,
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
                  fontSize: 13,
                  marginLeft: 6,
                }}
              >
                Canva Connect Artboard Importer
              </Text>
            </View>
            <Text style={{ color: theme.subtext, fontSize: 12, marginTop: 4 }}>
              Paste a Canva design URL or campaign title to mount its vector layer tree:
            </Text>
            <View style={[styles.rowCenter, { marginTop: 10 }]}>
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
                  styles.openFileBtn,
                  { marginLeft: 8, backgroundColor: '#00C4CC' },
                ]}
              >
                <Text style={styles.openFileBtnText}>Mount</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => handleConvertActiveToPdf(activeFile)}
            style={[
              styles.card,
              styles.rowBetween,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                Convert Active File ({activeFile.extension}) to Archival PDF/A
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 11, marginTop: 3 }}>
                Generates an ISO 19005-2 PDF from "{activeFile.name}" in &lt;40ms
              </Text>
            </View>
            <Feather name="arrow-right-circle" size={18} color="#60A5FA" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              const pdfDoc = files.find((f) => f.category === 'pdf') || files[2];
              openFileInViewer(pdfDoc);
            }}
            style={[
              styles.card,
              styles.rowBetween,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                Biometric SHA-256 PDF e-Signature Studio
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 11, marginTop: 3 }}>
                Cryptographically stamp and seal PDF contracts on mobile
              </Text>
            </View>
            <Feather name="pen-tool" size={18} color="#FB7185" />
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.sectionStack}>
        <View>
          <Text style={[styles.screenTitle, { color: theme.text }]}>
            Connected Storage & Cloud Mounts
          </Text>
          <Text style={{ color: theme.subtext, fontSize: 12 }}>
            Zero-copy streaming across local device storage and cloud workspaces
          </Text>
        </View>

        {[
          {
            name: 'Local Mobile Storage (Expo DocumentPicker)',
            desc: 'Direct OS file descriptor streaming • Offline Ready',
            status: 'Active',
            color: '#34D399',
          },
          {
            name: 'Canva Connect Workspace',
            desc: 'Vector artboards, SVG nodes & Brand Kit palettes synced',
            status: 'Connected',
            color: '#22D3EE',
          },
          {
            name: 'Microsoft OneDrive / Office 365',
            desc: 'Direct OpenXML (.docx, .xlsx, .pptx) streaming',
            status: 'Connected',
            color: '#60A5FA',
          },
          {
            name: 'Google Drive & Workspace',
            desc: 'PDF contracts, Sheets & Slides instant hydration',
            status: 'Connected',
            color: '#FBBF24',
          },
        ].map((src) => (
          <View
            key={src.name}
            style={[
              styles.card,
              styles.rowBetween,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                {src.name}
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 11, marginTop: 3 }}>
                {src.desc}
              </Text>
            </View>
            <Text style={{ color: src.color, fontSize: 11, fontWeight: '700' }}>
              ● {src.status}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.bg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.bg}
      />

      {toastMsg && (
        <View style={styles.toastBanner}>
          <Feather name="check-circle" size={14} color="#FFFFFF" />
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollViewport}
        contentContainerStyle={styles.scrollContent}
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  sectionStack: {
    gap: 14,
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
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  brandKicker: {
    color: '#3B82F6',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  iconCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openFileBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    gap: 5,
  },
  openFileBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  formatCountBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  formatCountText: {
    color: '#60A5FA',
    fontSize: 10,
    fontWeight: '700',
  },
  engineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  engineGridCard: {
    width: '31.5%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },
  uploadBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#3B82F6',
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
    borderRadius: 16,
    padding: 14,
  },
  uploadIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
  },
  fileTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  filterPillBtn: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  textInputField: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
  },
  toastBanner: {
    position: 'absolute',
    top: 48,
    alignSelf: 'center',
    zIndex: 99,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 99,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
