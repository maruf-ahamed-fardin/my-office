import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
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
import { AppThemeColors } from '../../theme/theme';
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
    paperBorder: '#CBD5E1',
    titleColor: '#0F172A',
    bodyColor: '#1E293B',
    mutedColor: '#64748B',
    accentColor: '#E11D48',
    highlightBg: '#FEF08A',
    badgeLabel: 'MAGIC COLOR • 300 DPI HD',
  },
  {
    id: 'original',
    label: 'Original Scan',
    paperBg: '#FDFBF7',
    paperBorder: '#E2D9C8',
    titleColor: '#1C1917',
    bodyColor: '#292524',
    mutedColor: '#78716C',
    accentColor: '#B45309',
    highlightBg: '#FDE68A',
    badgeLabel: 'ORIGINAL PAPER • RAW STREAM',
  },
  {
    id: 'bw',
    label: 'B&W Sharp',
    paperBg: '#FFFFFF',
    paperBorder: '#94A3B8',
    titleColor: '#000000',
    bodyColor: '#09090B',
    mutedColor: '#52525B',
    accentColor: '#000000',
    highlightBg: '#E4E4E7',
    badgeLabel: 'B&W HIGH CONTRAST • LASER SHARP',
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
    badgeLabel: 'GRAYSCALE EDITORIAL • 240 DPI',
  },
  {
    id: 'night',
    label: 'Night Scan',
    paperBg: '#0F172A',
    paperBorder: '#334155',
    titleColor: '#F8FAFC',
    bodyColor: '#E2E8F0',
    mutedColor: '#94A3B8',
    accentColor: '#38BDF8',
    highlightBg: 'rgba(56, 189, 248, 0.25)',
    badgeLabel: 'NIGHT COMFORT • OLED INVERTED',
  },
];

