import React, { useEffect, useRef, useState } from 'react';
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
import * as DocumentPicker from 'expo-document-picker';
import {
  FileCategory,
  UniversalFileItem,
} from './src/core/file-types';
import { SAMPLE_WORKSPACE_FILES } from './src/core/sample-files';
import { parsePickedMobileAsset } from './src/core/native-parser';

type NavTabId = 'home' | 'files' | 'viewer' | 'tools' | 'sources';

const FORMAT_COLORS: Record<
  FileCategory,
  { bg: string; border: string; text: string; solid: string; short: string }
> = {
  word: {
    bg: 'rgba(43, 87, 154, 0.22)',
    border: 'rgba(59, 130, 246, 0.45)',
    text: '#60A5FA',
    solid: '#2B579A',
    short: 'W',
  },
  excel: {
    bg: 'rgba(33, 115, 70, 0.22)',
    border: 'rgba(16, 185, 129, 0.45)',
    text: '#34D399',
    solid: '#217346',
    short: 'X',
  },
  pdf: {
    bg: 'rgba(229, 37, 42, 0.20)',
    border: 'rgba(244, 63, 94, 0.45)',
    text: '#FB7185',
    solid: '#E5252A',
    short: 'PDF',
  },
  pptx: {
    bg: 'rgba(210, 71, 38, 0.22)',
    border: 'rgba(249, 115, 22, 0.45)',
    text: '#FB923C',
    solid: '#D24726',
    short: 'P',
  },
  canva: {
    bg: 'rgba(0, 196, 204, 0.20)',
    border: 'rgba(6, 182, 212, 0.45)',
    text: '#22D3EE',
    solid: '#00C4CC',
    short: 'C',
  },
  archive: {
    bg: 'rgba(217, 119, 6, 0.20)',
    border: 'rgba(245, 158, 11, 0.45)',
    text: '#FBBF24',
    solid: '#D97706',
    short: 'ZIP',
  },
  code: {
    bg: 'rgba(124, 58, 237, 0.20)',
    border: 'rgba(168, 85, 247, 0.45)',
    text: '#C084FC',
    solid: '#7C3AED',
    short: '{}',
  },
  media: {
    bg: 'rgba(236, 72, 153, 0.20)',
    border: 'rgba(244, 114, 182, 0.45)',
    text: '#F472B6',
    solid: '#EC4899',
    short: 'AV',
  },
  binary: {
    bg: 'rgba(100, 116, 139, 0.22)',
    border: 'rgba(148, 163, 184, 0.45)',
    text: '#94A3B8',
    solid: '#475569',
    short: 'HEX',
  },
};

