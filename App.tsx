import React, { useEffect, useRef, useState } from 'react';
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
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { FileCategory, UniversalFileItem } from './src/core/file-types';
import { SAMPLE_WORKSPACE_FILES } from './src/core/sample-files';
import { parsePickedMobileAsset } from './src/core/native-parser';
import {
  CONVERTIBLE_TARGETS,
  ConvertibleTargetFormat,
  convertUniversalFile,
  exportAndShareConvertedFile,
  mergeUniversalFilesToPdf,
  splitPdfSinglePage,
} from './src/core/format-converter';
import {
  loadPersistedWorkspace,
  resetPersistedWorkspace,
  savePersistedWorkspace,
} from './src/core/persistence';
import {
  DocumentTemplateSpec,
  PROFESSIONAL_TEMPLATES,
} from './src/core/templates';
import {
  DARK_SLATE_THEME,
  DAYLIGHT_PAPER_THEME,
  MONO_FONT,
} from './src/theme/theme';
import { FormatEmblem } from './src/components/icons/FormatEmblem';
import { PreloaderSplash } from './src/components/layout/PreloaderSplash';
import { BottomTabBar, NavTabId } from './src/components/layout/BottomTabBar';
import { UniversalViewerStage } from './src/components/engines/UniversalViewerStage';

const TOP_NAV_ITEMS: {
  id: NavTabId;
  label: string;
  icon: keyof typeof Feather.glyphMap;
}[] = [
  { id: 'home', label: 'Workspace', icon: 'grid' },
  { id: 'files', label: 'Files', icon: 'folder' },
  { id: 'viewer', label: 'Inspector', icon: 'file-text' },
  { id: 'tools', label: 'Convert', icon: 'repeat' },
  { id: 'sources', label: 'Specs', icon: 'terminal' },
];

const CATEGORY_FILTERS: { id: FileCategory | 'all' | 'starred'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'starred', label: '★ Starred' },
  { id: 'pdf', label: 'PDF' },
  { id: 'word', label: 'DOCX' },
  { id: 'excel', label: 'XLSX' },
  { id: 'pptx', label: 'PPTX' },
  { id: 'canva', label: 'Vector' },
  { id: 'archive', label: 'ZIP' },
];