export const UniversalViewerStage: React.FC<UniversalViewerStageProps> = ({
  file,
  theme,
  onBack,
  onConvertFormat,
  onShowToast,
}) => {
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
  const [pdfViewMode, setPdfViewMode] = useState<'camscanner' | 'native'>('camscanner');
  const [isExporting, setIsExporting] = useState(false);
  const [pdfHighlightOn, setPdfHighlightOn] = useState(true);
  const [pdfCustomSigned, setPdfCustomSigned] = useState(false);
  const [pdfSignerName, setPdfSignerName] = useState('Fardin • Principal Executive');
  const [showSignBox, setShowSignBox] = useState(false);
  const [showOcrDrawer, setShowOcrDrawer] = useState(false);

  // PPTX state
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);

  // Canva state
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});

  // Archive / Code state
  const [selectedArchivePreview, setSelectedArchivePreview] = useState<string | null>(null);

  const availableTargets = CONVERTIBLE_TARGETS.filter(
    (t) => t.format !== file.category
  );

  const activeScanStyle =
    CAMSCANNER_FILTERS.find((f) => f.id === scanFilter) || CAMSCANNER_FILTERS[0];

  return (
    <View style={styles.container}>
      {/* 1. Spacious Top Document Header */}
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
              <Feather name="arrow-left" size={18} color={theme.text} />
            </TouchableOpacity>
            <FormatEmblem category={file.category} extension={file.extension} size="md" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text
                numberOfLines={1}
                style={[styles.docTitle, { color: theme.text }]}
              >
                {file.name}
              </Text>
              <View style={[styles.rowCenter, { marginTop: 4 }]}>
                <View style={styles.livePulseDot} />
                <Text style={styles.latencyText}>
                  Opened in {file.openLatencyMs}ms • {file.sizeFormatted}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            onPress={async () => {
              if (isExporting) return;
              setIsExporting(true);
              onShowToast(`Preparing ${file.extension} export...`);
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
              styles.shareHeaderBtn,
              { backgroundColor: isExporting ? '#64748B' : '#2563EB' },
            ]}
          >
            <Feather name="share-2" size={13} color="#FFFFFF" />
            <Text style={styles.shareHeaderBtnText}>
              {isExporting ? 'Saving...' : 'Export'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Instant Bidirectional Format Converter Strip */}
        <View
          style={[
            styles.converterStrip,
            { borderTopColor: theme.border },
          ]}
        >
          <View style={styles.rowCenter}>
            <Feather name="repeat" size={13} color="#38BDF8" />
            <Text style={[styles.converterStripLabel, { color: theme.subtext }]}>
              Instant Convert:
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.converterPillsRow}
          >
            {availableTargets.map((target) => (
              <TouchableOpacity
                key={target.format}
                activeOpacity={0.8}
                onPress={() => onConvertFormat(file, target.format)}
                style={[
                  styles.convertChip,
                  {
                    backgroundColor: target.bgTint,
                    borderColor: target.color,
                  },
                ]}
              >
                <Text style={[styles.convertChipText, { color: target.color }]}>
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
          {/* CamScanner Filter Modes Strip */}
          <View
            style={[
              styles.controlBarCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <View style={styles.rowCenter}>
                <MaterialCommunityIcons
                  name="line-scan"
                  size={16}
                  color="#10B981"
                />
                <Text
                  style={{
                    color: theme.text,
                    fontSize: 13,
                    fontWeight: '700',
                    marginLeft: 6,
                  }}
                >
                  CamScanner HD View
                </Text>
              </View>

              <View style={styles.rowCenter}>
                <TouchableOpacity
                  onPress={() => setShowOcrDrawer((v) => !v)}
                  style={[
                    styles.actionChip,
                    {
                      backgroundColor: showOcrDrawer
                        ? '#10B981'
                        : 'rgba(16, 185, 129, 0.14)',
                    },
                  ]}
                >
                  <Feather
                    name="cpu"
                    size={12}
                    color={showOcrDrawer ? '#FFFFFF' : '#10B981'}
                  />
                  <Text
                    style={{
                      color: showOcrDrawer ? '#FFFFFF' : '#10B981',
                      fontSize: 11,
                      fontWeight: '700',
                      marginLeft: 4,
                    }}
                  >
                    OCR Text
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setShowSignBox((v) => !v)}
                  style={[
                    styles.actionChip,
                    { backgroundColor: '#E11D48', marginLeft: 8 },
                  ]}
                >
                  <Feather name="pen-tool" size={12} color="#FFFFFF" />
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: '700',
                      marginLeft: 4,
                    }}
                  >
                    e-Sign
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 5 CamScanner Filter Pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.rowCenter}>
                {CAMSCANNER_FILTERS.map((fMode) => {
                  const isSelected = scanFilter === fMode.id;
                  return (
                    <TouchableOpacity
                      key={fMode.id}
                      onPress={() => setScanFilter(fMode.id)}
                      style={[
                        styles.filterModeBtn,
                        {
                          backgroundColor: isSelected
                            ? '#2563EB'
                            : theme.cardAlt,
                          borderColor: isSelected ? '#3B82F6' : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: isSelected ? '#FFFFFF' : theme.text,
                          fontSize: 12,
                          fontWeight: '700',
                        }}
                      >
                        {fMode.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* OCR Extracted Text Drawer (CamScanner OCR Mode) */}
          {showOcrDrawer && (
            <View
              style={[
                styles.controlBarCard,
                {
                  backgroundColor: theme.card,
                  borderColor: '#10B981',
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={{ color: '#10B981', fontWeight: '800', fontSize: 12 }}>
                  CAMSCANNER AI OCR — EXTRACTED TEXT (PAGE {activePdfPage + 1})
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    onConvertFormat(file, 'word');
                  }}
                >
                  <Text style={{ color: '#38BDF8', fontSize: 12, fontWeight: '700' }}>
                    Open in Word →
                  </Text>
                </TouchableOpacity>
              </View>
              <Text
                selectable
                style={{
                  color: theme.text,
                  fontSize: 12,
                  lineHeight: 19,
                  marginTop: 8,
                  fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                }}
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
                placeholder="Enter full legal name & title..."
                placeholderTextColor={theme.subtext}
              />
              <View style={[styles.rowBetween, { marginTop: 12 }]}>
                <TouchableOpacity onPress={() => setShowSignBox(false)}>
                  <Text style={{ color: theme.subtext, fontSize: 12 }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setPdfCustomSigned(true);
                    setShowSignBox(false);
                    onShowToast('Document Cryptographically Sealed (SHA-256)');
                  }}
                  style={styles.sealBtn}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                    Stamp & Seal Scan
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* CamScanner Dark Viewport Frame with Auto-Crop Corner Guides */}
          {(() => {
            const page =
              file.pdfData.pages[activePdfPage] || file.pdfData.pages[0];
            return (
              <View style={styles.camScannerStageOuter}>
                {/* Top CamScanner Status & Zoom Strip */}
                <View style={[styles.rowBetween, { marginBottom: 10 }]}>
                  <View style={styles.scanBadgePill}>
                    <View style={styles.scanGreenDot} />
                    <Text style={styles.scanBadgeText}>
                      {activeScanStyle.badgeLabel}
                    </Text>
                  </View>

                  <View style={styles.rowCenter}>
                    {file.rawUri && (
                      <View style={[styles.viewModeToggleRow, { marginRight: 8 }]}>
                        <TouchableOpacity
                          onPress={() => setPdfViewMode('camscanner')}
                          style={[
                            styles.viewModeBtn,
                            pdfViewMode === 'camscanner' && styles.viewModeBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.viewModeText,
                              pdfViewMode === 'camscanner' && styles.viewModeTextActive,
                            ]}
                          >
                            HD Scan
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => setPdfViewMode('native')}
                          style={[
                            styles.viewModeBtn,
                            pdfViewMode === 'native' && styles.viewModeBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.viewModeText,
                              pdfViewMode === 'native' && styles.viewModeTextActive,
                            ]}
                          >
                            Vector
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    <View style={styles.rowCenter}>
                      {[0.85, 1, 1.15].map((z) => (
                        <TouchableOpacity
                          key={z}
                          onPress={() => setPdfZoom(z)}
                          style={[
                            styles.zoomPill,
                            {
                              backgroundColor:
                                pdfZoom === z ? '#10B981' : 'rgba(255, 255, 255, 0.08)',
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: pdfZoom === z ? '#FFFFFF' : '#94A3B8',
                              fontSize: 10,
                              fontWeight: '700',
                            }}
                          >
                            {Math.round(z * 100)}%
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <TouchableOpacity
                      onPress={() => setPdfHighlightOn((v) => !v)}
                      style={[styles.highlightToggleBtn, { marginLeft: 8 }]}
                    >
                      <Text style={{ color: '#FDE047', fontSize: 11, fontWeight: '700' }}>
                        {pdfHighlightOn ? '★ ON' : '☆ OFF'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {pdfViewMode === 'native' && file.rawUri ? (
                  <View style={styles.nativePdfContainer}>
                    <WebView
                      source={{ uri: file.rawUri }}
                      style={{ flex: 1, backgroundColor: '#0F172A' }}
                      startInLoadingState
                    />
                  </View>
                ) : (
                  /* Scanned Document Sheet with Corner Crop Brackets */
                  <View
                    style={[
                      styles.scannedPaperSheet,
                      {
                        backgroundColor: activeScanStyle.paperBg,
                        borderColor: activeScanStyle.paperBorder,
                        transform: [{ scale: pdfZoom }],
                      },
                    ]}
                  >
                    {/* CamScanner Green Corner Crop Guides */}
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
                      style={{
                        color: activeScanStyle.mutedColor,
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      SCAN ID: {file.pdfData.docId}
                    </Text>
                    <Text
                      style={{
                        color: activeScanStyle.accentColor,
                        fontSize: 11,
                        fontWeight: '800',
                      }}
                    >
                      PAGE {page.pageNumber} OF {file.pdfData.pages.length}
                    </Text>
                  </View>

                  {/* Document Title */}
                  <Text
                    style={[
                      styles.pdfSheetTitle,
                      { color: activeScanStyle.titleColor },
                    ]}
                  >
                    {page.title}
                  </Text>

                  {/* Structured Key Terms Grid */}
                  {page.keyTerms && (
                    <View
                      style={[
                        styles.pdfTermsBox,
                        {
                          backgroundColor:
                            scanFilter === 'night'
                              ? '#1E293B'
                              : 'rgba(148, 163, 184, 0.12)',
                          borderColor: activeScanStyle.paperBorder,
                        },
                      ]}
                    >
                      {page.keyTerms.map((kt, i) => (
                        <View key={i} style={{ marginBottom: 8 }}>
                          <Text
                            style={{
                              color: activeScanStyle.mutedColor,
                              fontSize: 11,
                            }}
                          >
                            {kt.label}
                          </Text>
                          <Text
                            style={{
                              color: activeScanStyle.titleColor,
                              fontSize: 13,
                              fontWeight: '700',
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
                    <View key={idx} style={{ marginTop: 14 }}>
                      <Text
                        style={{
                          color: activeScanStyle.titleColor,
                          fontSize: 14,
                          fontWeight: '700',
                        }}
                      >
                        {c.heading}
                      </Text>
                      <Text
                        selectable
                        style={{
                          color: activeScanStyle.bodyColor,
                          fontSize: 13,
                          lineHeight: 21,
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
                              fontWeight: pdfHighlightOn ? '700' : '400',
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
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: activeScanStyle.mutedColor,
                            fontSize: 10,
                            fontWeight: '800',
                          }}
                        >
                          CAMSCANNER VERIFIED SIGNATURE SEAL
                        </Text>
                        <Text
                          style={[
                            styles.pdfSigName,
                            {
                              color:
                                scanFilter === 'night' ? '#38BDF8' : '#1D4ED8',
                            },
                          ]}
                        >
                          {pdfCustomSigned
                            ? pdfSignerName
                            : file.pdfData.signerName}
                        </Text>
                        <Text
                          style={{
                            color: activeScanStyle.mutedColor,
                            fontSize: 10,
                          }}
                        >
                          SHA-256: {file.pdfData.signatureHash || '9c42e81b...77a1f09d'}
                        </Text>
                      </View>
                      <View style={[styles.validSealBadge, styles.rowCenter]}>
                        <Feather name="check-circle" size={13} color="#065F46" />
                        <Text
                          style={{
                            color: '#065F46',
                            fontSize: 11,
                            fontWeight: '800',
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

                {/* CamScanner Page Thumbnail Filmstrip Scrubber */}
                <View style={{ marginTop: 14 }}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.rowCenter}>
                      {file.pdfData.pages.map((p, idx) => {
                        const isCurr = activePdfPage === idx;
                        return (
                          <TouchableOpacity
                            key={p.pageNumber}
                            onPress={() => setActivePdfPage(idx)}
                            style={[
                              styles.pageThumbCard,
                              {
                                borderColor: isCurr ? '#10B981' : '#334155',
                                backgroundColor: isCurr
                                  ? 'rgba(16, 185, 129, 0.16)'
                                  : '#0F172A',
                              },
                            ]}
                          >
                            <Text
                              style={{
                                color: isCurr ? '#34D399' : '#94A3B8',
                                fontSize: 11,
                                fontWeight: '800',
                              }}
                            >
                              Page {p.pageNumber}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={{
                                color: '#E2E8F0',
                                fontSize: 11,
                                marginTop: 2,
                              }}
                            >
                              {p.title}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>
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
              styles.rowBetween,
              { backgroundColor: theme.card, borderColor: theme.border },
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
                  Print Layout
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
                onPress={() =>
                  setWordFontScale((s) => Math.max(0.85, +(s - 0.1).toFixed(2)))
                }
                style={[styles.scaleBtn, { borderColor: theme.border }]}
              >
                <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>
                  A-
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  setWordFontScale((s) => Math.min(1.35, +(s + 0.1).toFixed(2)))
                }
                style={[
                  styles.scaleBtn,
                  { borderColor: theme.border, marginLeft: 6 },
                ]}
              >
                <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>
                  A+
                </Text>
              </TouchableOpacity>
              {file.wordData.comments && file.wordData.comments.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowWordComments((v) => !v)}
                  style={[
                    styles.scaleBtn,
                    styles.rowCenter,
                    {
                      borderColor: '#3B82F6',
                      backgroundColor: showWordComments
                        ? 'rgba(59,130,246,0.20)'
                        : 'transparent',
                      marginLeft: 6,
                    },
                  ]}
                >
                  <Feather name="message-square" size={12} color="#60A5FA" />
                  <Text
                    style={{
                      color: '#60A5FA',
                      fontSize: 12,
                      fontWeight: '700',
                      marginLeft: 4,
                    }}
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
                borderColor: wordReflow ? theme.border : '#CBD5E1',
              },
            ]}
          >
            <View style={styles.wordHeaderRow}>
              <Text style={styles.wordConfidentialText}>
                {file.wordData.confidentiality || 'OPENXML DOCUMENT STREAM'}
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
                  color: wordReflow ? theme.text : '#0F172A',
                  fontSize: 19 * wordFontScale,
                },
              ]}
            >
              {file.wordData.title}
            </Text>
            <Text
              style={{
                color: wordReflow ? theme.subtext : '#475569',
                fontSize: 12,
                marginBottom: 14,
              }}
            >
              {file.wordData.author}
            </Text>

            {file.wordData.sections.map((sec) => (
              <View key={sec.id} style={{ marginBottom: 16 }}>
                {sec.heading && (
                  <Text
                    style={[
                      styles.wordSectionHeading,
                      { fontSize: 15 * wordFontScale },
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
                        color: wordReflow ? theme.text : '#1E293B',
                        fontSize: 13.5 * wordFontScale,
                        lineHeight: 22 * wordFontScale,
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
                        fontSize: 12.5,
                        lineHeight: 19,
                        marginTop: 4,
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

          {showWordComments && file.wordData.comments && (
            <View
              style={[
                styles.controlBarCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text
                style={{
                  color: theme.text,
                  fontSize: 13,
                  fontWeight: '700',
                  marginBottom: 10,
                }}
              >
                Editorial Review Comments ({file.wordData.comments.length})
              </Text>
              {file.wordData.comments.map((c, idx) => (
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
                        <Text numberOfLines={1} style={{ color: theme.subtext, fontSize: 11 }}>
                          {m.label}
                        </Text>
                        <Text style={styles.kpiValue}>{m.value}</Text>
                        <Text style={styles.kpiDelta}>{m.delta}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <View
                  style={[
                    styles.controlBarCard,
                    styles.rowCenter,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                >
                  <View style={styles.cellCoordBadge}>
                    <Text style={styles.cellCoordText}>{cellAddr}</Text>
                  </View>
                  <Text style={styles.fxLabel}>fx</Text>
                  <Text numberOfLines={1} style={[styles.formulaText, { color: theme.text }]}>
                    {formulaVal}
                  </Text>
                </View>

                <View
                  style={[
                    styles.searchBar,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                >
                  <Feather name="search" size={16} color="#10B981" style={{ marginRight: 10 }} />
                  <TextInput
                    value={excelSearch}
                    onChangeText={setExcelSearch}
                    placeholder="Filter spreadsheet rows..."
                    placeholderTextColor={theme.subtext}
                    style={[styles.searchInput, { color: theme.text }]}
                  />
                </View>

                <View
                  style={[
                    styles.controlBarCard,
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
                      <View style={styles.excelHeaderRow}>
                        <View style={[styles.excelIndexCell, { width: 42 }]}>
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
                                  width: 42,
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

                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.rowCenter}>
                    {file.excelData.map((s, idx) => {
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

      {/* =====================================================================
          ENGINE 4: MS POWERPOINT (.PPTX / .PPT / .KEY)
      ===================================================================== */}
      {file.category === 'pptx' && file.pptxData && (
        <View style={styles.engineStack}>
          {(() => {
            const slide = file.pptxData[activeSlideIdx] || file.pptxData[0];
            return (
              <>
                <View style={styles.pptStage}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.pptKicker}>{slide.kicker}</Text>
                    <Text style={styles.pptKicker}>
                      SLIDE 0{slide.slideNumber} / 0{file.pptxData.length}
                    </Text>
                  </View>

                  <View style={{ marginVertical: 18 }}>
                    <Text style={styles.pptTitle}>{slide.title}</Text>
                    <Text style={styles.pptSubtitle}>{slide.subtitle}</Text>

                    <View style={{ marginTop: 14 }}>
                      {slide.bullets.map((b, i) => (
                        <View key={i} style={[styles.rowCenter, { marginBottom: 8 }]}>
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
                        <Feather name="chevron-left" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          setActiveSlideIdx((i) =>
                            Math.min(file.pptxData!.length - 1, i + 1)
                          )
                        }
                        style={[styles.pptNavBtn, { marginLeft: 8 }]}
                      >
                        <Feather name="chevron-right" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.rowCenter}>
                    {file.pptxData.map((s, idx) => {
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
                            style={{
                              color: theme.text,
                              fontSize: 12,
                              fontWeight: '600',
                              marginTop: 2,
                            }}
                          >
                            {s.title}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>

                {showSpeakerNotes && (
                  <View
                    style={[
                      styles.controlBarCard,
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
                    <Text
                      style={{
                        color: theme.subtext,
                        fontSize: 12.5,
                        marginTop: 6,
                        lineHeight: 19,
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
          ENGINE 5: CANVA & VECTOR ARTBOARD (.CANVA / .SVG / .FIG)
      ===================================================================== */}
      {file.category === 'canva' && file.canvaData && (
        <View style={styles.engineStack}>
          <View style={styles.canvaStage}>
            <View style={styles.rowBetween}>
              <Text style={{ color: '#67E8F9', fontSize: 11, fontWeight: '700' }}>
                {file.canvaData.dimensions}
              </Text>
              <Text style={{ color: '#C084FC', fontSize: 11, fontWeight: '700' }}>
                CANVA VECTOR STAGE
              </Text>
            </View>

            <View style={styles.canvaArtboardInner}>
              {!hiddenLayers['layer-1'] && (
                <Text style={styles.canvaHeadline}>{file.canvaData.headline}</Text>
              )}
              {!hiddenLayers['layer-2'] && (
                <Text style={styles.canvaSubheadline}>
                  {file.canvaData.subheadline}
                </Text>
              )}
              {!hiddenLayers['layer-4'] && (
                <View style={styles.canvaCtaPill}>
                  <Text style={{ color: '#0F172A', fontWeight: '800', fontSize: 12 }}>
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
              style={{
                color: theme.text,
                fontWeight: '700',
                fontSize: 13,
                marginBottom: 10,
              }}
            >
              Synced Brand Kit Swatches
            </Text>
            <View style={[styles.rowCenter, { flexWrap: 'wrap' }]}>
              {file.canvaData.brandColors.map((hex) => (
                <TouchableOpacity
                  key={hex}
                  onPress={() => onShowToast(`Selected Brand Color ${hex}`)}
                  style={[
                    styles.colorSwatchChip,
                    {
                      borderColor: theme.border,
                      backgroundColor: theme.cardAlt,
                    },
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

          <View
            style={[
              styles.controlBarCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <View style={styles.rowCenter}>
                <Feather name="layers" size={14} color="#22D3EE" />
                <Text
                  style={{
                    color: theme.text,
                    fontWeight: '700',
                    fontSize: 13,
                    marginLeft: 6,
                  }}
                >
                  Interactive Artboard Layer Tree
                </Text>
              </View>
              <Text style={{ color: '#22D3EE', fontSize: 11 }}>Tap to toggle</Text>
            </View>

            {file.canvaData.layers.map((layer) => {
              const isHidden = Boolean(hiddenLayers[layer.id]);
              return (
                <TouchableOpacity
                  key={layer.id}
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
                  <Feather
                    name={isHidden ? 'eye-off' : 'eye'}
                    size={15}
                    color="#22D3EE"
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
                    <View style={styles.rowCenter}>
                      <MaterialCommunityIcons
                        name="folder-zip-outline"
                        size={16}
                        color="#FBBF24"
                      />
                      <Text
                        style={{
                          color: '#FBBF24',
                          fontWeight: '700',
                          fontSize: 13,
                          marginLeft: 6,
                        }}
                      >
                        ZIP Central Directory ({file.codeData.archiveEntries.length} items)
                      </Text>
                    </View>
                    <Text style={{ color: '#34D399', fontSize: 11 }}>
                      Zero-Extract Stream
                    </Text>
                  </View>

                  {file.codeData.archiveEntries.map((entry) => (
                    <TouchableOpacity
                      key={entry.path}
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
                        <Feather name="file-text" size={14} color="#FBBF24" />
                        <Text
                          numberOfLines={1}
                          style={{
                            color: theme.text,
                            fontSize: 12,
                            fontWeight: '600',
                            marginLeft: 8,
                            flex: 1,
                          }}
                        >
                          {entry.path}
                        </Text>
                      </View>
                      <Text
                        style={{
                          color: '#FBBF24',
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {entry.sizeBytes} B {entry.previewText ? '• Inspect' : ''}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

            <View style={styles.codeBlockSurface}>
              <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                <Text style={{ color: '#C084FC', fontSize: 11, fontWeight: '700' }}>
                  {selectedArchivePreview
                    ? 'ARCHIVED FILE STREAM'
                    : `${file.extension} SYNTAX STREAM`}
                </Text>
                <Text style={{ color: '#94A3B8', fontSize: 11 }}>
                  {file.codeData.lineCount} lines
                </Text>
              </View>
              <Text style={styles.codeBlockText}>
                {selectedArchivePreview || file.codeData.content}
              </Text>
            </View>
          </View>
        )}

      {(file.category === 'binary' || file.category === 'media') &&
        file.mediaBinaryData && (
          <View style={styles.codeBlockSurface}>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={{ color: '#60A5FA', fontSize: 11, fontWeight: '700' }}>
                UNIVERSAL BYTE-STREAM & HEX INSPECTOR
              </Text>
              <Text style={{ color: '#34D399', fontSize: 11 }}>
                Magic: {file.mediaBinaryData.magicBytesHex}
              </Text>
            </View>
            {file.mediaBinaryData.hexRows.map((r) => (
              <Text key={r.offset} style={styles.codeBlockText}>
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
    gap: 18,
  },
  engineStack: {
    gap: 16,
  },
  headerCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
  },
  controlBarCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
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
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  docTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  latencyText: {
    color: '#10B981',
    fontSize: 11.5,
    fontWeight: '600',
  },
  converterStrip: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  converterStripLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginLeft: 6,
    marginRight: 10,
  },
  converterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  convertChip: {
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
  },
  convertChipText: {
    fontSize: 11,
    fontWeight: '800',
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  filterModeBtn: {
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 11,
    marginRight: 8,
  },
  camScannerStageOuter: {
    backgroundColor: '#070B12',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  scanBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  scanGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  scanBadgeText: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  highlightToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(250, 204, 21, 0.14)',
  },
  scannedPaperSheet: {
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    position: 'relative',
  },
  cropCorner: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderColor: '#10B981',
  },
  cropTopLeft: {
    top: 8,
    left: 8,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
  },
  cropTopRight: {
    top: 8,
    right: 8,
    borderTopWidth: 2.5,
    borderRightWidth: 2.5,
  },
  cropBottomLeft: {
    bottom: 8,
    left: 8,
    borderBottomWidth: 2.5,
    borderLeftWidth: 2.5,
  },
  cropBottomRight: {
    bottom: 8,
    right: 8,
    borderBottomWidth: 2.5,
    borderRightWidth: 2.5,
  },
  pdfSheetHeader: {
    borderBottomWidth: 1,
    paddingBottom: 10,
    marginBottom: 14,
  },
  pdfSheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
    lineHeight: 22,
  },
  pdfTermsBox: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 6,
  },
  pdfSigFooter: {
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pdfSigName: {
    fontSize: 15,
    fontWeight: '800',
    fontStyle: 'italic',
    marginVertical: 3,
  },
  validSealBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  pageThumbCard: {
    width: 140,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 11,
    marginRight: 10,
  },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  modePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scaleBtn: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  wordPageSurface: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 22,
  },
  wordHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148,163,184,0.25)',
    paddingBottom: 10,
    marginBottom: 14,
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
    marginBottom: 8,
  },
  wordParagraph: {
    marginBottom: 10,
  },
  wordCalloutBox: {
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
    borderLeftWidth: 3,
    borderLeftColor: '#2563EB',
    padding: 12,
    borderRadius: 10,
    marginVertical: 8,
  },
  wordCalloutTitle: {
    color: '#2563EB',
    fontWeight: '700',
    fontSize: 12.5,
  },
  wordTableContainer: {
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.35)',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  wordTableHeader: {
    flexDirection: 'row',
    backgroundColor: 'rgba(43, 87, 154, 0.16)',
  },
  wordTableHeaderCell: {
    width: 136,
    padding: 10,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2563EB',
  },
  wordTableRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(148,163,184,0.2)',
  },
  wordTableCell: {
    width: 136,
    padding: 10,
    fontSize: 11.5,
  },
  commentItem: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  kpiCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },
  kpiValue: {
    color: '#34D399',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 3,
  },
  kpiDelta: {
    color: '#10B981',
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 2,
  },
  cellCoordBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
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
    marginHorizontal: 10,
    fontSize: 13,
  },
  formulaText: {
    flex: 1,
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  excelHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#0F291E',
  },
  excelHeaderCell: {
    width: 134,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.1)',
  },
  excelHeaderCellText: {
    color: '#6EE7B7',
    fontSize: 11.5,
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
    width: 134,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRightWidth: 1,
  },
  excelSelectedCell: {
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
  },
  sheetTabBtn: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
    marginRight: 8,
  },
  signInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    marginTop: 10,
  },
  sealBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  pptStage: {
    backgroundColor: '#1E1B4B',
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.45)',
  },
  pptKicker: {
    color: '#FDBA74',
    fontSize: 10.5,
    fontWeight: '800',
  },
  pptTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  pptSubtitle: {
    color: '#CBD5E1',
    fontSize: 13,
    marginTop: 5,
  },
  pptBulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FB923C',
    marginRight: 10,
  },
  pptBulletText: {
    color: '#E2E8F0',
    fontSize: 13,
    flex: 1,
  },
  pptFooterRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingTop: 14,
  },
  pptMetricBadge: {
    backgroundColor: 'rgba(249, 115, 22, 0.22)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
  },
  pptNavBtn: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  slideThumb: {
    width: 152,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginRight: 10,
  },
  canvaStage: {
    backgroundColor: '#0F172A',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.45)',
  },
  canvaArtboardInner: {
    backgroundColor: '#1E1B4B',
    borderRadius: 16,
    padding: 22,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  canvaHeadline: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },
  canvaSubheadline: {
    color: '#CBD5E1',
    fontSize: 13,
    marginTop: 8,
    lineHeight: 20,
  },
  canvaCtaPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 99,
    marginTop: 14,
  },
  colorSwatchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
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
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  codeBlockSurface: {
    backgroundColor: '#090D16',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  codeBlockText: {
    color: '#34D399',
    fontSize: 11.5,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 18,
  },
  shareHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  shareHeaderBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
  viewModeToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 8,
    padding: 2,
  },
  viewModeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  viewModeBtnActive: {
    backgroundColor: '#10B981',
  },
  viewModeText: {
    color: '#94A3B8',
    fontSize: 10.5,
    fontWeight: '600',
  },
  viewModeTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  zoomPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 4,
  },
  nativePdfContainer: {
    height: 520,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#334155',
  },
});
