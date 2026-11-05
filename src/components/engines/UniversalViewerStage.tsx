import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { UniversalFileItem } from '../../core/file-types';
import {
  CONVERTIBLE_TARGETS,
  ConvertibleTargetFormat,
  exportAndShareConvertedFile,
} from '../../core/format-converter';
import { AppThemeColors, MONO_FONT } from '../../theme/theme';
import { FormatEmblem } from '../icons/FormatEmblem';

interface UniversalViewerStageProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  onBack: () => void;
  onConvertFormat: (
    sourceFile: UniversalFileItem,
    targetFormat: ConvertibleTargetFormat
  ) => void;
  onShowToast: (msg: string) => void;
}

type CamScannerFilterMode =
  | 'magic'
  | 'original'
  | 'bw'
  | 'grayscale'
  | 'night';

const CAMSCANNER_FILTERS: {
  id: CamScannerFilterMode;
  label: string;
  paperBg: string;
  paperBorder: string;
  titleColor: string;
  bodyColor: string;
  mutedColor: string;
  accentColor: string;
  highlightBg: string;
  badgeLabel: string;
}[] = [
  {
    id: 'magic',
    label: 'Magic Color',
    paperBg: '#FFFFFF',
    paperBorder: '#D4D4D8',
    titleColor: '#09090B',
    bodyColor: '#27272A',
    mutedColor: '#71717A',
    accentColor: '#E11D48',
    highlightBg: '#FEF08A',
    badgeLabel: 'MAGIC COLOR // 300 DPI',
  },
  {
    id: 'original',
    label: 'Original',
    paperBg: '#FAF8F5',
    paperBorder: '#E4E0D8',
    titleColor: '#1C1917',
    bodyColor: '#292524',
    mutedColor: '#78716C',
    accentColor: '#B45309',
    highlightBg: '#FDE68A',
    badgeLabel: 'ORIGINAL PAPER // RAW',
  },
  {
    id: 'bw',
    label: 'B&W Sharp',
    paperBg: '#FFFFFF',
    paperBorder: '#A1A1AA',
    titleColor: '#000000',
    bodyColor: '#09090B',
    mutedColor: '#52525B',
    accentColor: '#000000',
    highlightBg: '#E4E4E7',
    badgeLabel: 'B&W HIGH CONTRAST',
  },
  {
    id: 'grayscale',
    label: 'Grayscale',
    paperBg: '#F4F4F5',
    paperBorder: '#D4D4D8',
    titleColor: '#18181B',
    bodyColor: '#27272A',
    mutedColor: '#71717A',
    accentColor: '#3F3F46',
    highlightBg: '#E4E4E7',
    badgeLabel: 'GRAYSCALE // 240 DPI',
  },
  {
    id: 'night',
    label: 'Carbon Dark',
    paperBg: '#121215',
    paperBorder: '#27272A',
    titleColor: '#FAFAFA',
    bodyColor: '#D4D4D8',
    mutedColor: '#71717A',
    accentColor: '#3B82F6',
    highlightBg: 'rgba(59, 130, 246, 0.24)',
    badgeLabel: 'CARBON DARK // INVERTED',
  },
];