export default function App() {
  const { width: windowWidth } = useWindowDimensions();
  const isCompact = windowWidth < 380;
  const isMobile = windowWidth < 680;
  const isTabletOrDesktop = windowWidth >= 768;
  const isDesktop = windowWidth >= 1024;

  const [files, setFiles] = useState<UniversalFileItem[]>(SAMPLE_WORKSPACE_FILES);
  const [hasHydratedStorage, setHasHydratedStorage] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTabId>('home');
  const [activeFile, setActiveFile] = useState<UniversalFileItem>(
    SAMPLE_WORKSPACE_FILES[0]
  );
  const [converterSourceFile, setConverterSourceFile] =
    useState<UniversalFileItem>(SAMPLE_WORKSPACE_FILES[0]);
  const [mergeSelectedIds, setMergeSelectedIds] = useState<string[]>([
    SAMPLE_WORKSPACE_FILES[0].id,
    SAMPLE_WORKSPACE_FILES[1].id,
  ]);
  const [categoryFilter, setCategoryFilter] = useState<
    FileCategory | 'all' | 'starred'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDark, setIsDark] = useState(true);
  const [showPreloader, setShowPreloader] = useState(true);
  const [canvaUrlInput, setCanvaUrlInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const fadeSlideAnim = useRef(new Animated.Value(1)).current;
  const theme = isDark ? DARK_SLATE_THEME : DAYLIGHT_PAPER_THEME;

  // Hydrate workspace from offline persistent storage on launch
  useEffect(() => {
    let mounted = true;
    loadPersistedWorkspace(SAMPLE_WORKSPACE_FILES).then((loaded) => {
      if (!mounted) return;
      if (loaded && loaded.length > 0) {
        setFiles(loaded);
        setActiveFile(loaded[0]);
        setConverterSourceFile(loaded[0]);
        setMergeSelectedIds(loaded.slice(0, 2).map((f) => f.id));
      }
      setHasHydratedStorage(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-save workspace to offline storage whenever files change
  useEffect(() => {
    if (!hasHydratedStorage) return;
    savePersistedWorkspace(files);
  }, [files, hasHydratedStorage]);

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
      duration: 160,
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

  const handleUpdateFile = (updatedItem: UniversalFileItem) => {
    setActiveFile(updatedItem);
    setConverterSourceFile((prev) =>
      prev.id === updatedItem.id ? updatedItem : prev
    );
    setFiles((prev) =>
      prev.map((f) => (f.id === updatedItem.id ? updatedItem : f))
    );
  };

  const handleCreateNewFile = (format: ConvertibleTargetFormat) => {
    const stamp = Math.floor(100 + Math.random() * 900);
    if (format === 'word') {
      const newDoc: UniversalFileItem = {
        id: `new-word-${Date.now()}`,
        name: `Untitled_Document_${stamp}.docx`,
        extension: 'DOCX',
        category: 'word',
        sizeFormatted: '24.0 KB',
        sizeBytes: 24576,
        updatedAt: 'Created just now',
        source: 'Local Storage',
        starred: true,
        openLatencyMs: 12,
        subtitle: '1p • Editable OpenXML Document',
        wordData: {
          title: 'Untitled Executive Document',
          author: 'Fardin • Folio Editor',
          wordCount: 42,
          pageCount: 1,
          confidentiality: 'DRAFT // EDITABLE DOCX',
          sections: [
            {
              id: `sec-${Date.now()}-1`,
              heading: '1. Executive Summary',
              level: 1,
              paragraphs: [
                'Tap the Edit button in the top bar to modify this Word document, add new paragraphs, edit tables, or compile to PDF/PPTX/XLSX.',
              ],
              table: {
                headers: ['Deliverable', 'Owner', 'Status'],
                rows: [
                  ['Core Architecture', 'Engineering', 'In Progress'],
                  ['Release Milestone', 'Product', 'Scheduled'],
                ],
              },
            },
          ],
        },
      };
      setFiles((prev) => [newDoc, ...prev]);
      openFileInViewer(newDoc);
      showToast('Created new editable DOCX document');
      return;
    }

    if (format === 'pdf') {
      const newPdf: UniversalFileItem = {
        id: `new-pdf-${Date.now()}`,
        name: `Untitled_Scan_${stamp}.pdf`,
        extension: 'PDF',
        category: 'pdf',
        sizeFormatted: '48.0 KB',
        sizeBytes: 49152,
        updatedAt: 'Created just now',
        source: 'Local Storage',
        starred: true,
        openLatencyMs: 14,
        subtitle: '1 HD Scan Page • Editable PDF',
        pdfData: {
          docId: `DOC-${stamp}`,
          pageCount: 1,
          isSigned: true,
          signerName: 'Fardin • Principal Executive',
          signatureHash: '8a41f09c...e27b4410',
          pages: [
            {
              pageNumber: 1,
              title: 'EXECUTIVE AGREEMENT & SPECIFICATION',
              keyTerms: [
                { label: 'Effective Date', value: 'November 2026' },
                { label: 'Classification', value: 'Verified Original' },
              ],
              clauses: [
                {
                  heading: '1. Scope & Terms',
                  text: 'Tap Edit in the top bar to edit this PDF page, add key terms, modify clauses, add pages, or apply a digital signature.',
                  highlighted: ' [Editable in Folio PDF Studio]',
                },
              ],
            },
          ],
        },
      };
      setFiles((prev) => [newPdf, ...prev]);
      openFileInViewer(newPdf);
      showToast('Created new editable PDF document');
      return;
    }

    if (format === 'pptx') {
      const newPpt: UniversalFileItem = {
        id: `new-pptx-${Date.now()}`,
        name: `Untitled_Deck_${stamp}.pptx`,
        extension: 'PPTX',
        category: 'pptx',
        sizeFormatted: '64.0 KB',
        sizeBytes: 65536,
        updatedAt: 'Created just now',
        source: 'Local Storage',
        starred: true,
        openLatencyMs: 15,
        subtitle: '1 Slide • 16:9 Widescreen Deck',
        pptxData: [
          {
            slideNumber: 1,
            layout: 'title',
            kicker: 'SLIDE 01 // KEYNOTE DECK',
            title: 'Executive Presentation Title',
            subtitle: 'Tap Edit Slide to customize titles, bullets, and presenter notes',
            bullets: [
              'Key strategic objective and milestone overview',
              'Real-time bidirectional conversion to PDF and Word',
            ],
            metricBadge: '16:9 HD DECK',
            speakerNotes: 'Presenter notes for Slide 1.',
            accentGradient: '',
          },
        ],
      };
      setFiles((prev) => [newPpt, ...prev]);
      openFileInViewer(newPpt);
      showToast('Created new editable PPTX slide deck');
      return;
    }

    const newXlsx: UniversalFileItem = {
      id: `new-xlsx-${Date.now()}`,
      name: `Untitled_Sheet_${stamp}.xlsx`,
      extension: 'XLSX',
      category: 'excel',
      sizeFormatted: '32.0 KB',
      sizeBytes: 32768,
      updatedAt: 'Created just now',
      source: 'Local Storage',
      starred: true,
      openLatencyMs: 12,
      subtitle: '1 Sheet • Editable 2D Grid',
      excelData: [
        {
          name: 'Sheet 1',
          columns: ['Item', 'Q1', 'Q2', 'Status'],
          rows: [
            ['Revenue', '$125,000', '$160,000', 'Verified'],
            ['Expenses', '$45,000', '$52,000', 'Audited'],
            ['Total Net', '$80,000', '$108,000', 'Active'],
          ],
          formulas: {
            '2-1': '=B2-B3',
            '2-2': '=C2-C3',
          },
          summaryMetrics: [
            { label: 'Net Output', value: '$108,000', delta: '+35% QoQ', positive: true },
            { label: 'Status', value: 'Live Edit', delta: 'Ready', positive: true },
          ],
        },
      ],
    };
    setFiles((prev) => [newXlsx, ...prev]);
    openFileInViewer(newXlsx);
    showToast('Created new editable XLSX spreadsheet');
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
      showToast(`Mounted ${parsedItem.name} (${parsedItem.openLatencyMs}ms)`);
    } catch {
      showToast('Failed to read file descriptor');
    }
  };

  const handleScanDocumentImage = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const stamp = Math.floor(100 + Math.random() * 900);
      const baseName = (asset.name || `Camera_Scan_${stamp}`).replace(
        /\.[^/.]+$/,
        ''
      );
      const sizeBytes = asset.size || 184320;
      const sizeFormatted =
        sizeBytes > 1048576
          ? `${(sizeBytes / 1048576).toFixed(2)} MB`
          : `${(sizeBytes / 1024).toFixed(1)} KB`;

      const scannedPdf: UniversalFileItem = {
        id: `scan-pdf-${Date.now()}`,
        name: `${baseName}_Scan.pdf`,
        extension: 'PDF',
        category: 'pdf',
        sizeFormatted,
        sizeBytes,
        updatedAt: 'Scanned just now',
        source: 'Device Upload',
        starred: true,
        openLatencyMs: 18,
        subtitle: '1 HD Photo Scan Page • Magic Color + OCR',
        pdfData: {
          docId: `SCAN-${stamp}`,
          pageCount: 1,
          isSigned: true,
          signerName: 'Fardin • Principal Executive',
          signatureHash: '7f92c10e...39a81d44',
          watermark: 'VERIFIED',
          pages: [
            {
              pageNumber: 1,
              title: `OPTICAL SCAN: ${baseName.toUpperCase()}`,
              scanImageUri: asset.uri,
              keyTerms: [
                { label: 'Source Image', value: asset.name || 'Camera Capture' },
                { label: 'Resolution', value: '300 DPI Magic Color LUT' },
                { label: 'OCR Engine', value: 'Ready — Editable Clauses Below' },
              ],
              clauses: [
                {
                  heading: '1. Extracted Optical Scan Summary',
                  text: 'Captured optical document image mounted above. Tap Edit in the top bar to transcribe, annotate, or modify extracted OCR clauses before exporting to PDF or Word (.docx).',
                  highlighted: ' [300 DPI Magic Color Scan]',
                },
              ],
            },
          ],
        },
      };

      setFiles((prev) => [scannedPdf, ...prev]);
      openFileInViewer(scannedPdf);
      showToast(`Scanned ${asset.name} into HD PDF`);
    } catch {
      showToast('Could not capture or read image');
    }
  };

  const handleInstantiateTemplate = (tpl: DocumentTemplateSpec) => {
    const newDoc = tpl.buildFile();
    setFiles((prev) => [newDoc, ...prev]);
    openFileInViewer(newDoc);
    showToast(`Created ${tpl.title} (${tpl.badge})`);
  };

  const handleToggleMergeSelect = (id: string) => {
    setMergeSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleMergeSelectedToPdf = () => {
    const selectedDocs = files.filter((f) => mergeSelectedIds.includes(f.id));
    if (selectedDocs.length < 2) {
      showToast('Select at least 2 documents to merge into 1 PDF');
      return;
    }
    const mergedPdf = mergeUniversalFilesToPdf(selectedDocs);
    setFiles((prev) => [mergedPdf, ...prev]);
    openFileInViewer(mergedPdf);
    showToast(
      `Merged ${selectedDocs.length} files into ${mergedPdf.pdfData?.pageCount || 1}-page PDF`
    );
  };

  const handleSplitPdfPage = (
    sourceFile: UniversalFileItem,
    pageIndex: number
  ) => {
    const extracted = splitPdfSinglePage(sourceFile, pageIndex);
    setFiles((prev) => [extracted, ...prev]);
    openFileInViewer(extracted);
    showToast(`Extracted Page ${pageIndex + 1} into standalone PDF`);
  };

  const handleToggleStar = (id: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, starred: !f.starred } : f))
    );
    if (activeFile.id === id) {
      setActiveFile((prev) => ({ ...prev, starred: !prev.starred }));
    }
  };

  const handleDeleteFile = (id: string) => {
    if (files.length <= 1) {
      showToast('Workspace requires at least 1 active file');
      return;
    }
    const target = files.find((f) => f.id === id);
    const remaining = files.filter((f) => f.id !== id);
    setFiles(remaining);
    if (activeFile.id === id) {
      setActiveFile(remaining[0]);
    }
    if (converterSourceFile.id === id) {
      setConverterSourceFile(remaining[0]);
    }
    setMergeSelectedIds((prev) => prev.filter((item) => item !== id));
    showToast(`Removed ${target?.name || 'document'}`);
  };

  const handleResetDemoWorkspace = async () => {
    await resetPersistedWorkspace(SAMPLE_WORKSPACE_FILES);
    setFiles(SAMPLE_WORKSPACE_FILES);
    setActiveFile(SAMPLE_WORKSPACE_FILES[0]);
    setConverterSourceFile(SAMPLE_WORKSPACE_FILES[0]);
    setMergeSelectedIds([
      SAMPLE_WORKSPACE_FILES[0].id,
      SAMPLE_WORKSPACE_FILES[1].id,
    ]);
    showToast('Reset workspace to default sample files');
  };

  const handleConvertFormat = (
    sourceFile: UniversalFileItem,
    targetFormat: ConvertibleTargetFormat
  ) => {
    const convertedItem = convertUniversalFile(sourceFile, targetFormat);
    setFiles((prev) => [convertedItem, ...prev]);
    openFileInViewer(convertedItem);
    showToast(
      `Compiled ${sourceFile.extension} → ${convertedItem.extension} (${convertedItem.openLatencyMs}ms)`
    );
  };

  const handleMountCanvaUrl = () => {
    if (!canvaUrlInput.trim()) return;
    const clean = canvaUrlInput.replace(/^https?:\/\//i, '').slice(0, 22);
    const newCanva: UniversalFileItem = {
      id: `canva-${Date.now()}`,
      name: `Artboard_${clean.replace(/[^a-zA-Z0-9]/g, '_')}.canva`,
      extension: 'SVG',
      category: 'canva',
      sizeFormatted: '9.20 MB',
      sizeBytes: 9646899,
      updatedAt: 'Just now',
      source: 'Canva Connect',
      starred: true,
      openLatencyMs: 38,
      subtitle: 'Mounted vector artboard • 4 layers',
      canvaData: {
        artboardTitle: `Vector Artboard (${clean})`,
        dimensions: '1080 × 1350 px',
        canvaUrl: canvaUrlInput,
        brandColors: ['#18181B', '#3B82F6', '#10B981', '#F59E0B', '#EF4444'],
        headline: 'Mounted Vector Artboard',
        subheadline: `Source URI: ${canvaUrlInput}`,
        ctaText: 'Export High-DPI PDF',
        layers: [
          {
            id: 'layer-1',
            name: 'Primary Typography Node',
            type: 'text',
            detail: 'Inter Display Bold • 64pt',
            colorHex: '#FAFAFA',
            visible: true,
          },
          {
            id: 'layer-2',
            name: 'Subheadline Copy Block',
            type: 'text',
            detail: 'Inter Regular • 24pt',
            colorHex: '#A1A1AA',
            visible: true,
          },
          {
            id: 'layer-3',
            name: 'Vector Grid Mesh',
            type: 'vector',
            detail: 'SVG Path Group',
            colorHex: '#3B82F6',
            visible: true,
          },
          {
            id: 'layer-4',
            name: 'Action Frame Component',
            type: 'shape',
            detail: 'Auto-layout Frame',
            colorHex: '#10B981',
            visible: true,
          },
        ],
      },
    };
    setFiles((prev) => [newCanva, ...prev]);
    setCanvaUrlInput('');
    openFileInViewer(newCanva);
    showToast('Mounted vector artboard');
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
    const matchCat =
      categoryFilter === 'all'
        ? true
        : categoryFilter === 'starred'
        ? f.starred
        : f.category === categoryFilter;
    const matchQuery =
      !searchQuery.trim() ||
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.extension.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.subtitle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQuery;
  });

  const renderDocumentRow = (item: UniversalFileItem) => {
    const nextQuickTarget: ConvertibleTargetFormat =
      item.category === 'pdf' ? 'word' : 'pdf';
    const quickLabel = item.category === 'pdf' ? '→ DOCX' : '→ PDF';

    return (
      <TouchableOpacity
        key={item.id}
        activeOpacity={0.78}
        onPress={() => openFileInViewer(item)}
        style={[
          styles.fileRowCard,
          isTabletOrDesktop && styles.fileRowTabletWidth,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <FormatEmblem
          category={item.category}
          extension={item.extension}
          size="md"
        />

        <View style={styles.fileRowMeta}>
          <Text
            numberOfLines={1}
            style={[styles.fileTitle, { color: theme.text }]}
          >
            {item.name}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.fileSubtitle, { color: theme.subtext }]}
          >
            {item.subtitle}
          </Text>
          <View style={styles.fileSpecLine}>
            <Text style={[styles.monoSpecText, { color: theme.muted }]}>
              {item.extension} • {item.sizeFormatted} • {item.openLatencyMs}ms
            </Text>
          </View>
        </View>

        <View style={styles.fileRowActions}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => handleToggleStar(item.id)}
            style={[
              styles.openChevronBox,
              {
                backgroundColor: item.starred
                  ? 'rgba(234, 179, 8, 0.14)'
                  : theme.cardAlt,
                borderColor: item.starred
                  ? 'rgba(234, 179, 8, 0.45)'
                  : theme.border,
              },
            ]}
          >
            <Feather
              name="star"
              size={13}
              color={item.starred ? '#FACC15' : theme.muted}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => handleConvertFormat(item, nextQuickTarget)}
            style={[
              styles.quickConvertBtn,
              {
                backgroundColor: theme.cardAlt,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.quickConvertText, { color: theme.text }]}>
              {quickLabel}
            </Text>
          </TouchableOpacity>

          {files.length > 1 && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handleDeleteFile(item.id)}
              style={[
                styles.openChevronBox,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <Feather name="trash-2" size={13} color={theme.muted} />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderFilterBar = () => (
    <View style={styles.filterToolbarWrap}>
      <View
        style={[
          styles.searchBox,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <Feather
          name="search"
          size={14}
          color={theme.muted}
          style={{ marginRight: 8 }}
        />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Filter documents by name, format, or content..."
          placeholderTextColor={theme.muted}
          style={[styles.searchInput, { color: theme.text }]}
        />
        {searchQuery.trim().length > 0 ? (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            style={styles.clearSearchBtn}
          >
            <Feather name="x" size={13} color={theme.subtext} />
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.countTag,
              { backgroundColor: theme.cardAlt, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.countTagText, { color: theme.muted }]}>
              {filteredFiles.length}
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScrollRow}
      >
        {CATEGORY_FILTERS.map((f) => {
          const active = categoryFilter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              activeOpacity={0.75}
              onPress={() => setCategoryFilter(f.id)}
              style={[
                styles.filterSegmentBtn,
                {
                  backgroundColor: active ? theme.primaryBg : theme.card,
                  borderColor: active ? theme.primaryBg : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterSegmentText,
                  {
                    color: active ? theme.primaryText : theme.subtext,
                    fontWeight: active ? '600' : '500',
                  },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderMainContent = () => {
    if (activeTab === 'viewer') {
      return (
        <UniversalViewerStage
          file={activeFile}
          theme={theme}
          onBack={() => switchTab('home')}
          onConvertFormat={handleConvertFormat}
          onUpdateFile={handleUpdateFile}
          onSplitPdfPage={handleSplitPdfPage}
          onShowToast={showToast}
        />
      );
    }

    // =========================================================================
    // TAB 1: WORKSPACE
    // =========================================================================
    if (activeTab === 'home') {
      const engineSpecs = [
        {
          cat: 'pdf' as const,
          title: 'PDF Scanner',
          spec: '.pdf • 300 DPI',
          id: 'doc-pdf-termsheet',
        },
        {
          cat: 'word' as const,
          title: 'Word Engine',
          spec: '.docx • OpenXML',
          id: 'doc-word-q4',
        },
        {
          cat: 'excel' as const,
          title: 'Sheet Grid',
          spec: '.xlsx • Formulas',
          id: 'doc-excel-arr',
        },
        {
          cat: 'pptx' as const,
          title: 'Slide Deck',
          spec: '.pptx • 16:9',
          id: 'doc-pptx-keynote',
        },
        {
          cat: 'canva' as const,
          title: 'Vector Tree',
          spec: '.svg • Layers',
          id: 'doc-canva-brand',
        },
        {
          cat: 'archive' as const,
          title: 'ZIP & Hex',
          spec: '.zip • Stream',
          id: 'doc-zip-bundle',
        },
      ];

      return (
        <View style={styles.sectionStack}>
          {/* Command Panel */}
          <View
            style={[
              styles.commandCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                padding: isCompact ? 14 : 18,
              },
            ]}
          >
            <View style={styles.commandHeaderRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.monoKicker, { color: theme.muted }]}>
                  WORKSPACE // LOCAL DOCUMENT ENGINE
                </Text>
                <Text
                  style={[
                    styles.commandTitle,
                    { color: theme.text, fontSize: isCompact ? 17 : 19 },
                  ]}
                >
                  Inspect, Scan &amp; Compile Office Formats
                </Text>
                <Text style={[styles.commandSub, { color: theme.subtext }]}>
                  Open local Word, Excel, PowerPoint, PDF scans, and archives with bidirectional format compilation.
                </Text>
              </View>
            </View>

            <View style={styles.commandActionsRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handlePickNativeFile}
                style={[
                  styles.btnPrimary,
                  { backgroundColor: theme.primaryBg },
                ]}
              >
                <Feather name="folder-plus" size={14} color={theme.primaryText} />
                <Text
                  style={[styles.btnPrimaryText, { color: theme.primaryText }]}
                >
                  Open Local File
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={handleScanDocumentImage}
                style={[
                  styles.btnSecondary,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.borderStrong,
                  },
                ]}
              >
                <Feather name="camera" size={14} color={theme.text} />
                <Text style={[styles.btnSecondaryText, { color: theme.text }]}>
                  Scan Photo → PDF
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => switchTab('tools')}
                style={[
                  styles.btnSecondary,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Feather name="repeat" size={14} color={theme.text} />
                <Text style={[styles.btnSecondaryText, { color: theme.text }]}>
                  Format Compiler
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => handleCreateNewFile('word')}
                style={[
                  styles.btnSecondary,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Feather name="file-plus" size={14} color={theme.text} />
                <Text style={[styles.btnSecondaryText, { color: theme.text }]}>
                  + New DOCX
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => handleCreateNewFile('pdf')}
                style={[
                  styles.btnSecondary,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Feather name="file-plus" size={14} color={theme.text} />
                <Text style={[styles.btnSecondaryText, { color: theme.text }]}>
                  + New PDF
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => handleCreateNewFile('pptx')}
                style={[
                  styles.btnSecondary,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Feather name="file-plus" size={14} color={theme.text} />
                <Text style={[styles.btnSecondaryText, { color: theme.text }]}>
                  + New PPTX
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => handleCreateNewFile('excel')}
                style={[
                  styles.btnSecondary,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Feather name="file-plus" size={14} color={theme.text} />
                <Text style={[styles.btnSecondaryText, { color: theme.text }]}>
                  + New XLSX
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Ready-to-Use Professional Templates Strip */}
          <View>
            <View style={styles.sectionHeaderBar}>
              <Text style={[styles.sectionMonoTitle, { color: theme.muted }]}>
                TEMPLATES // 1-TAP START
              </Text>
              <Text style={[styles.sectionMonoMeta, { color: theme.muted }]}>
                READY TO EDIT &amp; EXPORT
              </Text>
            </View>

            <View style={styles.engineGrid}>
              {PROFESSIONAL_TEMPLATES.map((tpl) => {
                const tplWidth = isDesktop
                  ? '24%'
                  : isTabletOrDesktop
                  ? '48.8%'
                  : '48.6%';
                const catMap = {
                  word: 'word' as const,
                  excel: 'excel' as const,
                  pptx: 'pptx' as const,
                  pdf: 'pdf' as const,
                };
                return (
                  <TouchableOpacity
                    key={tpl.id}
                    activeOpacity={0.78}
                    onPress={() => handleInstantiateTemplate(tpl)}
                    style={[
                      styles.engineTile,
                      {
                        width: tplWidth,
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <FormatEmblem
                      category={catMap[tpl.category]}
                      extension={tpl.badge}
                      size="sm"
                    />
                    <View style={styles.engineTileTextCol}>
                      <Text
                        numberOfLines={1}
                        style={[styles.engineTileTitle, { color: theme.text }]}
                      >
                        {tpl.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.engineTileSpec, { color: theme.muted }]}
                      >
                        {tpl.desc}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Format Parsers Strip */}
          <View>
            <View style={styles.sectionHeaderBar}>
              <Text style={[styles.sectionMonoTitle, { color: theme.muted }]}>
                PARSERS &amp; VIEWERS
              </Text>
              <Text style={[styles.sectionMonoMeta, { color: theme.muted }]}>
                6 MODULES
              </Text>
            </View>

            <View style={styles.engineGrid}>
              {engineSpecs.map((item) => {
                const target =
                  files.find((f) => f.id === item.id) ||
                  files.find((f) => f.category === item.cat) ||
                  files[0];
                const cardWidth = isDesktop
                  ? '15.6%'
                  : isTabletOrDesktop
                  ? '32%'
                  : '48.6%';

                return (
                  <TouchableOpacity
                    key={item.cat}
                    activeOpacity={0.78}
                    onPress={() => openFileInViewer(target)}
                    style={[
                      styles.engineTile,
                      {
                        width: cardWidth,
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <FormatEmblem category={item.cat} size="sm" />
                    <View style={styles.engineTileTextCol}>
                      <Text
                        numberOfLines={1}
                        style={[styles.engineTileTitle, { color: theme.text }]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.engineTileSpec, { color: theme.muted }]}
                      >
                        {item.spec}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Search + Filter + Workspace Files */}
          <View style={{ gap: 10 }}>
            <View style={styles.sectionHeaderBar}>
              <Text style={[styles.sectionMonoTitle, { color: theme.muted }]}>
                DOCUMENTS ({filteredFiles.length})
              </Text>
              <TouchableOpacity onPress={() => switchTab('files')}>
                <Text style={[styles.linkActionText, { color: theme.subtext }]}>
                  Directory View →
                </Text>
              </TouchableOpacity>
            </View>

            {renderFilterBar()}

            <View
              style={
                isTabletOrDesktop
                  ? styles.responsiveTwoColGrid
                  : styles.singleColList
              }
            >
              {filteredFiles.map(renderDocumentRow)}
            </View>
          </View>
        </View>
      );
    }

    // =========================================================================
    // TAB 2: FILES DIRECTORY
    // =========================================================================
    if (activeTab === 'files') {
      return (
        <View style={styles.sectionStack}>
          <View style={styles.pageTitleBar}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.monoKicker, { color: theme.muted }]}>
                DIRECTORY // INDEXED ASSETS
              </Text>
              <Text style={[styles.pageTitle, { color: theme.text }]}>
                Files ({filteredFiles.length})
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handlePickNativeFile}
              style={[
                styles.btnPrimarySm,
                { backgroundColor: theme.primaryBg },
              ]}
            >
              <Feather name="plus" size={14} color={theme.primaryText} />
              <Text
                style={[styles.btnPrimarySmText, { color: theme.primaryText }]}
              >
                Import File
              </Text>
            </TouchableOpacity>
          </View>

          {renderFilterBar()}

          <View
            style={
              isTabletOrDesktop
                ? styles.responsiveTwoColGrid
                : styles.singleColList
            }
          >
            {filteredFiles.map(renderDocumentRow)}
          </View>
        </View>
      );
    }

    // =========================================================================
    // TAB 4: FORMAT COMPILER & SCANNER TOOLS
    // =========================================================================
    if (activeTab === 'tools') {
      return (
        <View style={styles.sectionStack}>
          <View style={styles.pageTitleBar}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.monoKicker, { color: theme.muted }]}>
                COMPILER // BIDIRECTIONAL PIPELINE
              </Text>
              <Text style={[styles.pageTitle, { color: theme.text }]}>
                Format Converter
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handlePickNativeFile}
              style={[
                styles.btnSecondarySm,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Feather name="upload" size={13} color={theme.text} />
              <Text style={[styles.btnSecondarySmText, { color: theme.text }]}>
                Browse Device
              </Text>
            </TouchableOpacity>
          </View>

          {/* Step 1: Source Document */}
          <View
            style={[
              styles.panelBox,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.sectionHeaderBar, { marginBottom: 10 }]}>
              <Text style={[styles.sectionMonoTitle, { color: theme.muted }]}>
                01 // SOURCE DOCUMENT
              </Text>
              <Text style={[styles.sectionMonoMeta, { color: theme.subtext }]}>
                ACTIVE: {converterSourceFile.extension}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {files.map((f) => {
                const isSelected = converterSourceFile.id === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    activeOpacity={0.78}
                    onPress={() => setConverterSourceFile(f)}
                    style={[
                      styles.sourceChip,
                      {
                        backgroundColor: isSelected
                          ? theme.cardAlt
                          : theme.bg,
                        borderColor: isSelected
                          ? theme.text
                          : theme.border,
                      },
                    ]}
                  >
                    <FormatEmblem
                      category={f.category}
                      extension={f.extension}
                      size="sm"
                    />
                    <View style={{ marginLeft: 10, maxWidth: 165 }}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.sourceChipName,
                          { color: theme.text },
                        ]}
                      >
                        {f.name}
                      </Text>
                      <Text
                        style={[
                          styles.monoSpecText,
                          { color: theme.muted, marginTop: 2 },
                        ]}
                      >
                        {f.extension} • {f.sizeFormatted}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Step 2: Target Output Formats (1-Col on Mobile, 2-Col on Tablet/Desktop) */}
          <View
            style={[
              styles.panelBox,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.sectionHeaderBar, { marginBottom: 12 }]}>
              <Text style={[styles.sectionMonoTitle, { color: theme.muted }]}>
                02 // SELECT OUTPUT FORMAT
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.sectionMonoMeta,
                  { color: theme.subtext, maxWidth: 180 },
                ]}
              >
                {converterSourceFile.name}
              </Text>
            </View>

            <View style={styles.converterTargetGrid}>
              {CONVERTIBLE_TARGETS.map((target) => (
                <View
                  key={target.format}
                  style={[
                    styles.converterTargetCard,
                    {
                      width: isMobile ? '100%' : '48.8%',
                      backgroundColor: theme.bg,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.rowCenterFlex}>
                      <FormatEmblem
                        category={target.format}
                        extension={target.ext}
                        size="sm"
                      />
                      <View style={{ marginLeft: 10, flex: 1, minWidth: 0 }}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.targetCardTitle,
                            { color: theme.text },
                          ]}
                        >
                          {target.label}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.targetCardDesc,
                            { color: theme.subtext },
                          ]}
                        >
                          {target.desc}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.transitionBadge,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.transitionBadgeText,
                          { color: theme.text },
                        ]}
                      >
                        {converterSourceFile.extension} → {target.ext}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.targetButtonRow}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() =>
                        handleConvertFormat(converterSourceFile, target.format)
                      }
                      style={[
                        styles.targetPrimaryAction,
                        { backgroundColor: theme.primaryBg },
                      ]}
                    >
                      <Feather
                        name="zap"
                        size={13}
                        color={theme.primaryText}
                      />
                      <Text
                        style={[
                          styles.targetPrimaryActionText,
                          { color: theme.primaryText },
                        ]}
                      >
                        Convert &amp; Open
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.78}
                      onPress={async () => {
                        showToast(`Building ${target.ext}...`);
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
                        styles.targetSecondaryAction,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Feather name="download" size={13} color={theme.text} />
                      <Text
                        style={[
                          styles.targetSecondaryActionText,
                          { color: theme.text },
                        ]}
                      >
                        Export
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Step 3: Multi-Document PDF Merger & Camera Scanner */}
          <View
            style={[
              styles.panelBox,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.sectionHeaderBar, { marginBottom: 6 }]}>
              <Text style={[styles.sectionMonoTitle, { color: theme.muted }]}>
                03 // MULTI-DOCUMENT PDF MERGER
              </Text>
              <Text style={[styles.sectionMonoMeta, { color: theme.subtext }]}>
                {mergeSelectedIds.length} SELECTED
              </Text>
            </View>
            <Text
              style={{
                color: theme.subtext,
                fontSize: 12,
                marginBottom: 10,
              }}
            >
              Select 2 or more documents below (any format: PDF, DOCX, XLSX, PPTX, Vector, or Code) to combine them into a single multi-page PDF:
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, marginBottom: 12 }}
            >
              {files.map((f) => {
                const isSelected = mergeSelectedIds.includes(f.id);
                return (
                  <TouchableOpacity
                    key={`merge-${f.id}`}
                    activeOpacity={0.78}
                    onPress={() => handleToggleMergeSelect(f.id)}
                    style={[
                      styles.sourceChip,
                      {
                        backgroundColor: isSelected
                          ? theme.cardAlt
                          : theme.bg,
                        borderColor: isSelected ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <Feather
                      name={isSelected ? 'check-square' : 'square'}
                      size={14}
                      color={isSelected ? theme.accent : theme.muted}
                      style={{ marginRight: 8 }}
                    />
                    <FormatEmblem
                      category={f.category}
                      extension={f.extension}
                      size="sm"
                    />
                    <View style={{ marginLeft: 8, maxWidth: 145 }}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.sourceChipName,
                          { color: theme.text },
                        ]}
                      >
                        {f.name}
                      </Text>
                      <Text
                        style={[
                          styles.monoSpecText,
                          { color: theme.muted, marginTop: 2 },
                        ]}
                      >
                        {f.extension}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.targetButtonRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleMergeSelectedToPdf}
                style={[
                  styles.targetPrimaryAction,
                  { backgroundColor: theme.primaryBg },
                ]}
              >
                <Feather name="layers" size={13} color={theme.primaryText} />
                <Text
                  style={[
                    styles.targetPrimaryActionText,
                    { color: theme.primaryText },
                  ]}
                >
                  Merge {mergeSelectedIds.length} Files → 1 PDF
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={handleScanDocumentImage}
                style={[
                  styles.targetSecondaryAction,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Feather name="camera" size={13} color={theme.text} />
                <Text
                  style={[
                    styles.targetSecondaryActionText,
                    { color: theme.text },
                  ]}
                >
                  Scan Photo → PDF
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Step 4: Vector URI Mounter */}
          <View
            style={[
              styles.panelBox,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionMonoTitle, { color: theme.muted }]}>
              04 // VECTOR ARTBOARD MOUNTER
            </Text>
            <Text
              style={{
                color: theme.subtext,
                fontSize: 12,
                marginTop: 4,
                marginBottom: 10,
              }}
            >
              Mount a remote design URL or artboard identifier into the vector layer inspector:
            </Text>
            <View style={styles.inputActionRow}>
              <TextInput
                value={canvaUrlInput}
                onChangeText={setCanvaUrlInput}
                placeholder="https://canva.com/design/..."
                placeholderTextColor={theme.muted}
                style={[
                  styles.textInputField,
                  {
                    color: theme.text,
                    borderColor: theme.border,
                    backgroundColor: theme.bg,
                  },
                ]}
              />
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleMountCanvaUrl}
                style={[
                  styles.btnPrimarySm,
                  { backgroundColor: theme.primaryBg, height: 36 },
                ]}
              >
                <Text
                  style={[
                    styles.btnPrimarySmText,
                    { color: theme.primaryText },
                  ]}
                >
                  Mount
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    }

    // =========================================================================
    // TAB 5: ENGINE SPECS & STORAGE DESCRIPTORS
    // =========================================================================
    return (
      <View style={styles.sectionStack}>
        <View style={styles.pageTitleBar}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.monoKicker, { color: theme.muted }]}>
              RUNTIME // ARCHITECTURE SPECS
            </Text>
            <Text style={[styles.pageTitle, { color: theme.text }]}>
              Engine &amp; I/O Descriptors
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => setShowPreloader(true)}
              style={[
                styles.btnSecondarySm,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Feather name="play" size={12} color={theme.text} />
              <Text style={[styles.btnSecondarySmText, { color: theme.text }]}>
                Replay Boot
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={handleResetDemoWorkspace}
              style={[
                styles.btnSecondarySm,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Feather name="refresh-cw" size={13} color={theme.text} />
              <Text style={[styles.btnSecondarySmText, { color: theme.text }]}>
                Reset Demo
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {[
          {
            name: 'Offline Workspace Persistence Engine',
            spec: `Auto-saves ${files.length} active documents to device storage (folio_workspace_v2.json)`,
            status: 'SAVED OFFLINE',
          },
          {
            name: 'Local File System & DocumentPicker',
            spec: 'expo-file-system • Base64 / UTF-8 / Binary array buffer + Camera Scan',
            status: 'MOUNTED',
          },
          {
            name: 'PDF Stream Decompressor, Merger & Splitter',
            spec: 'pako.inflate FlateDecode • Multi-file PDF merger • Page splitter • Watermarks',
            status: 'ACTIVE',
          },
          {
            name: 'OpenXML Compiler & Live Formula Engine',
            spec: 'JSZip packager • =SUM / =AVERAGE / =MIN / =MAX live spreadsheet evaluator',
            status: 'ACTIVE',
          },
          {
            name: 'Native OS Print & Share Bridge',
            spec: 'expo-print PDF renderer • expo-sharing sheet',
            status: 'READY',
          },
          {
            name: 'Hexadecimal & ZIP Central Directory Inspector',
            spec: 'PK\\x03\\x04 header parser • 16-byte offset hex dump',
            status: 'READY',
          },
        ].map((src) => (
          <View
            key={src.name}
            style={[
              styles.specRowCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
              <Text style={[styles.specRowTitle, { color: theme.text }]}>
                {src.name}
              </Text>
              <Text
                style={[
                  styles.monoSpecText,
                  { color: theme.subtext, marginTop: 4 },
                ]}
              >
                {src.spec}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: theme.success },
                ]}
              />
              <Text style={[styles.statusBadgeText, { color: theme.text }]}>
                {src.status}
              </Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Persistent Architectural Top Navigation Bar */}
      <View
        style={[
          styles.topHeaderOuter,
          { backgroundColor: theme.bg, borderBottomColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.topHeaderInner,
            { paddingHorizontal: isCompact ? 12 : isMobile ? 16 : 24 },
          ]}
        >
          {/* Brand Identity */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => switchTab('home')}
            style={styles.brandRow}
          >
            <View
              style={[
                styles.brandLogoBox,
                { borderColor: theme.border, backgroundColor: theme.card },
              ]}
            >
              <Image
                source={require('./assets/icon.png')}
                style={styles.brandLogoImg}
              />
            </View>
            <Text style={[styles.brandName, { color: theme.text }]}>Folio</Text>
            <View
              style={[
                styles.versionTag,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.versionTagText, { color: theme.muted }]}>
                2.4
              </Text>
            </View>
          </TouchableOpacity>

          {/* Desktop/Tablet Inline Navigation Tabs */}
          {isTabletOrDesktop && (
            <View
              style={[
                styles.desktopNavGroup,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              {TOP_NAV_ITEMS.map((nav) => {
                const active = activeTab === nav.id;
                return (
                  <TouchableOpacity
                    key={nav.id}
                    activeOpacity={0.78}
                    onPress={() => switchTab(nav.id)}
                    style={[
                      styles.desktopNavBtn,
                      active && {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Feather
                      name={nav.icon}
                      size={13}
                      color={active ? theme.text : theme.muted}
                    />
                    <Text
                      style={[
                        styles.desktopNavText,
                        {
                          color: active ? theme.text : theme.subtext,
                          fontWeight: active ? '600' : '500',
                        },
                      ]}
                    >
                      {nav.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Right Utility Controls */}
          <View style={styles.headerRightActions}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setIsDark((d) => !d)}
              style={[
                styles.iconBtn,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Feather
                name={isDark ? 'sun' : 'moon'}
                size={14}
                color={theme.text}
              />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handlePickNativeFile}
              style={[
                styles.btnPrimarySm,
                { backgroundColor: theme.primaryBg },
              ]}
            >
              <Feather name="plus" size={14} color={theme.primaryText} />
              <Text
                style={[styles.btnPrimarySmText, { color: theme.primaryText }]}
              >
                {isCompact ? 'Open' : 'Import'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {toastMsg && (
        <View
          style={[
            styles.toastBanner,
            {
              backgroundColor: theme.cardAlt,
              borderColor: theme.borderStrong,
            },
          ]}
        >
          <Feather name="check" size={13} color={theme.success} />
          <Text style={[styles.toastText, { color: theme.text }]}>
            {toastMsg}
          </Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollViewport}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: isCompact ? 12 : isMobile ? 16 : 24 },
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
                  outputRange: [6, 0],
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
  topHeaderOuter: {
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  topHeaderInner: {
    width: '100%',
    maxWidth: 1080,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandLogoBox: {
    width: 30,
    height: 30,
    borderRadius: 7,
    overflow: 'hidden',
    borderWidth: 1,
  },
  brandLogoImg: {
    width: '100%',
    height: '100%',
  },
  brandName: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  versionTag: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
  },
  versionTagText: {
    fontFamily: MONO_FONT,
    fontSize: 9.5,
    fontWeight: '600',
  },
  desktopNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 8,
    borderWidth: 1,
    gap: 2,
  },
  desktopNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 6,
    gap: 6,
  },
  desktopNavText: {
    fontSize: 12,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimarySm: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  btnPrimarySmText: {
    fontSize: 12,
    fontWeight: '600',
  },
  btnSecondarySm: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnSecondarySmText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollViewport: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 14,
    paddingBottom: 32,
    maxWidth: 1080,
    width: '100%',
    alignSelf: 'center',
  },
  sectionStack: {
    gap: 16,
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
    minWidth: 0,
  },
  monoKicker: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  commandCard: {
    borderWidth: 1,
    borderRadius: 10,
  },
  commandHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  commandTitle: {
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 4,
  },
  commandSub: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
  },
  commandActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  btnPrimary: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnPrimaryText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  btnSecondary: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnSecondaryText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  sectionHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionMonoTitle: {
    fontFamily: MONO_FONT,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  sectionMonoMeta: {
    fontFamily: MONO_FONT,
    fontSize: 10.5,
  },
  linkActionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  engineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  engineTile: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 9,
    padding: 10,
    gap: 9,
  },
  engineTileTextCol: {
    flex: 1,
    minWidth: 0,
  },
  engineTileTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  engineTileSpec: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    marginTop: 2,
  },
  filterToolbarWrap: {
    gap: 8,
  },
  searchBox: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    padding: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },
  countTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  countTagText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
  },
  filterScrollRow: {
    gap: 6,
    paddingRight: 4,
  },
  filterSegmentBtn: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterSegmentText: {
    fontSize: 11.5,
  },
  singleColList: {
    gap: 8,
  },
  responsiveTwoColGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  fileRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 9,
    padding: 11,
  },
  fileRowTabletWidth: {
    width: '49.2%',
  },
  fileRowMeta: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 11,
  },
  fileTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  fileSubtitle: {
    fontSize: 11.5,
    marginTop: 2,
  },
  fileSpecLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  monoSpecText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
  },
  fileRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  quickConvertBtn: {
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickConvertText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
  },
  openChevronBox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  panelBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
  },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    padding: 9,
  },
  sourceChipName: {
    fontSize: 12,
    fontWeight: '600',
  },
  converterTargetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  converterTargetCard: {
    borderWidth: 1,
    borderRadius: 9,
    padding: 12,
  },
  targetCardTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  targetCardDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  transitionBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: 1,
    marginLeft: 8,
    flexShrink: 0,
  },
  transitionBadgeText: {
    fontFamily: MONO_FONT,
    fontSize: 9.5,
    fontWeight: '600',
  },
  targetButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  targetPrimaryAction: {
    flex: 1,
    height: 34,
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  targetPrimaryActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  targetSecondaryAction: {
    flex: 1,
    height: 34,
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  targetSecondaryActionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  inputActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textInputField: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 11,
    fontSize: 12.5,
  },
  specRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 9,
    padding: 13,
  },
  specRowTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
    borderWidth: 1,
    gap: 5,
    flexShrink: 0,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontFamily: MONO_FONT,
    fontSize: 9.5,
    fontWeight: '600',
  },
  toastBanner: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    zIndex: 99,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  toastText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