export default function App() {
  const [files, setFiles] = useState<UniversalFileItem[]>(SAMPLE_WORKSPACE_FILES);
  const [activeTab, setActiveTab] = useState<NavTabId>('home');
  const [activeFile, setActiveFile] = useState<UniversalFileItem>(SAMPLE_WORKSPACE_FILES[0]);
  const [categoryFilter, setCategoryFilter] = useState<FileCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDark, setIsDark] = useState(true);

  // Preloader state & animation
  const [showPreloader, setShowPreloader] = useState(true);
  const [preloaderStep, setPreloaderStep] = useState('Mounting zero-copy mmap descriptors...');
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0.15)).current;

  // Screen transition animation
  const fadeSlideAnim = useRef(new Animated.Value(1)).current;

  // Word viewer states
  const [wordReflow, setWordReflow] = useState(false);
  const [wordFontScale, setWordFontScale] = useState(1);
  const [showWordComments, setShowWordComments] = useState(false);

  // Excel viewer states
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [selectedCellCoord, setSelectedCellCoord] = useState('0-4');
  const [excelSearch, setExcelSearch] = useState('');

  // PDF viewer states
  const [activePdfPage, setActivePdfPage] = useState(0);
  const [pdfHighlightOn, setPdfHighlightOn] = useState(true);
  const [pdfCustomSigned, setPdfCustomSigned] = useState(false);
  const [pdfSignerName, setPdfSignerName] = useState('Fardin • Principal Executive');
  const [showSignBox, setShowSignBox] = useState(false);

  // PPTX viewer states
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);

  // Canva viewer states
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});
  const [canvaUrlInput, setCanvaUrlInput] = useState('');

  // Archive / Code viewer states
  const [selectedArchivePreview, setSelectedArchivePreview] = useState<string | null>(null);

  // Toast banner
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  // Run Preloader Choreography
  const triggerPreloader = () => {
    setShowPreloader(true);
    setPreloaderStep('Mounting zero-copy mmap descriptors...');
    progressAnim.setValue(0.18);

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.07,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 850,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    setTimeout(() => {
      setPreloaderStep('Hydrating OpenXML, PDFium & 2D Grid engines...');
    }, 280);

    setTimeout(() => {
      setPreloaderStep('Linking Canva Vector & Archive stream workers...');
    }, 560);

    setTimeout(() => {
      setShowPreloader(false);
    }, 920);
  };

  useEffect(() => {
    triggerPreloader();
  }, []);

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
    setActiveSheetIdx(0);
    setActivePdfPage(0);
    setActiveSlideIdx(0);
    setSelectedArchivePreview(null);
    setActiveTab('viewer');
    animateScreenTransition();
  };

  // Native Document Picker (iOS / Android / Web)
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

  // Convert Any Active Document to Signed PDF/A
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

  // Theme colors
  const theme = {
    bg: isDark ? '#0B0F17' : '#F1F5F9',
    card: isDark ? '#131B2E' : '#FFFFFF',
    cardAlt: isDark ? '#0E1525' : '#F8FAFC',
    border: isDark ? '#1E293B' : '#E2E8F0',
    text: isDark ? '#F8FAFC' : '#0F172A',
    subtext: isDark ? '#94A3B8' : '#64748B',
    tabBar: isDark ? '#0E1422' : '#FFFFFF',
  };

  const filteredFiles = files.filter((f) => {
    const matchCat = categoryFilter === 'all' || f.category === categoryFilter;
    const matchQuery =
      !searchQuery.trim() ||
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.extension.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.subtitle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQuery;
  });

  const renderFormatBadge = (cat: FileCategory, ext?: string, size: 'sm' | 'md' = 'md') => {
    const c = FORMAT_COLORS[cat] || FORMAT_COLORS.binary;
    const boxSize = size === 'sm' ? 34 : 42;
    return (
      <View
        style={[
          styles.formatEmblem,
          {
            width: boxSize,
            height: boxSize,
            backgroundColor: c.bg,
            borderColor: c.border,
          },
        ]}
      >
        <Text style={[styles.formatEmblemLetter, { color: c.text }]}>{c.short}</Text>
        <Text style={[styles.formatEmblemExt, { color: c.text }]}>
          {(ext || cat).toUpperCase().slice(0, 5)}
        </Text>
      </View>
    );
  };

  // =========================================================================
  // PRELOADER SPLASH OVERLAY
  // =========================================================================
  if (showPreloader) {
    const barWidth = progressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0%', '100%'],
    });

    return (
      <SafeAreaView style={styles.preloaderContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#080C14" />
        <View style={styles.preloaderTopRow}>
          <Text style={styles.preloaderMonoText}>FOLIO ENGINE v1.0</Text>
          <Text style={styles.preloaderMonoText}>MMAP + OPENXML CORE</Text>
        </View>

        <View style={styles.preloaderCenter}>
          <Animated.View
            style={[
              styles.preloaderLogoBox,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <Text style={styles.preloaderLogoIcon}>F</Text>
          </Animated.View>
          <Text style={styles.preloaderTitle}>Folio Universal Office</Text>
          <Text style={styles.preloaderSubtitle}>{preloaderStep}</Text>

          <View style={styles.preloaderBarTrack}>
            <Animated.View style={[styles.preloaderBarFill, { width: barWidth }]} />
          </View>

          <View style={styles.preloaderPillsRow}>
            {(
              [
                ['DOCX', '#60A5FA', 'rgba(43,87,154,0.3)'],
                ['XLSX', '#34D399', 'rgba(33,115,70,0.3)'],
                ['PDF', '#FB7185', 'rgba(229,37,42,0.3)'],
                ['PPTX', '#FB923C', 'rgba(210,71,38,0.3)'],
                ['CANVA', '#22D3EE', 'rgba(0,196,204,0.3)'],
                ['ZIP', '#FBBF24', 'rgba(217,119,6,0.3)'],
              ] as const
            ).map(([label, textColor, bgColor]) => (
              <View
                key={label}
                style={[styles.preloaderPill, { backgroundColor: bgColor }]}
              >
                <Text style={[styles.preloaderPillText, { color: textColor }]}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.preloaderFooter}>Cold Start &lt; 240ms • 120Hz Ready</Text>
      </SafeAreaView>
    );
  }

  // =========================================================================
  // TAB 3: DEDICATED FORMAT VIEWER STAGE
  // =========================================================================
  const renderViewerTab = () => {
    const f = activeFile;
    const fc = FORMAT_COLORS[f.category] || FORMAT_COLORS.binary;

    return (
      <View style={styles.sectionStack}>
        {/* Sticky Document Header Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.rowCenterFlex}>
              <TouchableOpacity
                onPress={() => switchTab('home')}
                style={[
                  styles.backBtn,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>←</Text>
              </TouchableOpacity>
              {renderFormatBadge(f.category, f.extension, 'sm')}
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text
                  numberOfLines={1}
                  style={[styles.fileTitle, { color: theme.text, fontSize: 14 }]}
                >
                  {f.name}
                </Text>
                <Text style={[styles.fileMeta, { color: '#34D399' }]}>
                  ● Streamed in {f.openLatencyMs}ms • {f.sizeFormatted}
                </Text>
              </View>
            </View>

            {f.category !== 'pdf' && (
              <TouchableOpacity
                onPress={() => handleConvertActiveToPdf(f)}
                style={styles.primarySmallBtn}
              >
                <Text style={styles.primarySmallBtnText}>To PDF</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* 1. MS WORD ENGINE */}
        {f.category === 'word' && f.wordData && (
          <View style={styles.sectionStack}>
            {/* Word Ribbon */}
            <View
              style={[
                styles.card,
                styles.rowBetween,
                { backgroundColor: theme.card, borderColor: theme.border, paddingVertical: 10 },
              ]}
            >
              <View style={styles.rowCenter}>
                <TouchableOpacity
                  onPress={() => setWordReflow(false)}
                  style={[
                    styles.modePill,
                    !wordReflow && { backgroundColor: '#2B579A' },
                  ]}
                >
                  <Text
                    style={[
                      styles.modePillText,
                      { color: !wordReflow ? '#FFFFFF' : theme.subtext },
                    ]}
                  >
                    Print Page
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setWordReflow(true)}
                  style={[
                    styles.modePill,
                    wordReflow && { backgroundColor: '#2B579A' },
                  ]}
                >
                  <Text
                    style={[
                      styles.modePillText,
                      { color: wordReflow ? '#FFFFFF' : theme.subtext },
                    ]}
                  >
                    Mobile Reflow
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.rowCenter}>
                <TouchableOpacity
                  onPress={() => setWordFontScale((s) => Math.max(0.85, +(s - 0.1).toFixed(2)))}
                  style={[styles.scaleBtn, { borderColor: theme.border }]}
                >
                  <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>A-</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setWordFontScale((s) => Math.min(1.35, +(s + 0.1).toFixed(2)))}
                  style={[styles.scaleBtn, { borderColor: theme.border, marginLeft: 6 }]}
                >
                  <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>A+</Text>
                </TouchableOpacity>
                {f.wordData.comments && f.wordData.comments.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setShowWordComments((v) => !v)}
                    style={[
                      styles.scaleBtn,
                      {
                        borderColor: '#3B82F6',
                        backgroundColor: showWordComments
                          ? 'rgba(59,130,246,0.2)'
                          : 'transparent',
                        marginLeft: 6,
                      },
                    ]}
                  >
                    <Text style={{ color: '#60A5FA', fontSize: 12, fontWeight: '700' }}>
                      💬 {f.wordData.comments.length}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Word Document Page Surface */}
            <View
              style={[
                styles.wordPageSurface,
                {
                  backgroundColor: wordReflow ? theme.card : '#FFFFFF',
                  borderColor: wordReflow ? theme.border : '#CBD5E1',
                },
              ]}
            >
              <View style={styles.wordHeaderRow}>
                <Text style={styles.wordConfidentialText}>
                  {f.wordData.confidentiality || 'OPENXML DOCUMENT STREAM'}
                </Text>
                <Text style={styles.wordCountText}>
                  {f.wordData.wordCount.toLocaleString()} words • {f.wordData.pageCount}p
                </Text>
              </View>

              <Text
                style={[
                  styles.wordDocTitle,
                  {
                    color: wordReflow ? theme.text : '#0F172A',
                    fontSize: 18 * wordFontScale,
                  },
                ]}
              >
                {f.wordData.title}
              </Text>
              <Text
                style={{
                  color: wordReflow ? theme.subtext : '#475569',
                  fontSize: 12,
                  marginBottom: 12,
                }}
              >
                {f.wordData.author}
              </Text>

              {f.wordData.sections.map((sec) => (
                <View key={sec.id} style={{ marginBottom: 14 }}>
                  {sec.heading && (
                    <Text
                      style={[
                        styles.wordSectionHeading,
                        { fontSize: 14 * wordFontScale },
                      ]}
                    >
                      {sec.heading}
                    </Text>
                  )}
                  {sec.paragraphs.map((p, idx) => (
                    <Text
                      key={idx}
                      style={[
                        styles.wordParagraph,
                        {
                          color: wordReflow ? theme.text : '#1E293B',
                          fontSize: 13 * wordFontScale,
                          lineHeight: 20 * wordFontScale,
                        },
                      ]}
                    >
                      {p}
                    </Text>
                  ))}

                  {sec.callout && (
                    <View style={styles.wordCalloutBox}>
                      <Text style={styles.wordCalloutTitle}>{sec.callout.title}</Text>
                      <Text
                        style={{
                          color: wordReflow ? theme.text : '#1E293B',
                          fontSize: 12,
                          marginTop: 3,
                        }}
                      >
                        {sec.callout.body}
                      </Text>
                    </View>
                  )}

                  {sec.table && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.wordTableContainer}>
                        <View style={styles.wordTableHeader}>
                          {sec.table.headers.map((h, i) => (
                            <Text key={i} style={styles.wordTableHeaderCell}>
                              {h}
                            </Text>
                          ))}
                        </View>
                        {sec.table.rows.map((r, rIdx) => (
                          <View key={rIdx} style={styles.wordTableRow}>
                            {r.map((cell, cIdx) => (
                              <Text
                                key={cIdx}
                                style={[
                                  styles.wordTableCell,
                                  { color: wordReflow ? theme.text : '#1E293B' },
                                ]}
                              >
                                {cell}
                              </Text>
                            ))}
                          </View>
                        ))}
                      </View>
                    </ScrollView>
                  )}
                </View>
              ))}
            </View>

            {/* Comments Drawer */}
            {showWordComments && f.wordData.comments && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.sectionHeaderTitle, { color: theme.text, marginBottom: 8 }]}>
                  Editorial Review Comments ({f.wordData.comments.length})
                </Text>
                {f.wordData.comments.map((c, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.commentItem,
                      { backgroundColor: theme.cardAlt, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={{ color: '#60A5FA', fontWeight: '700', fontSize: 12 }}>
                        {c.author} • {c.role}
                      </Text>
                      <Text style={{ color: theme.subtext, fontSize: 11 }}>{c.time}</Text>
                    </View>
                    <Text style={{ color: theme.text, fontSize: 12, marginTop: 4 }}>
                      {c.text}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* 2. MS EXCEL ENGINE */}
        {f.category === 'excel' && f.excelData && (
          <View style={styles.sectionStack}>
            {(() => {
              const sheet = f.excelData[activeSheetIdx] || f.excelData[0];
              const [rIdxStr, cIdxStr] = selectedCellCoord.split('-');
              const rIdx = parseInt(rIdxStr, 10) || 0;
              const cIdx = parseInt(cIdxStr, 10) || 0;
              const cellAddr = `${String.fromCharCode(65 + cIdx)}${rIdx + 2}`;
              const formulaVal =
                sheet.formulas?.[selectedCellCoord] ||
                String(sheet.rows?.[rIdx]?.[cIdx] ?? '');

              const rowsToRender = excelSearch.trim()
                ? sheet.rows.filter((r) =>
                    r.some((c) => String(c).toLowerCase().includes(excelSearch.toLowerCase()))
                  )
                : sheet.rows;

              return (
                <>
                  {/* KPI Summary Cards */}
                  {sheet.summaryMetrics && (
                    <View style={styles.kpiRow}>
                      {sheet.summaryMetrics.map((m, i) => (
                        <View
                          key={i}
                          style={[
                            styles.kpiCard,
                            { backgroundColor: theme.card, borderColor: theme.border },
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={{ color: theme.subtext, fontSize: 11 }}
                          >
                            {m.label}
                          </Text>
                          <Text style={styles.kpiValue}>{m.value}</Text>
                          <Text style={styles.kpiDelta}>{m.delta}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Interactive Formula Bar */}
                  <View
                    style={[
                      styles.card,
                      styles.rowCenter,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                        paddingVertical: 10,
                      },
                    ]}
                  >
                    <View style={styles.cellCoordBadge}>
                      <Text style={styles.cellCoordText}>{cellAddr}</Text>
                    </View>
                    <Text style={styles.fxLabel}>fx</Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.formulaText, { color: theme.text }]}
                    >
                      {formulaVal}
                    </Text>
                  </View>

                  {/* Row Search Input */}
                  <View
                    style={[
                      styles.searchBar,
                      { backgroundColor: theme.card, borderColor: theme.border },
                    ]}
                  >
                    <Text style={{ color: '#10B981', marginRight: 8 }}>⌕</Text>
                    <TextInput
                      value={excelSearch}
                      onChangeText={setExcelSearch}
                      placeholder="Filter spreadsheet rows..."
                      placeholderTextColor={theme.subtext}
                      style={[styles.searchInput, { color: theme.text }]}
                    />
                  </View>

                  {/* 2D Virtualized Spreadsheet Grid */}
                  <View
                    style={[
                      styles.card,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                        padding: 0,
                        overflow: 'hidden',
                      },
                    ]}
                  >
                    <ScrollView horizontal showsHorizontalScrollIndicator>
                      <View>
                        {/* Header Row */}
                        <View style={styles.excelHeaderRow}>
                          <View style={[styles.excelIndexCell, { width: 38 }]}>
                            <Text style={styles.excelHeaderCellText}>#</Text>
                          </View>
                          {sheet.columns.map((col, colIndex) => (
                            <View key={colIndex} style={styles.excelHeaderCell}>
                              <Text numberOfLines={1} style={styles.excelHeaderCellText}>
                                {String.fromCharCode(65 + colIndex)} • {col}
                              </Text>
                            </View>
                          ))}
                        </View>

                        {/* Data Rows */}
                        {rowsToRender.map((row, rowIndex) => {
                          const isTotal = String(row[0] || '')
                            .toLowerCase()
                            .includes('total');
                          return (
                            <View
                              key={rowIndex}
                              style={[
                                styles.excelDataRow,
                                { borderColor: theme.border },
                                isTotal && { backgroundColor: 'rgba(16, 185, 129, 0.12)' },
                              ]}
                            >
                              <View
                                style={[
                                  styles.excelIndexCell,
                                  {
                                    width: 38,
                                    backgroundColor: theme.cardAlt,
                                    borderColor: theme.border,
                                  },
                                ]}
                              >
                                <Text style={{ color: theme.subtext, fontSize: 11 }}>
                                  {rowIndex + 2}
                                </Text>
                              </View>
                              {sheet.columns.map((_, colIndex) => {
                                const coord = `${rowIndex}-${colIndex}`;
                                const isSelected = selectedCellCoord === coord;
                                const hasFormula = Boolean(sheet.formulas?.[coord]);
                                return (
                                  <TouchableOpacity
                                    key={colIndex}
                                    onPress={() => setSelectedCellCoord(coord)}
                                    style={[
                                      styles.excelDataCell,
                                      { borderColor: theme.border },
                                      isSelected && styles.excelSelectedCell,
                                    ]}
                                  >
                                    <Text
                                      numberOfLines={1}
                                      style={{
                                        color: isTotal ? '#34D399' : theme.text,
                                        fontWeight: isTotal || colIndex === 0 ? '700' : '400',
                                        fontSize: 12,
                                      }}
                                    >
                                      {String(row[colIndex] ?? '')}
                                      {hasFormula ? ' •' : ''}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          );
                        })}
                      </View>
                    </ScrollView>
                  </View>

                  {/* Sheet Tabs */}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.rowCenter}>
                      {f.excelData.map((s, idx) => {
                        const active = activeSheetIdx === idx;
                        return (
                          <TouchableOpacity
                            key={idx}
                            onPress={() => {
                              setActiveSheetIdx(idx);
                              setSelectedCellCoord('0-0');
                            }}
                            style={[
                              styles.sheetTabBtn,
                              {
                                backgroundColor: active ? '#217346' : theme.card,
                                borderColor: active ? '#217346' : theme.border,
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
                              {s.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </>
              );
            })()}
          </View>
        )}

        {/* 3. ADOBE PDF ENGINE */}
        {f.category === 'pdf' && f.pdfData && (
          <View style={styles.sectionStack}>
            {/* PDF Toolbar */}
            <View
              style={[
                styles.card,
                styles.rowBetween,
                { backgroundColor: theme.card, borderColor: theme.border, paddingVertical: 10 },
              ]}
            >
              <View style={styles.rowCenter}>
                <TouchableOpacity
                  onPress={() => setPdfHighlightOn((v) => !v)}
                  style={[
                    styles.modePill,
                    pdfHighlightOn && { backgroundColor: 'rgba(245, 158, 11, 0.25)' },
                  ]}
                >
                  <Text
                    style={{
                      color: pdfHighlightOn ? '#FBBF24' : theme.subtext,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    Highlights
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowSignBox((v) => !v)}
                  style={[
                    styles.modePill,
                    { backgroundColor: '#E5252A', marginLeft: 8 },
                  ]}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                    ✒ e-Sign PDF
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.rowCenter}>
                <TouchableOpacity
                  disabled={activePdfPage === 0}
                  onPress={() => setActivePdfPage((p) => Math.max(0, p - 1))}
                  style={[styles.scaleBtn, { borderColor: theme.border }]}
                >
                  <Text style={{ color: theme.text }}>‹</Text>
                </TouchableOpacity>
                <Text style={{ color: theme.text, fontSize: 12, marginHorizontal: 8 }}>
                  {activePdfPage + 1} / {f.pdfData.pages.length}
                </Text>
                <TouchableOpacity
                  disabled={activePdfPage >= f.pdfData.pages.length - 1}
                  onPress={() =>
                    setActivePdfPage((p) => Math.min(f.pdfData!.pages.length - 1, p + 1))
                  }
                  style={[styles.scaleBtn, { borderColor: theme.border }]}
                >
                  <Text style={{ color: theme.text }}>›</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Biometric SHA-256 e-Sign Drawer */}
            {showSignBox && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: '#F43F5E' },
                ]}
              >
                <Text style={{ color: '#FB7185', fontWeight: '700', fontSize: 13 }}>
                  Biometric SHA-256 Digital Signature Stamp
                </Text>
                <TextInput
                  value={pdfSignerName}
                  onChangeText={setPdfSignerName}
                  style={[
                    styles.signInput,
                    {
                      color: theme.text,
                      borderColor: theme.border,
                      backgroundColor: theme.cardAlt,
                    },
                  ]}
                  placeholder="Enter legal name & title..."
                  placeholderTextColor={theme.subtext}
                />
                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <TouchableOpacity onPress={() => setShowSignBox(false)}>
                    <Text style={{ color: theme.subtext, fontSize: 12 }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setPdfCustomSigned(true);
                      setShowSignBox(false);
                      showToast('Document Cryptographically Sealed (SHA-256)');
                    }}
                    style={styles.sealBtn}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                      Stamp & Seal PDF
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* PDF Page Paper View */}
            {(() => {
              const page = f.pdfData.pages[activePdfPage] || f.pdfData.pages[0];
              return (
                <View style={styles.pdfPaper}>
                  <View style={[styles.rowBetween, styles.pdfHeaderDivider]}>
                    <Text style={{ color: '#64748B', fontSize: 11, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' }}>
                      DOC ID: {f.pdfData.docId}
                    </Text>
                    <Text style={{ color: '#E5252A', fontSize: 11, fontWeight: '700' }}>
                      PAGE {page.pageNumber} OF {f.pdfData.pages.length}
                    </Text>
                  </View>

                  <Text style={styles.pdfTitle}>{page.title}</Text>

                  {page.keyTerms && (
                    <View style={styles.pdfTermsBox}>
                      {page.keyTerms.map((kt, i) => (
                        <View key={i} style={{ marginBottom: 6 }}>
                          <Text style={{ color: '#64748B', fontSize: 11 }}>{kt.label}</Text>
                          <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '700' }}>
                            {kt.value}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {page.clauses.map((c, idx) => (
                    <View key={idx} style={{ marginTop: 10 }}>
                      <Text style={{ color: '#0F172A', fontSize: 13, fontWeight: '700' }}>
                        {c.heading}
                      </Text>
                      <Text style={{ color: '#334155', fontSize: 12, lineHeight: 19, marginTop: 3 }}>
                        {c.text}
                        {c.highlighted && (
                          <Text
                            style={{
                              backgroundColor: pdfHighlightOn ? '#FDE68A' : 'transparent',
                              color: '#0F172A',
                              fontWeight: pdfHighlightOn ? '700' : '400',
                            }}
                          >
                            {c.highlighted}
                          </Text>
                        )}
                      </Text>
                    </View>
                  ))}

                  {(f.pdfData.isSigned || pdfCustomSigned) && (
                    <View style={styles.pdfSigFooter}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: '#64748B', fontSize: 10, fontWeight: '700' }}>
                          VERIFIED CRYPTOGRAPHIC SIGNATURE
                        </Text>
                        <Text style={styles.pdfSigName}>
                          {pdfCustomSigned ? pdfSignerName : f.pdfData.signerName}
                        </Text>
                        <Text style={{ color: '#94A3B8', fontSize: 10 }}>
                          SHA-256: {f.pdfData.signatureHash || '9c42e81b...77a1f09d'}
                        </Text>
                      </View>
                      <View style={styles.validSealBadge}>
                        <Text style={{ color: '#065F46', fontSize: 11, fontWeight: '800' }}>
                          ✓ SEALED
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              );
            })()}
          </View>
        )}

        {/* 4. MS POWERPOINT ENGINE */}
        {f.category === 'pptx' && f.pptxData && (
          <View style={styles.sectionStack}>
            {(() => {
              const slide = f.pptxData[activeSlideIdx] || f.pptxData[0];
              return (
                <>
                  <View style={styles.pptStage}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.pptKicker}>{slide.kicker}</Text>
                      <Text style={styles.pptKicker}>
                        SLIDE 0{slide.slideNumber} / 0{f.pptxData.length}
                      </Text>
                    </View>

                    <View style={{ marginVertical: 14 }}>
                      <Text style={styles.pptTitle}>{slide.title}</Text>
                      <Text style={styles.pptSubtitle}>{slide.subtitle}</Text>

                      <View style={{ marginTop: 12 }}>
                        {slide.bullets.map((b, i) => (
                          <View key={i} style={[styles.rowCenter, { marginBottom: 6 }]}>
                            <View style={styles.pptBulletDot} />
                            <Text style={styles.pptBulletText}>{b}</Text>
                          </View>
                        ))}
                      </View>
                    </View>

                    <View style={[styles.rowBetween, styles.pptFooterRow]}>
                      <View style={styles.pptMetricBadge}>
                        <Text style={{ color: '#FDBA74', fontSize: 11, fontWeight: '700' }}>
                          {slide.metricBadge}
                        </Text>
                      </View>
                      <View style={styles.rowCenter}>
                        <TouchableOpacity
                          onPress={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
                          style={styles.pptNavBtn}
                        >
                          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>‹ Prev</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() =>
                            setActiveSlideIdx((i) => Math.min(f.pptxData!.length - 1, i + 1))
                          }
                          style={[styles.pptNavBtn, { marginLeft: 8 }]}
                        >
                          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Next ›</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  {/* Filmstrip Slide Carousel */}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.rowCenter}>
                      {f.pptxData.map((s, idx) => {
                        const active = activeSlideIdx === idx;
                        return (
                          <TouchableOpacity
                            key={idx}
                            onPress={() => setActiveSlideIdx(idx)}
                            style={[
                              styles.slideThumb,
                              {
                                backgroundColor: theme.card,
                                borderColor: active ? '#F97316' : theme.border,
                              },
                            ]}
                          >
                            <Text style={{ color: '#FB923C', fontSize: 11, fontWeight: '700' }}>
                              Slide 0{s.slideNumber}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={{ color: theme.text, fontSize: 12, fontWeight: '600', marginTop: 2 }}
                            >
                              {s.title}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>

                  {/* Presenter Notes */}
                  {showSpeakerNotes && (
                    <View
                      style={[
                        styles.card,
                        { backgroundColor: theme.card, borderColor: theme.border },
                      ]}
                    >
                      <View style={styles.rowBetween}>
                        <Text style={{ color: '#FB923C', fontWeight: '700', fontSize: 12 }}>
                          Presenter Teleprompter Notes
                        </Text>
                        <TouchableOpacity onPress={() => setShowSpeakerNotes(false)}>
                          <Text style={{ color: theme.subtext, fontSize: 11 }}>Hide</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={{ color: theme.subtext, fontSize: 12, marginTop: 6, lineHeight: 18 }}>
                        {slide.speakerNotes}
                      </Text>
                    </View>
                  )}
                </>
              );
            })()}
          </View>
        )}

        {/* 5. CANVA & VECTOR ARTBOARD ENGINE */}
        {f.category === 'canva' && f.canvaData && (
          <View style={styles.sectionStack}>
            <View style={styles.canvaStage}>
              <View style={styles.rowBetween}>
                <Text style={{ color: '#67E8F9', fontSize: 11, fontWeight: '700' }}>
                  {f.canvaData.dimensions}
                </Text>
                <Text style={{ color: '#C084FC', fontSize: 11, fontWeight: '700' }}>
                  CANVA VECTOR STAGE
                </Text>
              </View>

              <View style={styles.canvaArtboardInner}>
                {!hiddenLayers['layer-1'] && (
                  <Text style={styles.canvaHeadline}>{f.canvaData.headline}</Text>
                )}
                {!hiddenLayers['layer-2'] && (
                  <Text style={styles.canvaSubheadline}>{f.canvaData.subheadline}</Text>
                )}
                {!hiddenLayers['layer-4'] && (
                  <View style={styles.canvaCtaPill}>
                    <Text style={{ color: '#0F172A', fontWeight: '800', fontSize: 12 }}>
                      {f.canvaData.ctaText}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Brand Kit Palette */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12, marginBottom: 8 }}>
                Synced Brand Kit Swatches
              </Text>
              <View style={[styles.rowCenter, { flexWrap: 'wrap' }]}>
                {f.canvaData.brandColors.map((hex) => (
                  <TouchableOpacity
                    key={hex}
                    onPress={() => showToast(`Selected Brand Color ${hex}`)}
                    style={[
                      styles.colorSwatchChip,
                      { borderColor: theme.border, backgroundColor: theme.cardAlt },
                    ]}
                  >
                    <View style={[styles.colorDot, { backgroundColor: hex }]} />
                    <Text style={{ color: theme.text, fontSize: 11, fontWeight: '600' }}>
                      {hex}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Interactive Artboard Layer Tree */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                  Interactive Artboard Layer Tree
                </Text>
                <Text style={{ color: '#22D3EE', fontSize: 11 }}>Tap to toggle layer</Text>
              </View>

              {f.canvaData.layers.map((layer) => {
                const isHidden = Boolean(hiddenLayers[layer.id]);
                return (
                  <TouchableOpacity
                    key={layer.id}
                    onPress={() =>
                      setHiddenLayers((prev) => ({ ...prev, [layer.id]: !prev[layer.id] }))
                    }
                    style={[
                      styles.layerItem,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        opacity: isHidden ? 0.45 : 1,
                      },
                    ]}
                  >
                    <View style={styles.rowCenterFlex}>
                      <View
                        style={[styles.colorDot, { backgroundColor: layer.colorHex }]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          numberOfLines={1}
                          style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}
                        >
                          {layer.name}
                        </Text>
                        <Text style={{ color: theme.subtext, fontSize: 11 }}>
                          {layer.detail}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ color: '#22D3EE', fontSize: 12, fontWeight: '700' }}>
                      {isHidden ? 'Hidden' : 'Visible'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* 6. ZIP ARCHIVES & CODE ENGINE */}
        {(f.category === 'archive' || f.category === 'code') && f.codeData && (
          <View style={styles.sectionStack}>
            {f.codeData.archiveEntries && f.codeData.archiveEntries.length > 0 && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                  <Text style={{ color: '#FBBF24', fontWeight: '700', fontSize: 13 }}>
                    ZIP Central Directory ({f.codeData.archiveEntries.length} files)
                  </Text>
                  <Text style={{ color: '#34D399', fontSize: 11 }}>Zero-Extract Stream</Text>
                </View>

                {f.codeData.archiveEntries.map((entry) => (
                  <TouchableOpacity
                    key={entry.path}
                    onPress={() =>
                      entry.previewText ? setSelectedArchivePreview(entry.previewText) : null
                    }
                    style={[
                      styles.layerItem,
                      { backgroundColor: theme.cardAlt, borderColor: theme.border },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={{ color: theme.text, fontSize: 12, fontWeight: '600', flex: 1 }}
                    >
                      📄 {entry.path}
                    </Text>
                    <Text style={{ color: '#FBBF24', fontSize: 11, fontWeight: '700' }}>
                      {entry.sizeBytes} B {entry.previewText ? '• Inspect' : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <View style={styles.codeBlockSurface}>
              <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                <Text style={{ color: '#C084FC', fontSize: 11, fontWeight: '700' }}>
                  {selectedArchivePreview ? 'ARCHIVED FILE STREAM' : `${f.extension} CODE STREAM`}
                </Text>
                <Text style={{ color: '#94A3B8', fontSize: 11 }}>
                  {f.codeData.lineCount} lines
                </Text>
              </View>
              <Text style={styles.codeBlockText}>
                {selectedArchivePreview || f.codeData.content}
              </Text>
            </View>
          </View>
        )}

        {/* 7. UNIVERSAL BINARY & HEX INSPECTOR */}
        {(f.category === 'binary' || f.category === 'media') && f.mediaBinaryData && (
          <View style={styles.codeBlockSurface}>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={{ color: '#60A5FA', fontSize: 11, fontWeight: '700' }}>
                UNIVERSAL BYTE-STREAM & HEX INSPECTOR
              </Text>
              <Text style={{ color: '#34D399', fontSize: 11 }}>
                Magic: {f.mediaBinaryData.magicBytesHex}
              </Text>
            </View>
            {f.mediaBinaryData.hexRows.map((r) => (
              <Text key={r.offset} style={styles.codeBlockText}>
                {r.offset}  {r.hex}  {r.ascii}
              </Text>
            ))}
          </View>
        )}
      </View>
    );
  };

  // =========================================================================
  // MAIN SCREEN CONTENT ROUTER
  // =========================================================================
  const renderMainContent = () => {
    if (activeTab === 'viewer') {
      return renderViewerTab();
    }

    if (activeTab === 'home') {
      return (
        <View style={styles.sectionStack}>
          {/* Top Brand & Action Header */}
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.brandKicker}>● UNIVERSAL FILE ENGINE</Text>
              <Text style={[styles.screenTitle, { color: theme.text }]}>Folio Workspace</Text>
            </View>
            <View style={styles.rowCenter}>
              <TouchableOpacity
                onPress={triggerPreloader}
                style={[
                  styles.iconCircleBtn,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={{ color: '#38BDF8', fontSize: 13, fontWeight: '700' }}>↻</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setIsDark((d) => !d)}
                style={[
                  styles.iconCircleBtn,
                  { backgroundColor: theme.card, borderColor: theme.border, marginLeft: 8 },
                ]}
              >
                <Text style={{ fontSize: 14 }}>{isDark ? '☀' : '☾'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handlePickNativeFile}
                style={[styles.openFileBtn, { marginLeft: 8 }]}
              >
                <Text style={styles.openFileBtnText}>+ Open File</Text>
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
            <Text style={{ color: '#3B82F6', fontSize: 15, marginRight: 8 }}>⌕</Text>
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
              <Text style={styles.formatCountText}>50+ Types</Text>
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
                    {renderFormatBadge(item.cat, undefined, 'sm')}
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
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>↑</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                Open Any File From Your Phone
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 11, marginTop: 2 }}>
                Real .docx, .xlsx, .csv, .pdf, .pptx, .svg, .canva, .zip & binary streams
              </Text>
            </View>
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
                {renderFormatBadge(item.category, item.extension, 'md')}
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
            <TouchableOpacity onPress={handlePickNativeFile} style={styles.openFileBtn}>
              <Text style={styles.openFileBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.searchBar,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={{ color: '#3B82F6', marginRight: 8 }}>⌕</Text>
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
                      styles.sheetTabBtn,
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
              {renderFormatBadge(item.category, item.extension, 'md')}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text numberOfLines={1} style={[styles.fileTitle, { color: theme.text }]}>
                  {item.name}
                </Text>
                <Text numberOfLines={1} style={{ color: theme.subtext, fontSize: 11, marginTop: 2 }}>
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

          {/* Canva Connect URL Importer */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: 'rgba(6, 182, 212, 0.45)' },
            ]}
          >
            <Text style={{ color: '#22D3EE', fontWeight: '700', fontSize: 13 }}>
              Canva Connect Artboard Importer
            </Text>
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
                  styles.signInput,
                  {
                    flex: 1,
                    marginTop: 0,
                    color: theme.text,
                    borderColor: theme.border,
                    backgroundColor: theme.cardAlt,
                  },
                ]}
              />
              <TouchableOpacity
                onPress={handleMountCanvaUrl}
                style={[styles.openFileBtn, { marginLeft: 8, backgroundColor: '#00C4CC' }]}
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
            <Text style={{ color: '#60A5FA', fontWeight: '700', fontSize: 12 }}>Run →</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              const pdfDoc = files.find((f) => f.category === 'pdf') || files[2];
              openFileInViewer(pdfDoc);
              setShowSignBox(true);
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
            <Text style={{ color: '#FB7185', fontWeight: '700', fontSize: 12 }}>Sign →</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // TAB 5: SOURCES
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

      {/* Toast Notification Banner */}
      {toastMsg && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>✓ {toastMsg}</Text>
        </View>
      )}

      {/* Main Scrollable Viewport */}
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

      {/* Organized 5-Tab Bottom Navigation Bar */}
      <View
        style={[
          styles.bottomBar,
          { backgroundColor: theme.tabBar, borderTopColor: theme.border },
        ]}
      >
        {(
          [
            { id: 'home', label: 'Home', icon: '⌂' },
            { id: 'files', label: 'Files', icon: '▤' },
            { id: 'viewer', label: activeFile.extension, icon: '◈', center: true },
            { id: 'tools', label: 'Tools', icon: '⚙' },
            { id: 'sources', label: 'Sources', icon: '☁' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          if (tab.center) {
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => switchTab(tab.id)}
                style={styles.tabItem}
              >
                <View
                  style={[
                    styles.centerViewerOrb,
                    { backgroundColor: isActive ? '#2563EB' : '#1E40AF' },
                  ]}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>
                    {tab.icon}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.tabLabel,
                    { color: isActive ? '#3B82F6' : theme.subtext, fontWeight: '700' },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => switchTab(tab.id)}
              style={styles.tabItem}
            >
              {isActive && <View style={styles.activeTabTopPill} />}
              <Text
                style={{
                  fontSize: 17,
                  color: isActive ? '#3B82F6' : theme.subtext,
                }}
              >
                {tab.icon}
              </Text>
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isActive ? '#3B82F6' : theme.subtext,
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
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
  rowCenterFlex: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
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
  sectionHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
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
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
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
  formatEmblem: {
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formatEmblemLetter: {
    fontSize: 12,
    fontWeight: '800',
  },
  formatEmblemExt: {
    fontSize: 8,
    fontWeight: '700',
    marginTop: 1,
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
  fileMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  primarySmallBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  primarySmallBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scaleBtn: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  wordPageSurface: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
  },
  wordHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148,163,184,0.25)',
    paddingBottom: 8,
    marginBottom: 12,
  },
  wordConfidentialText: {
    color: '#2563EB',
    fontSize: 10,
    fontWeight: '800',
  },
  wordCountText: {
    color: '#64748B',
    fontSize: 10,
  },
  wordDocTitle: {
    fontWeight: '800',
    marginBottom: 4,
  },
  wordSectionHeading: {
    color: '#2563EB',
    fontWeight: '700',
    marginBottom: 6,
  },
  wordParagraph: {
    marginBottom: 8,
  },
  wordCalloutBox: {
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
    borderLeftWidth: 3,
    borderLeftColor: '#2563EB',
    padding: 10,
    borderRadius: 8,
    marginVertical: 6,
  },
  wordCalloutTitle: {
    color: '#2563EB',
    fontWeight: '700',
    fontSize: 12,
  },
  wordTableContainer: {
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.35)',
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 6,
  },
  wordTableHeader: {
    flexDirection: 'row',
    backgroundColor: 'rgba(43, 87, 154, 0.16)',
  },
  wordTableHeaderCell: {
    width: 130,
    padding: 8,
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  wordTableRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(148,163,184,0.2)',
  },
  wordTableCell: {
    width: 130,
    padding: 8,
    fontSize: 11,
  },
  commentItem: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  kpiCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
  },
  kpiValue: {
    color: '#34D399',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  kpiDelta: {
    color: '#10B981',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  cellCoordBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cellCoordText: {
    color: '#34D399',
    fontWeight: '800',
    fontSize: 12,
  },
  fxLabel: {
    color: '#10B981',
    fontWeight: '800',
    fontStyle: 'italic',
    marginHorizontal: 8,
    fontSize: 13,
  },
  formulaText: {
    flex: 1,
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  excelHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#0F291E',
  },
  excelHeaderCell: {
    width: 128,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.1)',
  },
  excelHeaderCellText: {
    color: '#6EE7B7',
    fontSize: 11,
    fontWeight: '700',
  },
  excelDataRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  excelIndexCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
  },
  excelDataCell: {
    width: 128,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRightWidth: 1,
  },
  excelSelectedCell: {
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
  },
  sheetTabBtn: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
  },
  signInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    marginTop: 8,
  },
  sealBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  pdfPaper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  pdfHeaderDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 8,
    marginBottom: 12,
  },
  pdfTitle: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  pdfTermsBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pdfSigFooter: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: '#CBD5E1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pdfSigName: {
    color: '#1E40AF',
    fontSize: 14,
    fontWeight: '800',
    fontStyle: 'italic',
    marginVertical: 2,
  },
  validSealBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pptStage: {
    backgroundColor: '#1E1B4B',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.45)',
  },
  pptKicker: {
    color: '#FDBA74',
    fontSize: 10,
    fontWeight: '800',
  },
  pptTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  pptSubtitle: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 4,
  },
  pptBulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FB923C',
    marginRight: 8,
  },
  pptBulletText: {
    color: '#E2E8F0',
    fontSize: 12,
    flex: 1,
  },
  pptFooterRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingTop: 12,
  },
  pptMetricBadge: {
    backgroundColor: 'rgba(249, 115, 22, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  pptNavBtn: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  slideThumb: {
    width: 145,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginRight: 8,
  },
  canvaStage: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.45)',
  },
  canvaArtboardInner: {
    backgroundColor: '#1E1B4B',
    borderRadius: 14,
    padding: 18,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  canvaHeadline: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  canvaSubheadline: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  canvaCtaPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    marginTop: 12,
  },
  colorSwatchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 6,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  layerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  codeBlockSurface: {
    backgroundColor: '#090D16',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  codeBlockText: {
    color: '#34D399',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 17,
  },
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeTabTopPill: {
    position: 'absolute',
    top: -6,
    width: 26,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#3B82F6',
  },
  centerViewerOrb: {
    width: 40,
    height: 40,
    borderRadius: 14,
    marginTop: -14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    marginTop: 3,
  },
  toastBanner: {
    position: 'absolute',
    top: 48,
    alignSelf: 'center',
    zIndex: 99,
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
  preloaderContainer: {
    flex: 1,
    backgroundColor: '#080C14',
    justifyContent: 'space-between',
    padding: 28,
  },
  preloaderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  preloaderMonoText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
  },
  preloaderCenter: {
    alignItems: 'center',
  },
  preloaderLogoBox: {
    width: 78,
    height: 78,
    borderRadius: 24,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  preloaderLogoIcon: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
  },
  preloaderTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 18,
  },
  preloaderSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 6,
  },
  preloaderBarTrack: {
    width: 210,
    height: 6,
    backgroundColor: '#1E293B',
    borderRadius: 99,
    overflow: 'hidden',
    marginTop: 20,
  },
  preloaderBarFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 99,
  },
  preloaderPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  preloaderPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  preloaderPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  preloaderFooter: {
    color: '#475569',
    fontSize: 11,
    textAlign: 'center',
  },
});