export const UniversalViewerStage: React.FC<UniversalViewerStageProps> = ({
  file,
  theme,
  onBack,
  onConvertFormat,
  onShowToast,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const isCompact = windowWidth < 380;
  const isMobile = windowWidth < 680;

  // Word state
  const [wordReflow, setWordReflow] = useState(false);
  const [wordFontScale, setWordFontScale] = useState(1);
  const [showWordComments, setShowWordComments] = useState(false);

  // Excel state
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [selectedCellCoord, setSelectedCellCoord] = useState('0-4');
  const [excelSearch, setExcelSearch] = useState('');

  // PDF CamScanner state
  const [activePdfPage, setActivePdfPage] = useState(0);
  const [scanFilter, setScanFilter] = useState<CamScannerFilterMode>('magic');
  const [pdfZoom, setPdfZoom] = useState(1);
  const [pdfViewMode, setPdfViewMode] = useState<'camscanner' | 'native'>(
    'camscanner'
  );
  const [isExporting, setIsExporting] = useState(false);
  const [pdfHighlightOn, setPdfHighlightOn] = useState(true);
  const [pdfCustomSigned, setPdfCustomSigned] = useState(false);
  const [pdfSignerName, setPdfSignerName] = useState(
    'Fardin • Principal Executive'
  );
  const [showSignBox, setShowSignBox] = useState(false);
  const [showOcrDrawer, setShowOcrDrawer] = useState(false);

  // PPTX state
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);

  // Canva state
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});

  // Archive / Code state
  const [selectedArchivePreview, setSelectedArchivePreview] = useState<
    string | null
  >(null);

  const availableTargets = CONVERTIBLE_TARGETS.filter(
    (t) => t.format !== file.category
  );

  const activeScanStyle =
    CAMSCANNER_FILTERS.find((f) => f.id === scanFilter) ||
    CAMSCANNER_FILTERS[0];

  return (
    <View style={styles.container}>
      {/* 1. Inspector Document Header */}
      <View
        style={[
          styles.headerCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.rowCenterFlex}>
            <TouchableOpacity
              onPress={onBack}
              activeOpacity={0.75}
              style={[
                styles.backBtn,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <Feather name="arrow-left" size={15} color={theme.text} />
            </TouchableOpacity>
            <FormatEmblem
              category={file.category}
              extension={file.extension}
              size="sm"
            />
            <View style={styles.docTitleCol}>
              <Text
                numberOfLines={1}
                style={[styles.docTitle, { color: theme.text }]}
              >
                {file.name}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.docMetaMono, { color: theme.muted }]}
              >
                {file.extension} • {file.sizeFormatted} • {file.openLatencyMs}ms
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={async () => {
              if (isExporting) return;
              setIsExporting(true);
              onShowToast(`Building ${file.extension}...`);
              const target = (
                ['pdf', 'word', 'pptx', 'excel'].includes(file.category)
                  ? file.category
                  : 'pdf'
              ) as ConvertibleTargetFormat;
              const res = await exportAndShareConvertedFile(file, target);
              setIsExporting(false);
              onShowToast(res.message);
            }}
            activeOpacity={0.8}
            style={[
              styles.exportBtn,
              {
                backgroundColor: isExporting ? theme.cardAlt : theme.primaryBg,
              },
            ]}
          >
            <Feather
              name="share"
              size={13}
              color={isExporting ? theme.subtext : theme.primaryText}
            />
            <Text
              style={[
                styles.exportBtnText,
                { color: isExporting ? theme.subtext : theme.primaryText },
              ]}
            >
              {isExporting ? 'Saving...' : 'Export'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bidirectional Format Compiler Strip */}
        <View
          style={[styles.converterStrip, { borderTopColor: theme.border }]}
        >
          <Text style={[styles.converterStripLabel, { color: theme.muted }]}>
            COMPILE:
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.converterPillsRow}
          >
            {availableTargets.map((target) => (
              <TouchableOpacity
                key={target.format}
                activeOpacity={0.78}
                onPress={() => onConvertFormat(file, target.format)}
                style={[
                  styles.convertChip,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.convertChipText, { color: theme.text }]}>
                  {file.extension} → {target.ext}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* =====================================================================
          ENGINE 1: ADOBE PDF — CAMSCANNER PRO HD READER & OCR ENGINE
      ===================================================================== */}
      {file.category === 'pdf' && file.pdfData && (
        <View style={styles.engineStack}>
          {/* CamScanner Filter & Action Toolbar */}
          <View
            style={[
              styles.controlBarCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={styles.toolbarWrapRow}>
              <View style={styles.rowCenter}>
                <MaterialCommunityIcons
                  name="line-scan"
                  size={15}
                  color={theme.text}
                />
                <Text style={[styles.toolbarTitle, { color: theme.text }]}>
                  Scanner &amp; OCR Pipeline
                </Text>
              </View>

              <View style={styles.rowCenterGap}>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => setShowOcrDrawer((v) => !v)}
                  style={[
                    styles.toolBtnSm,
                    {
                      backgroundColor: showOcrDrawer
                        ? theme.primaryBg
                        : theme.cardAlt,
                      borderColor: showOcrDrawer
                        ? theme.primaryBg
                        : theme.border,
                    },
                  ]}
                >
                  <Feather
                    name="cpu"
                    size={12}
                    color={showOcrDrawer ? theme.primaryText : theme.text}
                  />
                  <Text
                    style={[
                      styles.toolBtnSmText,
                      {
                        color: showOcrDrawer ? theme.primaryText : theme.text,
                      },
                    ]}
                  >
                    OCR Text
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => setShowSignBox((v) => !v)}
                  style={[
                    styles.toolBtnSm,
                    {
                      backgroundColor: showSignBox
                        ? theme.primaryBg
                        : theme.cardAlt,
                      borderColor: showSignBox ? theme.primaryBg : theme.border,
                    },
                  ]}
                >
                  <Feather
                    name="pen-tool"
                    size={12}
                    color={showSignBox ? theme.primaryText : theme.text}
                  />
                  <Text
                    style={[
                      styles.toolBtnSmText,
                      { color: showSignBox ? theme.primaryText : theme.text },
                    ]}
                  >
                    e-Sign
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 5 CamScanner LUT Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginTop: 10 }}
              contentContainerStyle={{ gap: 6 }}
            >
              {CAMSCANNER_FILTERS.map((fMode) => {
                const isSelected = scanFilter === fMode.id;
                return (
                  <TouchableOpacity
                    key={fMode.id}
                    activeOpacity={0.78}
                    onPress={() => setScanFilter(fMode.id)}
                    style={[
                      styles.filterModeBtn,
                      {
                        backgroundColor: isSelected
                          ? theme.primaryBg
                          : theme.cardAlt,
                        borderColor: isSelected
                          ? theme.primaryBg
                          : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterModeBtnText,
                        {
                          color: isSelected ? theme.primaryText : theme.subtext,
                          fontWeight: isSelected ? '600' : '500',
                        },
                      ]}
                    >
                      {fMode.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* OCR Extracted Text Drawer */}
          {showOcrDrawer && (
            <View
              style={[
                styles.controlBarCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.borderStrong,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                  OCR STREAM // PAGE {activePdfPage + 1}
                </Text>
                <TouchableOpacity onPress={() => onConvertFormat(file, 'word')}>
                  <Text
                    style={{
                      color: theme.text,
                      fontSize: 11.5,
                      fontWeight: '600',
                    }}
                  >
                    Compile to DOCX →
                  </Text>
                </TouchableOpacity>
              </View>
              <Text
                selectable
                style={[styles.ocrTextStream, { color: theme.text }]}
              >
                {(
                  file.pdfData.pages[activePdfPage] || file.pdfData.pages[0]
                ).clauses
                  .map((c) => `${c.heading}\n${c.text}${c.highlighted || ''}`)
                  .join('\n\n')}
              </Text>
            </View>
          )}

          {/* Biometric SHA-256 e-Sign Drawer */}
          {showSignBox && (
            <View
              style={[
                styles.controlBarCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.borderStrong,
                },
              ]}
            >
              <Text style={[styles.toolbarTitle, { color: theme.text }]}>
                SHA-256 Digital Signature Stamp
              </Text>
              <TextInput
                value={pdfSignerName}
                onChangeText={setPdfSignerName}
                style={[
                  styles.signInput,
                  {
                    color: theme.text,
                    borderColor: theme.border,
                    backgroundColor: theme.bg,
                  },
                ]}
                placeholder="Enter full legal name & title..."
                placeholderTextColor={theme.muted}
              />
              <View style={[styles.rowBetween, { marginTop: 10 }]}>
                <TouchableOpacity onPress={() => setShowSignBox(false)}>
                  <Text style={{ color: theme.subtext, fontSize: 12 }}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setPdfCustomSigned(true);
                    setShowSignBox(false);
                    onShowToast('Document sealed with SHA-256 stamp');
                  }}
                  style={[
                    styles.toolBtnSm,
                    {
                      backgroundColor: theme.primaryBg,
                      borderColor: theme.primaryBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.toolBtnSmText,
                      { color: theme.primaryText },
                    ]}
                  >
                    Stamp &amp; Seal
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* CamScanner Viewport Frame */}
          {(() => {
            const page =
              file.pdfData.pages[activePdfPage] || file.pdfData.pages[0];
            return (
              <View
                style={[
                  styles.camScannerStageOuter,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    padding: isCompact ? 10 : 14,
                  },
                ]}
              >
                {/* Responsive Wrapped Status & Zoom Bar (Never Overflows on Mobile) */}
                <View style={styles.scannerControlsWrap}>
                  <View
                    style={[
                      styles.scanBadgePill,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.scanGreenDot,
                        { backgroundColor: theme.success },
                      ]}
                    />
                    <Text
                      style={[styles.scanBadgeText, { color: theme.subtext }]}
                    >
                      {activeScanStyle.badgeLabel}
                    </Text>
                  </View>

                  <View style={styles.scannerRightControls}>
                    {file.rawUri && (
                      <View
                        style={[
                          styles.segmentedControl,
                          {
                            backgroundColor: theme.cardAlt,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <TouchableOpacity
                          onPress={() => setPdfViewMode('camscanner')}
                          style={[
                            styles.segmentItem,
                            pdfViewMode === 'camscanner' && {
                              backgroundColor: theme.primaryBg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.segmentText,
                              {
                                color:
                                  pdfViewMode === 'camscanner'
                                    ? theme.primaryText
                                    : theme.subtext,
                              },
                            ]}
                          >
                            Scan
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => setPdfViewMode('native')}
                          style={[
                            styles.segmentItem,
                            pdfViewMode === 'native' && {
                              backgroundColor: theme.primaryBg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.segmentText,
                              {
                                color:
                                  pdfViewMode === 'native'
                                    ? theme.primaryText
                                    : theme.subtext,
                              },
                            ]}
                          >
                            Native
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    <View
                      style={[
                        styles.segmentedControl,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      {[0.9, 1, 1.15].map((z) => {
                        const active = pdfZoom === z;
                        return (
                          <TouchableOpacity
                            key={z}
                            onPress={() => setPdfZoom(z)}
                            style={[
                              styles.segmentItem,
                              active && { backgroundColor: theme.primaryBg },
                            ]}
                          >
                            <Text
                              style={[
                                styles.segmentText,
                                {
                                  color: active
                                    ? theme.primaryText
                                    : theme.subtext,
                                },
                              ]}
                            >
                              {Math.round(z * 100)}%
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <TouchableOpacity
                      onPress={() => setPdfHighlightOn((v) => !v)}
                      style={[
                        styles.highlightToggleBtn,
                        {
                          backgroundColor: pdfHighlightOn
                            ? 'rgba(234, 179, 8, 0.16)'
                            : theme.cardAlt,
                          borderColor: pdfHighlightOn
                            ? 'rgba(234, 179, 8, 0.45)'
                            : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.highlightToggleText,
                          {
                            color: pdfHighlightOn ? '#FACC15' : theme.muted,
                          },
                        ]}
                      >
                        {pdfHighlightOn ? 'HL: ON' : 'HL: OFF'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {pdfViewMode === 'native' && file.rawUri ? (
                  <View
                    style={[
                      styles.nativePdfContainer,
                      { borderColor: theme.border },
                    ]}
                  >
                    <WebView
                      source={{ uri: file.rawUri }}
                      style={{ flex: 1, backgroundColor: theme.bg }}
                      startInLoadingState
                    />
                  </View>
                ) : (
                  /* Scanned Document Sheet — Responsive Typography Scaling (Zero Clipping) */
                  <View
                    style={[
                      styles.scannedPaperSheet,
                      {
                        backgroundColor: activeScanStyle.paperBg,
                        borderColor: activeScanStyle.paperBorder,
                        padding: isCompact ? 14 : 20,
                      },
                    ]}
                  >
                    {/* Corner Crop Guides */}
                    <View style={[styles.cropCorner, styles.cropTopLeft]} />
                    <View style={[styles.cropCorner, styles.cropTopRight]} />
                    <View style={[styles.cropCorner, styles.cropBottomLeft]} />
                    <View style={[styles.cropCorner, styles.cropBottomRight]} />

                    {/* Document Running Header */}
                    <View
                      style={[
                        styles.rowBetween,
                        styles.pdfSheetHeader,
                        { borderBottomColor: activeScanStyle.paperBorder },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pdfHeaderMono,
                          { color: activeScanStyle.mutedColor },
                        ]}
                      >
                        ID: {file.pdfData.docId}
                      </Text>
                      <Text
                        style={[
                          styles.pdfHeaderMono,
                          { color: activeScanStyle.accentColor },
                        ]}
                      >
                        PAGE {page.pageNumber} / {file.pdfData.pages.length}
                      </Text>
                    </View>

                    {/* Document Title */}
                    <Text
                      style={[
                        styles.pdfSheetTitle,
                        {
                          color: activeScanStyle.titleColor,
                          fontSize: Math.round(15.5 * pdfZoom),
                          lineHeight: Math.round(22 * pdfZoom),
                        },
                      ]}
                    >
                      {page.title}
                    </Text>

                    {/* Key Terms Grid */}
                    {page.keyTerms && (
                      <View
                        style={[
                          styles.pdfTermsBox,
                          {
                            backgroundColor:
                              scanFilter === 'night'
                                ? '#18181B'
                                : 'rgba(113, 113, 122, 0.08)',
                            borderColor: activeScanStyle.paperBorder,
                          },
                        ]}
                      >
                        {page.keyTerms.map((kt, i) => (
                          <View
                            key={i}
                            style={
                              i < page.keyTerms!.length - 1
                                ? { marginBottom: 8 }
                                : undefined
                            }
                          >
                            <Text
                              style={{
                                fontFamily: MONO_FONT,
                                color: activeScanStyle.mutedColor,
                                fontSize: Math.round(10 * pdfZoom),
                              }}
                            >
                              {kt.label.toUpperCase()}
                            </Text>
                            <Text
                              style={{
                                color: activeScanStyle.titleColor,
                                fontSize: Math.round(12.5 * pdfZoom),
                                fontWeight: '600',
                                marginTop: 1,
                              }}
                            >
                              {kt.value}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Scanned Clauses & Paragraphs */}
                    {page.clauses.map((c, idx) => (
                      <View key={idx} style={{ marginTop: 12 }}>
                        <Text
                          style={{
                            color: activeScanStyle.titleColor,
                            fontSize: Math.round(13.5 * pdfZoom),
                            fontWeight: '700',
                          }}
                        >
                          {c.heading}
                        </Text>
                        <Text
                          selectable
                          style={{
                            color: activeScanStyle.bodyColor,
                            fontSize: Math.round(12.5 * pdfZoom),
                            lineHeight: Math.round(20 * pdfZoom),
                            marginTop: 4,
                          }}
                        >
                          {c.text}
                          {c.highlighted && (
                            <Text
                              style={{
                                backgroundColor: pdfHighlightOn
                                  ? activeScanStyle.highlightBg
                                  : 'transparent',
                                color: activeScanStyle.titleColor,
                                fontWeight: pdfHighlightOn ? '600' : '400',
                              }}
                            >
                              {c.highlighted}
                            </Text>
                          )}
                        </Text>
                      </View>
                    ))}

                    {/* Cryptographic Signature Stamp Footer */}
                    {(file.pdfData.isSigned || pdfCustomSigned) && (
                      <View
                        style={[
                          styles.pdfSigFooter,
                          { borderTopColor: activeScanStyle.paperBorder },
                        ]}
                      >
                        <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                          <Text
                            style={{
                              fontFamily: MONO_FONT,
                              color: activeScanStyle.mutedColor,
                              fontSize: 9.5,
                              fontWeight: '600',
                            }}
                          >
                            CRYPTOGRAPHIC SIGNATURE SEAL
                          </Text>
                          <Text
                            style={[
                              styles.pdfSigName,
                              {
                                color:
                                  scanFilter === 'night'
                                    ? '#60A5FA'
                                    : '#1D4ED8',
                              },
                            ]}
                          >
                            {pdfCustomSigned
                              ? pdfSignerName
                              : file.pdfData.signerName}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={{
                              fontFamily: MONO_FONT,
                              color: activeScanStyle.mutedColor,
                              fontSize: 9.5,
                            }}
                          >
                            SHA-256:{' '}
                            {file.pdfData.signatureHash ||
                              '9c42e81b...77a1f09d'}
                          </Text>
                        </View>
                        <View style={[styles.validSealBadge, styles.rowCenter]}>
                          <Feather
                            name="check-circle"
                            size={12}
                            color="#065F46"
                          />
                          <Text
                            style={{
                              fontFamily: MONO_FONT,
                              color: '#065F46',
                              fontSize: 10,
                              fontWeight: '700',
                              marginLeft: 4,
                            }}
                          >
                            VERIFIED
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                )}

                {/* Page Scrubber */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: 12 }}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {file.pdfData.pages.map((p, idx) => {
                    const isCurr = activePdfPage === idx;
                    return (
                      <TouchableOpacity
                        key={p.pageNumber}
                        activeOpacity={0.78}
                        onPress={() => setActivePdfPage(idx)}
                        style={[
                          styles.pageThumbCard,
                          {
                            borderColor: isCurr ? theme.text : theme.border,
                            backgroundColor: isCurr ? theme.cardAlt : theme.bg,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontFamily: MONO_FONT,
                            color: isCurr ? theme.text : theme.muted,
                            fontSize: 10,
                            fontWeight: '600',
                          }}
                        >
                          PAGE 0{p.pageNumber}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: theme.subtext,
                            fontSize: 11,
                            marginTop: 2,
                          }}
                        >
                          {p.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            );
          })()}
        </View>
      )}

      {/* =====================================================================
          ENGINE 2: MS WORD (.DOCX / .DOC / .RTF)
      ===================================================================== */}
      {file.category === 'word' && file.wordData && (
        <View style={styles.engineStack}>
          <View
            style={[
              styles.controlBarCard,
              styles.toolbarWrapRow,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.segmentedControl,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor: theme.border,
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => setWordReflow(false)}
                style={[
                  styles.segmentItem,
                  !wordReflow && { backgroundColor: theme.primaryBg },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: !wordReflow ? theme.primaryText : theme.subtext,
                    },
                  ]}
                >
                  Print Layout
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setWordReflow(true)}
                style={[
                  styles.segmentItem,
                  wordReflow && { backgroundColor: theme.primaryBg },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: wordReflow ? theme.primaryText : theme.subtext,
                    },
                  ]}
                >
                  Mobile Reflow
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.rowCenterGap}>
              <TouchableOpacity
                onPress={() =>
                  setWordFontScale((s) => Math.max(0.85, +(s - 0.1).toFixed(2)))
                }
                style={[
                  styles.toolBtnSm,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.toolBtnSmText, { color: theme.text }]}>
                  A-
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  setWordFontScale((s) => Math.min(1.35, +(s + 0.1).toFixed(2)))
                }
                style={[
                  styles.toolBtnSm,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.toolBtnSmText, { color: theme.text }]}>
                  A+
                </Text>
              </TouchableOpacity>
              {file.wordData.comments && file.wordData.comments.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowWordComments((v) => !v)}
                  style={[
                    styles.toolBtnSm,
                    {
                      borderColor: showWordComments
                        ? theme.primaryBg
                        : theme.border,
                      backgroundColor: showWordComments
                        ? theme.primaryBg
                        : theme.cardAlt,
                    },
                  ]}
                >
                  <Feather
                    name="message-square"
                    size={12}
                    color={showWordComments ? theme.primaryText : theme.text}
                  />
                  <Text
                    style={[
                      styles.toolBtnSmText,
                      {
                        color: showWordComments
                          ? theme.primaryText
                          : theme.text,
                      },
                    ]}
                  >
                    {file.wordData.comments.length}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View
            style={[
              styles.wordPageSurface,
              {
                backgroundColor: wordReflow ? theme.card : '#FFFFFF',
                borderColor: wordReflow ? theme.border : '#D4D4D8',
                padding: isCompact ? 14 : 20,
              },
            ]}
          >
            <View style={styles.wordHeaderRow}>
              <Text style={styles.wordConfidentialText}>
                {file.wordData.confidentiality || 'OPENXML // DOCX'}
              </Text>
              <Text style={styles.wordCountText}>
                {file.wordData.wordCount.toLocaleString()} words •{' '}
                {file.wordData.pageCount}p
              </Text>
            </View>

            <Text
              style={[
                styles.wordDocTitle,
                {
                  color: wordReflow ? theme.text : '#09090B',
                  fontSize: Math.round(18 * wordFontScale),
                },
              ]}
            >
              {file.wordData.title}
            </Text>
            <Text
              style={{
                color: wordReflow ? theme.subtext : '#52525B',
                fontSize: 12,
                marginBottom: 14,
              }}
            >
              {file.wordData.author}
            </Text>

            {file.wordData.sections.map((sec) => (
              <View key={sec.id} style={{ marginBottom: 14 }}>
                {sec.heading && (
                  <Text
                    style={[
                      styles.wordSectionHeading,
                      {
                        color: wordReflow ? theme.text : '#18181B',
                        fontSize: Math.round(14 * wordFontScale),
                      },
                    ]}
                  >
                    {sec.heading}
                  </Text>
                )}
                {sec.paragraphs.map((p, idx) => (
                  <Text
                    key={idx}
                    selectable
                    style={[
                      styles.wordParagraph,
                      {
                        color: wordReflow ? theme.subtext : '#27272A',
                        fontSize: Math.round(13 * wordFontScale),
                        lineHeight: Math.round(21 * wordFontScale),
                      },
                    ]}
                  >
                    {p}
                  </Text>
                ))}

                {sec.callout && (
                  <View
                    style={[
                      styles.wordCalloutBox,
                      {
                        backgroundColor: wordReflow
                          ? theme.cardAlt
                          : '#F4F4F5',
                        borderLeftColor: '#2563EB',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.wordCalloutTitle,
                        { color: wordReflow ? theme.text : '#09090B' },
                      ]}
                    >
                      {sec.callout.title}
                    </Text>
                    <Text
                      style={{
                        color: wordReflow ? theme.subtext : '#3F3F46',
                        fontSize: 12,
                        lineHeight: 18,
                        marginTop: 3,
                      }}
                    >
                      {sec.callout.body}
                    </Text>
                  </View>
                )}

                {sec.table && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                  >
                    <View
                      style={[
                        styles.wordTableContainer,
                        {
                          borderColor: wordReflow ? theme.border : '#E4E4E7',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.wordTableHeader,
                          {
                            backgroundColor: wordReflow
                              ? theme.cardAlt
                              : '#F4F4F5',
                          },
                        ]}
                      >
                        {sec.table.headers.map((h, i) => (
                          <Text
                            key={i}
                            style={[
                              styles.wordTableHeaderCell,
                              { color: wordReflow ? theme.text : '#09090B' },
                            ]}
                          >
                            {h}
                          </Text>
                        ))}
                      </View>
                      {sec.table.rows.map((r, rIdx) => (
                        <View
                          key={rIdx}
                          style={[
                            styles.wordTableRow,
                            {
                              borderTopColor: wordReflow
                                ? theme.border
                                : '#E4E4E7',
                            },
                          ]}
                        >
                          {r.map((cell, cIdx) => (
                            <Text
                              key={cIdx}
                              style={[
                                styles.wordTableCell,
                                {
                                  color: wordReflow
                                    ? theme.subtext
                                    : '#27272A',
                                },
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

          {showWordComments && file.wordData.comments && (
            <View
              style={[
                styles.controlBarCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text
                style={[
                  styles.toolbarTitle,
                  { color: theme.text, marginBottom: 10 },
                ]}
              >
                Review Annotations ({file.wordData.comments.length})
              </Text>
              {file.wordData.comments.map((c, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.commentItem,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text
                      style={{
                        color: theme.text,
                        fontWeight: '600',
                        fontSize: 12,
                      }}
                    >
                      {c.author} • {c.role}
                    </Text>
                    <Text
                      style={{
                        fontFamily: MONO_FONT,
                        color: theme.muted,
                        fontSize: 10,
                      }}
                    >
                      {c.time}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: theme.subtext,
                      fontSize: 12,
                      marginTop: 4,
                    }}
                  >
                    {c.text}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* =====================================================================
          ENGINE 3: MS EXCEL (.XLSX / .XLS / .CSV)
      ===================================================================== */}
      {file.category === 'excel' && file.excelData && (
        <View style={styles.engineStack}>
          {(() => {
            const sheet = file.excelData[activeSheetIdx] || file.excelData[0];
            const [rIdxStr, cIdxStr] = selectedCellCoord.split('-');
            const rIdx = parseInt(rIdxStr, 10) || 0;
            const cIdx = parseInt(cIdxStr, 10) || 0;
            const cellAddr = `${String.fromCharCode(65 + cIdx)}${rIdx + 2}`;
            const formulaVal =
              sheet.formulas?.[selectedCellCoord] ||
              String(sheet.rows?.[rIdx]?.[cIdx] ?? '');

            const rowsToRender = excelSearch.trim()
              ? sheet.rows.filter((r) =>
                  r.some((c) =>
                    String(c).toLowerCase().includes(excelSearch.toLowerCase())
                  )
                )
              : sheet.rows;

            return (
              <>
                {/* Responsive KPI Grid: 2-Col on Mobile, 4-Col on Tablet/Desktop */}
                {sheet.summaryMetrics && (
                  <View style={styles.kpiGridWrap}>
                    {sheet.summaryMetrics.map((m, i) => (
                      <View
                        key={i}
                        style={[
                          styles.kpiCard,
                          {
                            width: isMobile ? '48.6%' : '23.8%',
                            backgroundColor: theme.card,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[styles.kpiLabel, { color: theme.muted }]}
                        >
                          {m.label}
                        </Text>
                        <Text style={[styles.kpiValue, { color: theme.text }]}>
                          {m.value}
                        </Text>
                        <Text
                          style={[styles.kpiDelta, { color: theme.success }]}
                        >
                          {m.delta}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Formula Inspector & Row Filter */}
                <View
                  style={[
                    styles.controlBarCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      gap: 10,
                    },
                  ]}
                >
                  <View style={styles.rowCenter}>
                    <View
                      style={[
                        styles.cellCoordBadge,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.cellCoordText, { color: theme.text }]}
                      >
                        {cellAddr}
                      </Text>
                    </View>
                    <Text style={[styles.fxLabel, { color: theme.muted }]}>
                      fx
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.formulaText, { color: theme.text }]}
                    >
                      {formulaVal}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.sheetSearchBox,
                      {
                        backgroundColor: theme.bg,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={13}
                      color={theme.muted}
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      value={excelSearch}
                      onChangeText={setExcelSearch}
                      placeholder="Filter rows..."
                      placeholderTextColor={theme.muted}
                      style={[styles.searchInput, { color: theme.text }]}
                    />
                  </View>
                </View>

                {/* 2D Data Grid */}
                <View
                  style={[
                    styles.sheetTableOuter,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <ScrollView horizontal showsHorizontalScrollIndicator>
                    <View>
                      <View
                        style={[
                          styles.excelHeaderRow,
                          {
                            backgroundColor: theme.cardAlt,
                            borderBottomColor: theme.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.excelIndexCell,
                            { width: 38, borderColor: theme.border },
                          ]}
                        >
                          <Text
                            style={[
                              styles.excelHeaderCellText,
                              { color: theme.muted },
                            ]}
                          >
                            #
                          </Text>
                        </View>
                        {sheet.columns.map((col, colIndex) => (
                          <View
                            key={colIndex}
                            style={[
                              styles.excelHeaderCell,
                              { borderRightColor: theme.border },
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.excelHeaderCellText,
                                { color: theme.text },
                              ]}
                            >
                              {String.fromCharCode(65 + colIndex)} • {col}
                            </Text>
                          </View>
                        ))}
                      </View>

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
                              isTotal && { backgroundColor: theme.cardAlt },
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
                              <Text
                                style={{
                                  fontFamily: MONO_FONT,
                                  color: theme.muted,
                                  fontSize: 10,
                                }}
                              >
                                {rowIndex + 2}
                              </Text>
                            </View>
                            {sheet.columns.map((_, colIndex) => {
                              const coord = `${rowIndex}-${colIndex}`;
                              const isSelected = selectedCellCoord === coord;
                              const hasFormula = Boolean(
                                sheet.formulas?.[coord]
                              );
                              return (
                                <TouchableOpacity
                                  key={colIndex}
                                  activeOpacity={0.75}
                                  onPress={() => setSelectedCellCoord(coord)}
                                  style={[
                                    styles.excelDataCell,
                                    { borderColor: theme.border },
                                    isSelected && {
                                      backgroundColor:
                                        'rgba(59, 130, 246, 0.14)',
                                    },
                                  ]}
                                >
                                  <Text
                                    numberOfLines={1}
                                    style={{
                                      color: theme.text,
                                      fontWeight:
                                        isTotal || colIndex === 0
                                          ? '600'
                                          : '400',
                                      fontSize: 11.5,
                                    }}
                                  >
                                    {String(row[colIndex] ?? '')}
                                    {hasFormula ? ' ƒ' : ''}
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
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {file.excelData.map((s, idx) => {
                    const active = activeSheetIdx === idx;
                    return (
                      <TouchableOpacity
                        key={idx}
                        activeOpacity={0.78}
                        onPress={() => {
                          setActiveSheetIdx(idx);
                          setSelectedCellCoord('0-0');
                        }}
                        style={[
                          styles.filterModeBtn,
                          {
                            backgroundColor: active
                              ? theme.primaryBg
                              : theme.card,
                            borderColor: active
                              ? theme.primaryBg
                              : theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterModeBtnText,
                            {
                              color: active
                                ? theme.primaryText
                                : theme.subtext,
                              fontWeight: active ? '600' : '500',
                            },
                          ]}
                        >
                          {s.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            );
          })()}
        </View>
      )}

      {/* =====================================================================
          ENGINE 4: MS POWERPOINT (.PPTX / .PPT / .KEY)
      ===================================================================== */}
      {file.category === 'pptx' && file.pptxData && (
        <View style={styles.engineStack}>
          {(() => {
            const slide = file.pptxData[activeSlideIdx] || file.pptxData[0];
            return (
              <>
                <View
                  style={[
                    styles.pptStage,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      padding: isCompact ? 14 : 20,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.pptKicker, { color: theme.muted }]}>
                      {slide.kicker}
                    </Text>
                    <Text style={[styles.pptKicker, { color: theme.muted }]}>
                      0{slide.slideNumber} / 0{file.pptxData.length}
                    </Text>
                  </View>

                  <View style={{ marginVertical: 16 }}>
                    <Text style={[styles.pptTitle, { color: theme.text }]}>
                      {slide.title}
                    </Text>
                    <Text
                      style={[styles.pptSubtitle, { color: theme.subtext }]}
                    >
                      {slide.subtitle}
                    </Text>

                    <View style={{ marginTop: 14, gap: 8 }}>
                      {slide.bullets.map((b, i) => (
                        <View key={i} style={styles.rowCenter}>
                          <View
                            style={[
                              styles.pptBulletDot,
                              { backgroundColor: theme.text },
                            ]}
                          />
                          <Text
                            style={[
                              styles.pptBulletText,
                              { color: theme.subtext },
                            ]}
                          >
                            {b}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  <View
                    style={[
                      styles.rowBetween,
                      styles.pptFooterRow,
                      { borderTopColor: theme.border },
                    ]}
                  >
                    <View
                      style={[
                        styles.pptMetricBadge,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontFamily: MONO_FONT,
                          color: theme.text,
                          fontSize: 10.5,
                          fontWeight: '600',
                        }}
                      >
                        {slide.metricBadge}
                      </Text>
                    </View>
                    <View style={styles.rowCenterGap}>
                      <TouchableOpacity
                        onPress={() =>
                          setActiveSlideIdx((i) => Math.max(0, i - 1))
                        }
                        style={[
                          styles.pptNavBtn,
                          {
                            backgroundColor: theme.cardAlt,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <Feather
                          name="chevron-left"
                          size={15}
                          color={theme.text}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          setActiveSlideIdx((i) =>
                            Math.min(file.pptxData!.length - 1, i + 1)
                          )
                        }
                        style={[
                          styles.pptNavBtn,
                          {
                            backgroundColor: theme.cardAlt,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <Feather
                          name="chevron-right"
                          size={15}
                          color={theme.text}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {file.pptxData.map((s, idx) => {
                    const active = activeSlideIdx === idx;
                    return (
                      <TouchableOpacity
                        key={idx}
                        activeOpacity={0.78}
                        onPress={() => setActiveSlideIdx(idx)}
                        style={[
                          styles.slideThumb,
                          {
                            backgroundColor: active
                              ? theme.cardAlt
                              : theme.card,
                            borderColor: active ? theme.text : theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontFamily: MONO_FONT,
                            color: active ? theme.text : theme.muted,
                            fontSize: 10,
                            fontWeight: '600',
                          }}
                        >
                          SLIDE 0{s.slideNumber}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: theme.subtext,
                            fontSize: 11.5,
                            fontWeight: '500',
                            marginTop: 2,
                          }}
                        >
                          {s.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {showSpeakerNotes && (
                  <View
                    style={[
                      styles.controlBarCard,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text
                        style={[
                          styles.monoSectionLabel,
                          { color: theme.muted },
                        ]}
                      >
                        SPEAKER TELEPROMPTER NOTES
                      </Text>
                      <TouchableOpacity
                        onPress={() => setShowSpeakerNotes(false)}
                      >
                        <Text style={{ color: theme.subtext, fontSize: 11 }}>
                          Hide
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text
                      style={{
                        color: theme.subtext,
                        fontSize: 12,
                        marginTop: 6,
                        lineHeight: 18,
                      }}
                    >
                      {slide.speakerNotes}
                    </Text>
                  </View>
                )}
              </>
            );
          })()}
        </View>
      )}

      {/* =====================================================================
          ENGINE 5: VECTOR ARTBOARD (.CANVA / .SVG / .FIG)
      ===================================================================== */}
      {file.category === 'canva' && file.canvaData && (
        <View style={styles.engineStack}>
          <View
            style={[
              styles.canvaStage,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                {file.canvaData.dimensions}
              </Text>
              <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                VECTOR CANVAS
              </Text>
            </View>

            <View
              style={[
                styles.canvaArtboardInner,
                {
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  padding: isCompact ? 14 : 20,
                },
              ]}
            >
              {!hiddenLayers['layer-1'] && (
                <Text style={[styles.canvaHeadline, { color: theme.text }]}>
                  {file.canvaData.headline}
                </Text>
              )}
              {!hiddenLayers['layer-2'] && (
                <Text
                  style={[styles.canvaSubheadline, { color: theme.subtext }]}
                >
                  {file.canvaData.subheadline}
                </Text>
              )}
              {!hiddenLayers['layer-4'] && (
                <View
                  style={[
                    styles.canvaCtaPill,
                    { backgroundColor: theme.primaryBg },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.primaryText,
                      fontWeight: '600',
                      fontSize: 12,
                    }}
                  >
                    {file.canvaData.ctaText}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View
            style={[
              styles.controlBarCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text
              style={[
                styles.monoSectionLabel,
                { color: theme.muted, marginBottom: 10 },
              ]}
            >
              COLOR TOKENS
            </Text>
            <View style={styles.swatchWrapRow}>
              {file.canvaData.brandColors.map((hex) => (
                <TouchableOpacity
                  key={hex}
                  activeOpacity={0.78}
                  onPress={() => onShowToast(`Copied token ${hex}`)}
                  style={[
                    styles.colorSwatchChip,
                    {
                      borderColor: theme.border,
                      backgroundColor: theme.cardAlt,
                    },
                  ]}
                >
                  <View style={[styles.colorDot, { backgroundColor: hex }]} />
                  <Text
                    style={{
                      fontFamily: MONO_FONT,
                      color: theme.text,
                      fontSize: 10.5,
                      fontWeight: '600',
                    }}
                  >
                    {hex}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View
            style={[
              styles.controlBarCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                LAYER HIERARCHY ({file.canvaData.layers.length})
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 11 }}>
                Tap to toggle visibility
              </Text>
            </View>

            {file.canvaData.layers.map((layer) => {
              const isHidden = Boolean(hiddenLayers[layer.id]);
              return (
                <TouchableOpacity
                  key={layer.id}
                  activeOpacity={0.78}
                  onPress={() =>
                    setHiddenLayers((prev) => ({
                      ...prev,
                      [layer.id]: !prev[layer.id],
                    }))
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
                      style={[
                        styles.colorDot,
                        { backgroundColor: layer.colorHex },
                      ]}
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.text,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {layer.name}
                      </Text>
                      <Text
                        style={{
                          fontFamily: MONO_FONT,
                          color: theme.muted,
                          fontSize: 10,
                          marginTop: 2,
                        }}
                      >
                        {layer.detail}
                      </Text>
                    </View>
                  </View>
                  <Feather
                    name={isHidden ? 'eye-off' : 'eye'}
                    size={14}
                    color={theme.subtext}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* =====================================================================
          ENGINE 6: ZIP ARCHIVES, CODE & BINARY HEX STREAM
      ===================================================================== */}
      {(file.category === 'archive' || file.category === 'code') &&
        file.codeData && (
          <View style={styles.engineStack}>
            {file.codeData.archiveEntries &&
              file.codeData.archiveEntries.length > 0 && (
                <View
                  style={[
                    styles.controlBarCard,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                >
                  <View style={[styles.rowBetween, { marginBottom: 10 }]}>
                    <Text
                      style={[styles.monoSectionLabel, { color: theme.muted }]}
                    >
                      ZIP CENTRAL DIRECTORY (
                      {file.codeData.archiveEntries.length})
                    </Text>
                    <Text
                      style={[styles.monoSectionLabel, { color: theme.muted }]}
                    >
                      PK\x03\x04
                    </Text>
                  </View>

                  {file.codeData.archiveEntries.map((entry) => (
                    <TouchableOpacity
                      key={entry.path}
                      activeOpacity={0.78}
                      onPress={() =>
                        entry.previewText
                          ? setSelectedArchivePreview(entry.previewText)
                          : null
                      }
                      style={[
                        styles.layerItem,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <View style={styles.rowCenterFlex}>
                        <Feather
                          name="file-text"
                          size={13}
                          color={theme.subtext}
                        />
                        <Text
                          numberOfLines={1}
                          style={{
                            fontFamily: MONO_FONT,
                            color: theme.text,
                            fontSize: 11.5,
                            marginLeft: 8,
                            flex: 1,
                          }}
                        >
                          {entry.path}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontFamily: MONO_FONT,
                          color: theme.muted,
                          fontSize: 10.5,
                        }}
                      >
                        {entry.sizeBytes} B
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

            <View
              style={[
                styles.codeBlockSurface,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                  {selectedArchivePreview
                    ? 'EXTRACTED BUFFER'
                    : `${file.extension} SOURCE STREAM`}
                </Text>
                <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                  {file.codeData.lineCount} LINES
                </Text>
              </View>
              <Text selectable style={[styles.codeBlockText, { color: theme.text }]}>
                {selectedArchivePreview || file.codeData.content}
              </Text>
            </View>
          </View>
        )}

      {(file.category === 'binary' || file.category === 'media') &&
        file.mediaBinaryData && (
          <View
            style={[
              styles.codeBlockSurface,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                HEXADECIMAL STREAM INSPECTOR
              </Text>
              <Text style={[styles.monoSectionLabel, { color: theme.subtext }]}>
                MAGIC: {file.mediaBinaryData.magicBytesHex}
              </Text>
            </View>
            {file.mediaBinaryData.hexRows.map((r) => (
              <Text
                key={r.offset}
                style={[styles.codeBlockText, { color: theme.text }]}
              >
                {r.offset}  {r.hex}  {r.ascii}
              </Text>
            ))}
          </View>
        )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  engineStack: {
    gap: 12,
  },
  headerCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  controlBarCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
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
  rowCenterGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowCenterFlex: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  toolbarWrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  toolbarTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    marginLeft: 6,
  },
  monoSectionLabel: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    flexShrink: 0,
  },
  docTitleCol: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 10,
  },
  docTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  docMetaMono: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    marginTop: 2,
  },
  exportBtn: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    flexShrink: 0,
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  converterStrip: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  converterStripLabel: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
    marginRight: 8,
  },
  converterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  convertChip: {
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  convertChipText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
  },
  toolBtnSm: {
    height: 28,
    paddingHorizontal: 9,
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  toolBtnSmText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  filterModeBtn: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterModeBtnText: {
    fontSize: 11.5,
  },
  ocrTextStream: {
    fontFamily: MONO_FONT,
    fontSize: 11.5,
    lineHeight: 18,
    marginTop: 8,
  },
  camScannerStageOuter: {
    borderRadius: 10,
    borderWidth: 1,
  },
  scannerControlsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  scannerRightControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  scanBadgePill: {
    height: 26,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  scanGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  scanBadgeText: {
    fontFamily: MONO_FONT,
    fontSize: 9.5,
    fontWeight: '600',
  },
  segmentedControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  segmentItem: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
  },
  highlightToggleBtn: {
    height: 26,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightToggleText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
  },
  scannedPaperSheet: {
    borderRadius: 8,
    borderWidth: 1,
    position: 'relative',
  },
  cropCorner: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderColor: '#10B981',
  },
  cropTopLeft: {
    top: 6,
    left: 6,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cropTopRight: {
    top: 6,
    right: 6,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cropBottomLeft: {
    bottom: 6,
    left: 6,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cropBottomRight: {
    bottom: 6,
    right: 6,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
  pdfSheetHeader: {
    borderBottomWidth: 1,
    paddingBottom: 8,
    marginBottom: 12,
  },
  pdfHeaderMono: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
  },
  pdfSheetTitle: {
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  pdfTermsBox: {
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    marginBottom: 4,
  },
  pdfSigFooter: {
    marginTop: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pdfSigName: {
    fontSize: 14,
    fontWeight: '700',
    fontStyle: 'italic',
    marginVertical: 2,
  },
  validSealBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
    flexShrink: 0,
  },
  pageThumbCard: {
    width: 132,
    borderWidth: 1,
    borderRadius: 8,
    padding: 9,
  },
  wordPageSurface: {
    borderWidth: 1,
    borderRadius: 10,
  },
  wordHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(161, 161, 170, 0.25)',
    paddingBottom: 8,
    marginBottom: 12,
  },
  wordConfidentialText: {
    fontFamily: MONO_FONT,
    color: '#2563EB',
    fontSize: 9.5,
    fontWeight: '600',
  },
  wordCountText: {
    fontFamily: MONO_FONT,
    color: '#71717A',
    fontSize: 9.5,
  },
  wordDocTitle: {
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  wordSectionHeading: {
    fontWeight: '700',
    marginBottom: 6,
  },
  wordParagraph: {
    marginBottom: 8,
  },
  wordCalloutBox: {
    borderLeftWidth: 3,
    padding: 10,
    borderRadius: 6,
    marginVertical: 6,
  },
  wordCalloutTitle: {
    fontWeight: '600',
    fontSize: 12,
  },
  wordTableContainer: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 6,
  },
  wordTableHeader: {
    flexDirection: 'row',
  },
  wordTableHeaderCell: {
    width: 132,
    padding: 9,
    fontSize: 11,
    fontWeight: '600',
  },
  wordTableRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  wordTableCell: {
    width: 132,
    padding: 9,
    fontSize: 11,
  },
  commentItem: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  kpiGridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  kpiCard: {
    borderWidth: 1,
    borderRadius: 9,
    padding: 11,
  },
  kpiLabel: {
    fontFamily: MONO_FONT,
    fontSize: 10,
  },
  kpiValue: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 3,
  },
  kpiDelta: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  cellCoordBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: 1,
  },
  cellCoordText: {
    fontFamily: MONO_FONT,
    fontWeight: '700',
    fontSize: 11,
  },
  fxLabel: {
    fontFamily: MONO_FONT,
    fontWeight: '700',
    fontStyle: 'italic',
    marginHorizontal: 8,
    fontSize: 12,
  },
  formulaText: {
    flex: 1,
    fontSize: 11.5,
    fontFamily: MONO_FONT,
  },
  sheetSearchBox: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    padding: 0,
  },
  sheetTableOuter: {
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  excelHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  excelHeaderCell: {
    width: 130,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRightWidth: 1,
  },
  excelHeaderCellText: {
    fontFamily: MONO_FONT,
    fontSize: 10.5,
    fontWeight: '600',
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
    width: 130,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRightWidth: 1,
  },
  signInput: {
    height: 36,
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 11,
    fontSize: 12.5,
    marginTop: 8,
  },
  pptStage: {
    borderRadius: 10,
    borderWidth: 1,
  },
  pptKicker: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
  },
  pptTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  pptSubtitle: {
    fontSize: 12.5,
    marginTop: 4,
  },
  pptBulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 9,
  },
  pptBulletText: {
    fontSize: 12.5,
    flex: 1,
  },
  pptFooterRow: {
    borderTopWidth: 1,
    paddingTop: 12,
  },
  pptMetricBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  pptNavBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideThumb: {
    width: 140,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  canvaStage: {
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
  },
  canvaArtboardInner: {
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
  },
  canvaHeadline: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  canvaSubheadline: {
    fontSize: 12.5,
    marginTop: 6,
    lineHeight: 19,
  },
  canvaCtaPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    marginTop: 12,
  },
  swatchWrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  colorSwatchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
    marginRight: 7,
  },
  layerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  codeBlockSurface: {
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
  },
  codeBlockText: {
    fontSize: 11,
    fontFamily: MONO_FONT,
    lineHeight: 17,
  },
  nativePdfContainer: {
    height: 500,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
  },
});
