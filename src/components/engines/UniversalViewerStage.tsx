import React, { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { UniversalFileItem, whenLabel } from '../../core/file-types';
import {
  CONVERTIBLE_TARGETS,
  ConvertibleTargetFormat,
  exportAndShareConvertedFile,
} from '../../core/format-converter';
import { recalculateSheetFormulas } from '../../core/formula-engine';
import {
  AppThemeColors,
  elevation,
  MONO_FONT,
  NATIVE_FORMAT_PALETTE,
  RADIUS,
  SPACE,
  TYPE,
} from '../../theme/theme';
import { useLayout } from '../../theme/useLayout';
import { FormatEmblem } from '../icons/FormatEmblem';
import { WordPages } from '../document/WordPages';
import { PdfPages } from '../document/PdfPages';
import { SlideDeck } from '../document/SlideDeck';
import { ArtboardView } from '../document/ArtboardView';
import { StageToggle } from '../document/PageStage';
import { OriginalDocumentView } from '../document/OriginalDocumentView';
import { originalKindOf } from '../../core/original-file';
import { pdfDataFromRenderer } from '../../core/pdf-text';
import { Button, Chip, IconButton, Segmented, TextField } from '../ui/primitives';

const TARGET_SHORT_LABEL: Record<ConvertibleTargetFormat, string> = {
  pdf: 'PDF',
  word: 'Word',
  pptx: 'Slides',
  excel: 'Sheet',
};

interface UniversalViewerStageProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  onBack: () => void;
  onConvertFormat: (
    sourceFile: UniversalFileItem,
    targetFormat: ConvertibleTargetFormat
  ) => void;
  onUpdateFile: (updatedFile: UniversalFileItem) => void;
  /** Swap in better parsed data (e.g. exact PDF text) without counting as an edit */
  onEnrichFile?: (id: string, patch: Partial<UniversalFileItem>) => void;
  onSplitPdfPage?: (sourceFile: UniversalFileItem, pageIndex: number) => void;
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
    badgeLabel: 'Magic Color',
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
    badgeLabel: 'Original',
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
    badgeLabel: 'B&W',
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
    badgeLabel: 'Grayscale',
  },
  {
    id: 'night',
    label: 'Carbon Dark',
    paperBg: '#121215',
    paperBorder: '#27272A',
    titleColor: '#FAFAFA',
    bodyColor: '#D4D4D8',
    mutedColor: '#71717A',
    accentColor: '#D9B26A',
    highlightBg: 'rgba(59, 130, 246, 0.24)',
    badgeLabel: 'Dark',
  },
];

/** Tool buttons: horizontal scroller on phones, wrapping row elsewhere */
const ToolRow: React.FC<{ scroll: boolean; children: React.ReactNode }> = ({
  scroll,
  children,
}) =>
  scroll ? (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ width: '100%', flexGrow: 0 }}
      contentContainerStyle={[styles.rowCenterGap, { paddingRight: SPACE.xs }]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.rowCenterGap, { flexWrap: 'wrap' }]}>{children}</View>
  );

export const UniversalViewerStage: React.FC<UniversalViewerStageProps> = ({
  file,
  theme,
  onBack,
  onConvertFormat,
  onUpdateFile,
  onEnrichFile,
  onSplitPdfPage,
  onShowToast,
}) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isCompact = windowWidth < 380;
  const isMobile = windowWidth < 680;
  const { isPhone } = useLayout();

  // Universal Live Editor State
  const [isEditing, setIsEditing] = useState(false);

  // Undo / Redo History Stack
  const [undoStack, setUndoStack] = useState<UniversalFileItem[]>([]);
  const [redoStack, setRedoStack] = useState<UniversalFileItem[]>([]);

  // In-Document Find & Replace State
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');

  // Reset Undo/Redo and Page Indexes when switching files
  useEffect(() => {
    setUndoStack([]);
    setRedoStack([]);
    setActivePdfPage(0);
    setActiveSlideIdx(0);
    setActiveSheetIdx(0);
  }, [file.id]);

  // Word state
  const [wordReflow, setWordReflow] = useState(false);
  const [wordFontScale, setWordFontScale] = useState(1);
  const [showWordComments, setShowWordComments] = useState(false);

  // Excel state
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [selectedCellCoord, setSelectedCellCoord] = useState('0-0');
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
  const [showWatermarkBox, setShowWatermarkBox] = useState(false);
  const [customWatermarkInput, setCustomWatermarkInput] = useState(
    file.pdfData?.watermark || 'CONFIDENTIAL'
  );

  // PPTX state
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);

  // Canva state
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});

  // Archive / Code state
  // Imported PDF/DOCX/PPTX files open in their original, unmodified rendering
  const originalKind = originalKindOf(file);
  const [showOriginal, setShowOriginal] = useState(true);
  useEffect(() => {
    setShowOriginal(true);
  }, [file.id]);

  // The import-time PDF text is a quick estimate; once pdf.js has read the real
  // pages, use that for the editable view (never over text the user has edited).
  const applyRendererPdfText = (data: Parameters<typeof pdfDataFromRenderer>[1]) => {
    const pdf = file.pdfData;
    if (!pdf || !onEnrichFile) return;
    const legacyImport = pdf.textSource === undefined && file.source === 'Device Upload' && !/Edited/.test(file.subtitle);
    if (pdf.textSource !== 'estimate' && !legacyImport) return;
    if (!data.pages.some((p) => p.paras.length)) return; // scanned images: keep the estimate
    const next = pdfDataFromRenderer(file.name, data, pdf);
    onEnrichFile(file.id, {
      pdfData: next,
      subtitle: `${next.pageCount} ${next.pageCount === 1 ? 'page' : 'pages'} • PDF`,
    });
  };

  const [selectedArchivePath, setSelectedArchivePath] = useState<string | null>(
    null
  );

  const availableTargets = CONVERTIBLE_TARGETS.filter(
    (t) => t.format !== file.category
  );

  const activeScanStyle =
    CAMSCANNER_FILTERS.find((f) => f.id === scanFilter) ||
    CAMSCANNER_FILTERS[0];

  const pushHistoryAndUpdate = (nextFile: UniversalFileItem) => {
    setUndoStack((prev) => [...prev.slice(-19), file]);
    setRedoStack([]);
    onUpdateFile(nextFile);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previousState = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-19), file]);
    onUpdateFile(previousState);
    onShowToast('Undid last change');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextState = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-19), file]);
    onUpdateFile(nextState);
    onShowToast('Redid change');
  };

  const toggleEditMode = () => {
    if (isEditing) {
      setIsEditing(false);
      onShowToast(`Saved changes to ${file.name}`);
    } else {
      if (file.category === 'pdf' && pdfViewMode === 'native') {
        setPdfViewMode('camscanner');
      }
      setIsEditing(true);
      onShowToast(`Editing ${file.name} — tap any field to modify`);
    }
  };

  // =========================================================================
  // MUTATION HELPERS FOR ALL 6 FORMAT ENGINES
  // =========================================================================

  const updateFileName = (newName: string) => {
    pushHistoryAndUpdate({
      ...file,
      name: newName,
      updatedAt: 'Edited just now',
    });
  };

  // 1. PDF Mutation Helpers
  const updatePdfData = (
    updater: (
      pdf: NonNullable<UniversalFileItem['pdfData']>
    ) => NonNullable<UniversalFileItem['pdfData']>
  ) => {
    if (!file.pdfData) return;
    const nextPdf = updater(file.pdfData);
    pushHistoryAndUpdate({
      ...file,
      // Once the user edits, renderer text must never overwrite their changes
      pdfData: { ...nextPdf, textSource: 'edited' },
      updatedAt: 'Edited just now',
      subtitle: `${nextPdf.pages.length} ${nextPdf.pages.length === 1 ? 'page' : 'pages'} • Edited`,
    });
  };

  // 2. Word Mutation Helpers
  const updateWordData = (
    updater: (
      word: NonNullable<UniversalFileItem['wordData']>
    ) => NonNullable<UniversalFileItem['wordData']>
  ) => {
    if (!file.wordData) return;
    const nextWord = updater(file.wordData);
    const totalWords = nextWord.sections.reduce(
      (sum, s) =>
        sum +
        (s.heading ? s.heading.trim().split(/\s+/).filter(Boolean).length : 0) +
        s.paragraphs
          .join(' ')
          .trim()
          .split(/\s+/)
          .filter(Boolean).length,
      0
    );
    const updatedWord = {
      ...nextWord,
      wordCount: Math.max(1, totalWords),
      pageCount: Math.max(1, Math.ceil(totalWords / 250)),
    };
    pushHistoryAndUpdate({
      ...file,
      wordData: updatedWord,
      updatedAt: 'Edited just now',
      subtitle: `${updatedWord.pageCount}p • ${updatedWord.wordCount} words • Edited`,
    });
  };

  // 3. Excel Mutation Helpers
  const updateExcelData = (
    updater: (
      sheets: NonNullable<UniversalFileItem['excelData']>
    ) => NonNullable<UniversalFileItem['excelData']>
  ) => {
    if (!file.excelData) return;
    const nextSheets = updater(file.excelData);
    const totalRows = nextSheets.reduce((acc, s) => acc + s.rows.length, 0);
    pushHistoryAndUpdate({
      ...file,
      excelData: nextSheets,
      updatedAt: 'Edited just now',
      subtitle: `${nextSheets.length} Sheets • ${totalRows} rows • Edited`,
    });
  };

  // 4. PowerPoint Mutation Helpers
  const updatePptxData = (
    updater: (
      slides: NonNullable<UniversalFileItem['pptxData']>
    ) => NonNullable<UniversalFileItem['pptxData']>
  ) => {
    if (!file.pptxData) return;
    const nextSlides = updater(file.pptxData);
    pushHistoryAndUpdate({
      ...file,
      pptxData: nextSlides,
      updatedAt: 'Edited just now',
      subtitle: `${nextSlides.length} Slides • 16:9 Deck • Edited`,
    });
  };

  // 5. Canva / Vector Mutation Helpers
  const updateCanvaData = (
    updater: (
      canva: NonNullable<UniversalFileItem['canvaData']>
    ) => NonNullable<UniversalFileItem['canvaData']>
  ) => {
    if (!file.canvaData) return;
    const nextCanva = updater(file.canvaData);
    pushHistoryAndUpdate({
      ...file,
      canvaData: nextCanva,
      updatedAt: 'Edited just now',
      subtitle: `${nextCanva.layers.length} Vector Layers • Edited`,
    });
  };

  // 6. Code / Archive Mutation Helpers
  const updateCodeContent = (newText: string) => {
    if (!file.codeData) return;
    if (selectedArchivePath && file.codeData.archiveEntries) {
      const nextEntries = file.codeData.archiveEntries.map((entry) =>
        entry.path === selectedArchivePath
          ? {
              ...entry,
              previewText: newText,
              sizeBytes: newText.length,
            }
          : entry
      );
      pushHistoryAndUpdate({
        ...file,
        codeData: {
          ...file.codeData,
          archiveEntries: nextEntries,
        },
        updatedAt: 'Edited just now',
      });
      return;
    }

    const lines = newText.split(/\r?\n/).length;
    pushHistoryAndUpdate({
      ...file,
      codeData: {
        ...file.codeData,
        content: newText,
        lineCount: lines,
      },
      updatedAt: 'Edited just now',
      subtitle: `${lines} lines • Edited`,
    });
  };

  // Universal In-Document Find & Replace Engine
  const handleExecuteReplaceAll = () => {
    const q = findQuery.trim();
    if (!q) {
      onShowToast('Enter a search term to find');
      return;
    }
    const r = replaceQuery;
    const replaceStr = (str: string) => str.split(q).join(r);

    if (file.category === 'word' && file.wordData) {
      updateWordData((w) => ({
        ...w,
        title: replaceStr(w.title),
        sections: w.sections.map((s) => ({
          ...s,
          heading: s.heading ? replaceStr(s.heading) : undefined,
          paragraphs: s.paragraphs.map(replaceStr),
          callout: s.callout
            ? {
                title: replaceStr(s.callout.title),
                body: replaceStr(s.callout.body),
              }
            : undefined,
          table: s.table
            ? {
                headers: s.table.headers.map(replaceStr),
                rows: s.table.rows.map((row) => row.map(replaceStr)),
              }
            : undefined,
        })),
      }));
      onShowToast(`Replaced "${q}" with "${r}" across DOCX`);
    } else if (file.category === 'pdf' && file.pdfData) {
      updatePdfData((pdf) => ({
        ...pdf,
        pages: pdf.pages.map((p) => ({
          ...p,
          title: replaceStr(p.title),
          clauses: p.clauses.map((c) => ({
            ...c,
            heading: replaceStr(c.heading),
            text: replaceStr(c.text),
            highlighted: c.highlighted ? replaceStr(c.highlighted) : undefined,
          })),
          keyTerms: p.keyTerms?.map((kt) => ({
            label: replaceStr(kt.label),
            value: replaceStr(kt.value),
          })),
        })),
      }));
      onShowToast(`Replaced "${q}" with "${r}" across PDF`);
    } else if (file.category === 'pptx' && file.pptxData) {
      updatePptxData((slides) =>
        slides.map((s) => ({
          ...s,
          title: replaceStr(s.title),
          subtitle: replaceStr(s.subtitle),
          bullets: s.bullets.map(replaceStr),
          speakerNotes: replaceStr(s.speakerNotes),
        }))
      );
      onShowToast(`Replaced "${q}" with "${r}" across Slides`);
    } else if (file.category === 'excel' && file.excelData) {
      updateExcelData((sheets) =>
        sheets.map((s) => ({
          ...s,
          columns: s.columns.map(replaceStr),
          rows: s.rows.map((row) => row.map((cell) => replaceStr(String(cell)))),
        }))
      );
      onShowToast(`Replaced "${q}" with "${r}" across Sheets`);
    } else if (file.category === 'canva' && file.canvaData) {
      updateCanvaData((c) => ({
        ...c,
        headline: replaceStr(c.headline),
        subheadline: replaceStr(c.subheadline),
        ctaText: replaceStr(c.ctaText),
      }));
      onShowToast(`Replaced "${q}" with "${r}" on Canvas`);
    } else if (file.codeData) {
      updateCodeContent(replaceStr(file.codeData.content));
      onShowToast(`Replaced "${q}" with "${r}" in Source Code`);
    }
  };

  const handleExportCurrent = async () => {
    if (isExporting) return;
    setIsExporting(true);
    onShowToast(`Preparing ${file.extension}...`);
    const target = (
      ['pdf', 'word', 'pptx', 'excel'].includes(file.category)
        ? file.category
        : 'pdf'
    ) as ConvertibleTargetFormat;
    const res = await exportAndShareConvertedFile(file, target);
    setIsExporting(false);
    onShowToast(res.message);
  };

  const renderHeaderActions = () => (
    <View style={[styles.headerActions, isPhone && { flex: 1 }]}>
      {(undoStack.length > 0 || redoStack.length > 0) && (
        <>
          <IconButton
            icon="rotate-ccw"
            onPress={handleUndo}
            disabled={undoStack.length === 0}
            variant="soft"
            accessibilityLabel="Undo"
          />
          <IconButton
            icon="rotate-cw"
            onPress={handleRedo}
            disabled={redoStack.length === 0}
            variant="soft"
            accessibilityLabel="Redo"
          />
        </>
      )}
      <IconButton
        icon="search"
        onPress={() => setShowFindReplace((v) => !v)}
        variant={showFindReplace ? 'active' : 'soft'}
        accessibilityLabel="Find and replace"
      />
      <Button
        label={isEditing ? 'Done' : 'Edit'}
        icon={isEditing ? 'check' : 'edit-3'}
        variant={isEditing ? 'primary' : 'soft'}
        size="md"
        flex={isPhone}
        onPress={toggleEditMode}
        style={isEditing ? { backgroundColor: theme.success } : undefined}
      />
      <Button
        label={isExporting ? 'Saving' : 'Export'}
        icon="share"
        variant="primary"
        size="md"
        flex={isPhone}
        loading={isExporting}
        onPress={handleExportCurrent}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {/* 1. Document Header — title bar, actions, find & replace, convert */}
      <View
        style={[
          styles.headerCard,
          elevation(theme, 1),
          {
            backgroundColor: theme.card,
            borderColor: isEditing ? theme.accent : theme.border,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <IconButton
            icon="arrow-left"
            onPress={onBack}
            variant="soft"
            accessibilityLabel="Back"
          />
          <FormatEmblem
            category={file.category}
            extension={file.extension}
            size="md"
          />
          <View style={styles.docTitleCol}>
            {isEditing ? (
              <TextInput
                value={file.name}
                onChangeText={updateFileName}
                style={[
                  styles.docTitleInput,
                  {
                    color: theme.text,
                    borderColor: theme.accent,
                    backgroundColor: theme.cardAlt,
                  },
                ]}
                placeholder="Document name"
                placeholderTextColor={theme.muted}
              />
            ) : (
              <Text
                numberOfLines={1}
                style={[TYPE.subhead, { color: theme.text }]}
              >
                {file.name}
              </Text>
            )}
            <Text
              numberOfLines={1}
              style={[styles.docMeta, { color: theme.muted }]}
            >
              {NATIVE_FORMAT_PALETTE[file.category]?.label || file.extension} ·{' '}
              {file.sizeFormatted} · {whenLabel(file)}
            </Text>
          </View>

          {!isPhone && renderHeaderActions()}
        </View>

        {isPhone && (
          <View style={styles.headerActionsPhoneRow}>{renderHeaderActions()}</View>
        )}

        {/* Friendly editing indicator */}
        {isEditing && (
          <View
            style={[
              styles.editActiveBanner,
              { backgroundColor: theme.accentSoft },
            ]}
          >
            <View
              style={[styles.scanGreenDot, { backgroundColor: theme.accent }]}
            />
            <Text
              numberOfLines={1}
              style={[styles.editBannerText, { color: theme.accentText }]}
            >
              Editing — changes save automatically
            </Text>
          </View>
        )}

        {/* Find & Replace drawer */}
        {showFindReplace && (
          <View
            style={[
              styles.findReplaceBar,
              { backgroundColor: theme.cardAlt, borderColor: theme.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.drawerTitle, { color: theme.text }]}>
                Find & replace
              </Text>
              <IconButton
                icon="x"
                size={32}
                variant="ghost"
                onPress={() => setShowFindReplace(false)}
                accessibilityLabel="Close find and replace"
              />
            </View>
            <View
              style={[
                styles.findReplaceInputsRow,
                isPhone && { flexDirection: 'column', alignItems: 'stretch' },
              ]}
            >
              <TextField
                value={findQuery}
                onChangeText={setFindQuery}
                placeholder="Find"
                icon="search"
                autoCapitalize="none"
                style={[
                  { backgroundColor: theme.card },
                  !isPhone && { flex: 1 },
                ]}
              />
              <TextField
                value={replaceQuery}
                onChangeText={setReplaceQuery}
                placeholder="Replace with"
                icon="corner-down-right"
                autoCapitalize="none"
                style={[
                  { backgroundColor: theme.card },
                  !isPhone && { flex: 1 },
                ]}
              />
              <Button
                label="Replace all"
                icon="repeat"
                onPress={handleExecuteReplaceAll}
                fullWidth={isPhone}
              />
            </View>
          </View>
        )}

        {/* Convert strip */}
        <View
          style={[styles.converterStrip, { borderTopColor: theme.border }]}
        >
          <Text
            numberOfLines={1}
            style={[styles.converterStripLabel, { color: theme.muted, flexShrink: 0 }]}
          >
            Convert to
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.converterPillsRow}
          >
            {availableTargets.map((target) => (
              <Chip
                key={target.format}
                label={TARGET_SHORT_LABEL[target.format] || target.ext}
                dotColor={NATIVE_FORMAT_PALETTE[target.format].solidHex}
                onPress={() => onConvertFormat(file, target.format)}
              />
            ))}
          </ScrollView>
        </View>
      </View>
      {/* Original vs editable view for files imported from the device */}
      {originalKind && !isEditing ? (
        <Segmented
          value={showOriginal ? 'original' : 'editable'}
          onChange={(v) => setShowOriginal(v === 'original')}
          options={[
            { value: 'original', label: 'Original', icon: 'file' },
            { value: 'editable', label: 'Editable', icon: 'edit-3' },
          ]}
        />
      ) : null}

      {originalKind && showOriginal && !isEditing ? (
        <OriginalDocumentView
          uri={file.rawUri!}
          kind={originalKind}
          height={Math.max(440, windowHeight - (isMobile ? 120 : 170))}
          onFallback={() => setShowOriginal(false)}
          onText={originalKind === 'pdf' ? applyRendererPdfText : undefined}
        />
      ) : (
      <>
      {/* =====================================================================
          ENGINE 1: ADOBE PDF — CAMSCANNER PRO HD READER, OCR & LIVE PDF EDITOR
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
                  PDF tools
                </Text>
              </View>

              <ToolRow scroll={isPhone}>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={toggleEditMode}
                  style={[
                    styles.toolBtnSm,
                    {
                      backgroundColor: isEditing
                        ? theme.accent
                        : theme.cardAlt,
                      borderColor: isEditing ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Feather
                    name="edit-2"
                    size={11}
                    color={isEditing ? '#FFFFFF' : theme.text}
                  />
                  <Text
                    style={[
                      styles.toolBtnSmText,
                      { color: isEditing ? '#FFFFFF' : theme.text },
                    ]}
                  >
                    {isEditing ? 'Editing PDF' : 'Edit Text'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => setShowWatermarkBox((v) => !v)}
                  style={[
                    styles.toolBtnSm,
                    {
                      backgroundColor: showWatermarkBox
                        ? theme.primaryBg
                        : theme.cardAlt,
                      borderColor: showWatermarkBox
                        ? theme.primaryBg
                        : theme.border,
                    },
                  ]}
                >
                  <Feather
                    name="shield"
                    size={11}
                    color={showWatermarkBox ? theme.primaryText : theme.text}
                  />
                  <Text
                    style={[
                      styles.toolBtnSmText,
                      {
                        color: showWatermarkBox
                          ? theme.primaryText
                          : theme.text,
                      },
                    ]}
                  >
                    Watermark
                  </Text>
                </TouchableOpacity>

                {onSplitPdfPage && file.pdfData.pages.length > 1 && (
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => onSplitPdfPage(file, activePdfPage)}
                    style={[
                      styles.toolBtnSm,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Feather name="scissors" size={11} color={theme.text} />
                    <Text
                      style={[styles.toolBtnSmText, { color: theme.text }]}
                    >
                      Split Page
                    </Text>
                  </TouchableOpacity>
                )}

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
                    OCR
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
              </ToolRow>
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

          {/* Watermark Stamp Drawer */}
          {showWatermarkBox && (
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
                <Text style={[styles.toolbarTitle, { color: theme.text }]}>
                  Watermark
                </Text>
                <TouchableOpacity onPress={() => setShowWatermarkBox(false)}>
                  <Feather name="x" size={14} color={theme.subtext} />
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: 10 }}
                contentContainerStyle={{ gap: 6 }}
              >
                {['NONE', 'CONFIDENTIAL', 'DRAFT', 'PAID', 'VERIFIED'].map(
                  (preset) => {
                    const currentWm = file.pdfData?.watermark || 'NONE';
                    const isActive = currentWm === preset;
                    return (
                      <TouchableOpacity
                        key={preset}
                        onPress={() => {
                          const nextWm =
                            preset === 'NONE' ? undefined : preset;
                          setCustomWatermarkInput(preset);
                          updatePdfData((pdf) => ({
                            ...pdf,
                            watermark: nextWm,
                          }));
                          onShowToast(
                            nextWm
                              ? `Applied "${nextWm}" watermark`
                              : 'Removed watermark'
                          );
                        }}
                        style={[
                          styles.filterModeBtn,
                          {
                            backgroundColor: isActive
                              ? theme.primaryBg
                              : theme.cardAlt,
                            borderColor: isActive
                              ? theme.primaryBg
                              : theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterModeBtnText,
                            {
                              color: isActive ? theme.primaryText : theme.text,
                              fontWeight: '600',
                            },
                          ]}
                        >
                          {preset}
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}
              </ScrollView>

              <View style={[styles.findReplaceInputsRow, { marginTop: 8 }]}>
                <TextInput
                  value={customWatermarkInput}
                  onChangeText={setCustomWatermarkInput}
                  placeholder="Custom watermark text..."
                  placeholderTextColor={theme.muted}
                  style={[
                    styles.inlineEditInputSm,
                    {
                      flex: 1,
                      color: theme.text,
                      backgroundColor: theme.bg,
                      borderColor: theme.border,
                    },
                  ]}
                />
                <TouchableOpacity
                  onPress={() => {
                    const trimmed = customWatermarkInput.trim();
                    updatePdfData((pdf) => ({
                      ...pdf,
                      watermark: trimmed || undefined,
                    }));
                    setShowWatermarkBox(false);
                    onShowToast(
                      trimmed
                        ? `Applied "${trimmed}" watermark`
                        : 'Removed watermark'
                    );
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
                    Apply
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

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
                  Extracted text · Page {activePdfPage + 1}
                </Text>
                <TouchableOpacity onPress={() => onConvertFormat(file, 'word')}>
                  <Text
                    style={{
                      color: theme.text,
                      fontSize: 13,
                      fontWeight: '600',
                    }}
                  >
                    Convert to Word →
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
                  .map((c) => [c.heading, `${c.text}${c.highlighted || ''}`].filter(Boolean).join('\n'))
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
                Digital signature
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
                    updatePdfData((pdf) => ({
                      ...pdf,
                      isSigned: true,
                      signerName: pdfSignerName,
                    }));
                    setShowSignBox(false);
                    onShowToast('Document signed');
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
                    Sign document
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* CamScanner Viewport Frame */}
          {!isEditing && pdfViewMode === 'camscanner' ? (
            <PdfPages
              pdf={file.pdfData}
              paper={activeScanStyle}
              highlights={pdfHighlightOn}
              onActiveChange={setActivePdfPage}
              tools={
                <>
                  <StageToggle
                    icon="edit-3"
                    label="Highlights"
                    active={pdfHighlightOn}
                    onPress={() => setPdfHighlightOn((v) => !v)}
                  />
                  {file.rawUri ? (
                    <StageToggle
                      icon="file"
                      label="Original"
                      onPress={() => (originalKind ? setShowOriginal(true) : setPdfViewMode('native'))}
                    />
                  ) : null}
                </>
              }
            />
          ) : (() => {
            const pageIdx = Math.min(
              activePdfPage,
              file.pdfData.pages.length - 1
            );
            const page =
              file.pdfData.pages[pageIdx] || file.pdfData.pages[0];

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
                {/* Responsive Wrapped Status & Zoom Bar */}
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
                    {file.rawUri && !isEditing && (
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
                        {pdfHighlightOn ? 'Highlights on' : 'Highlights off'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {pdfViewMode === 'native' && file.rawUri && !isEditing ? (
                  <View
                    style={[
                      styles.nativePdfContainer,
                      { borderColor: theme.border },
                    ]}
                  >
                    {/* pdf.js renderer: Android's WebView can't display a PDF from a file URI */}
                    <OriginalDocumentView
                      uri={file.rawUri}
                      kind="pdf"
                      height={500}
                      onFallback={() => setPdfViewMode('camscanner')}
                      onText={applyRendererPdfText}
                    />
                  </View>
                ) : (
                  /* Scanned Document Sheet — Supports Both Read & Live Edit Modes */
                  <View
                    style={[
                      styles.scannedPaperSheet,
                      {
                        backgroundColor: activeScanStyle.paperBg,
                        borderColor: isEditing
                          ? theme.accent
                          : activeScanStyle.paperBorder,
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
                      {isEditing ? (
                        <TextInput
                          value={file.pdfData.docId}
                          onChangeText={(txt) =>
                            updatePdfData((pdf) => ({ ...pdf, docId: txt }))
                          }
                          style={[
                            styles.inlineEditInputSm,
                            {
                              color: activeScanStyle.titleColor,
                              borderColor: activeScanStyle.paperBorder,
                              minWidth: 130,
                            },
                          ]}
                          placeholder="Document ID..."
                        />
                      ) : (
                        <Text
                          style={[
                            styles.pdfHeaderMono,
                            { color: activeScanStyle.mutedColor },
                          ]}
                        >
                          ID: {file.pdfData.docId}
                        </Text>
                      )}
                      <View style={styles.rowCenterGap}>
                        {file.pdfData.watermark ? (
                          <View style={styles.watermarkStampPill}>
                            <Text style={styles.watermarkStampPillText}>
                              {file.pdfData.watermark}
                            </Text>
                          </View>
                        ) : null}
                        <Text
                          style={[
                            styles.pdfHeaderMono,
                            { color: activeScanStyle.accentColor },
                          ]}
                        >
                          PAGE {page.pageNumber} / {file.pdfData.pages.length}
                        </Text>
                      </View>
                    </View>

                    {/* Document Title */}
                    {isEditing ? (
                      <View style={{ marginBottom: 12 }}>
                        <Text
                          style={[
                            styles.fieldEditLabel,
                            { color: activeScanStyle.mutedColor },
                          ]}
                        >
                          PAGE TITLE
                        </Text>
                        <TextInput
                          value={page.title}
                          onChangeText={(txt) =>
                            updatePdfData((pdf) => ({
                              ...pdf,
                              pages: pdf.pages.map((p, i) =>
                                i === pageIdx ? { ...p, title: txt } : p
                              ),
                            }))
                          }
                          style={[
                            styles.inlineEditInput,
                            {
                              color: activeScanStyle.titleColor,
                              borderColor: activeScanStyle.paperBorder,
                              fontWeight: '700',
                              fontSize: 15,
                            },
                          ]}
                        />
                      </View>
                    ) : page.title ? (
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
                    ) : null}

                    {/* Scanned Camera / Gallery Image Preview */}
                    {page.scanImageUri && (
                      <View
                        style={[
                          styles.scannedImageFrame,
                          { borderColor: activeScanStyle.paperBorder },
                        ]}
                      >
                        <Image
                          source={{ uri: page.scanImageUri }}
                          style={styles.scannedImagePreview}
                          resizeMode="contain"
                        />
                        <View
                          style={[
                            styles.scannedImageCaptionRow,
                            { borderTopColor: activeScanStyle.paperBorder },
                          ]}
                        >
                          <Text
                            style={[
                              styles.pdfHeaderMono,
                              { color: activeScanStyle.mutedColor },
                            ]}
                          >
                            Scanned image
                          </Text>
                        </View>
                      </View>
                    )}

                    {/* Key Terms Grid (Read + Edit + Add) */}
                    {(page.keyTerms && page.keyTerms.length > 0) || isEditing ? (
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
                        {(page.keyTerms || []).map((kt, i) => (
                          <View
                            key={i}
                            style={{
                              marginBottom: 8,
                            }}
                          >
                            {isEditing ? (
                              <View style={styles.editKeyTermRow}>
                                <TextInput
                                  value={kt.label}
                                  onChangeText={(txt) =>
                                    updatePdfData((pdf) => ({
                                      ...pdf,
                                      pages: pdf.pages.map((p, pIdx) =>
                                        pIdx === pageIdx
                                          ? {
                                              ...p,
                                              keyTerms: (p.keyTerms || []).map(
                                                (item, kIdx) =>
                                                  kIdx === i
                                                    ? { ...item, label: txt }
                                                    : item
                                              ),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                  placeholder="Field Label"
                                  style={[
                                    styles.inlineEditInputSm,
                                    {
                                      flex: 1,
                                      color: activeScanStyle.mutedColor,
                                      borderColor: activeScanStyle.paperBorder,
                                    },
                                  ]}
                                />
                                <TextInput
                                  value={kt.value}
                                  onChangeText={(txt) =>
                                    updatePdfData((pdf) => ({
                                      ...pdf,
                                      pages: pdf.pages.map((p, pIdx) =>
                                        pIdx === pageIdx
                                          ? {
                                              ...p,
                                              keyTerms: (p.keyTerms || []).map(
                                                (item, kIdx) =>
                                                  kIdx === i
                                                    ? { ...item, value: txt }
                                                    : item
                                              ),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                  placeholder="Value"
                                  style={[
                                    styles.inlineEditInputSm,
                                    {
                                      flex: 1.5,
                                      color: activeScanStyle.titleColor,
                                      borderColor: activeScanStyle.paperBorder,
                                      fontWeight: '600',
                                    },
                                  ]}
                                />
                                <TouchableOpacity
                                  onPress={() =>
                                    updatePdfData((pdf) => ({
                                      ...pdf,
                                      pages: pdf.pages.map((p, pIdx) =>
                                        pIdx === pageIdx
                                          ? {
                                              ...p,
                                              keyTerms: (
                                                p.keyTerms || []
                                              ).filter((_, kIdx) => kIdx !== i),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                  style={styles.deleteIconBtn}
                                >
                                  <Feather
                                    name="trash-2"
                                    size={13}
                                    color="#EF4444"
                                  />
                                </TouchableOpacity>
                              </View>
                            ) : (
                              <>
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
                              </>
                            )}
                          </View>
                        ))}

                        {isEditing && (
                          <TouchableOpacity
                            onPress={() =>
                              updatePdfData((pdf) => ({
                                ...pdf,
                                pages: pdf.pages.map((p, pIdx) =>
                                  pIdx === pageIdx
                                    ? {
                                        ...p,
                                        keyTerms: [
                                          ...(p.keyTerms || []),
                                          {
                                            label: 'New Field',
                                            value: 'Enter value',
                                          },
                                        ],
                                      }
                                    : p
                                ),
                              }))
                            }
                            style={[
                              styles.addBlockBtn,
                              { borderColor: activeScanStyle.paperBorder },
                            ]}
                          >
                            <Feather
                              name="plus"
                              size={12}
                              color={activeScanStyle.titleColor}
                            />
                            <Text
                              style={[
                                styles.addBlockBtnText,
                                { color: activeScanStyle.titleColor },
                              ]}
                            >
                              Add Key Term Field
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ) : null}

                    {/* Scanned Clauses & Paragraphs (Read + Edit + Add) */}
                    {page.clauses.map((c, idx) => (
                      <View key={idx} style={{ marginTop: 12 }}>
                        {isEditing ? (
                          <View
                            style={[
                              styles.editableBlockBox,
                              { borderColor: activeScanStyle.paperBorder },
                            ]}
                          >
                            <View style={styles.rowBetween}>
                              <Text
                                style={[
                                  styles.fieldEditLabel,
                                  { color: activeScanStyle.mutedColor },
                                ]}
                              >
                                CLAUSE {idx + 1} HEADING &amp; BODY
                              </Text>
                              {page.clauses.length > 1 && (
                                <TouchableOpacity
                                  onPress={() =>
                                    updatePdfData((pdf) => ({
                                      ...pdf,
                                      pages: pdf.pages.map((p, pIdx) =>
                                        pIdx === pageIdx
                                          ? {
                                              ...p,
                                              clauses: p.clauses.filter(
                                                (_, cIdx) => cIdx !== idx
                                              ),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                >
                                  <Feather
                                    name="trash-2"
                                    size={13}
                                    color="#EF4444"
                                  />
                                </TouchableOpacity>
                              )}
                            </View>
                            <TextInput
                              value={c.heading}
                              onChangeText={(txt) =>
                                updatePdfData((pdf) => ({
                                  ...pdf,
                                  pages: pdf.pages.map((p, pIdx) =>
                                    pIdx === pageIdx
                                      ? {
                                          ...p,
                                          clauses: p.clauses.map((cl, cIdx) =>
                                            cIdx === idx
                                              ? { ...cl, heading: txt }
                                              : cl
                                          ),
                                        }
                                      : p
                                  ),
                                }))
                              }
                              style={[
                                styles.inlineEditInputSm,
                                {
                                  color: activeScanStyle.titleColor,
                                  borderColor: activeScanStyle.paperBorder,
                                  fontWeight: '700',
                                  marginBottom: 6,
                                },
                              ]}
                              placeholder="Clause Heading..."
                            />
                            <TextInput
                              multiline
                              value={c.text}
                              onChangeText={(txt) =>
                                updatePdfData((pdf) => ({
                                  ...pdf,
                                  pages: pdf.pages.map((p, pIdx) =>
                                    pIdx === pageIdx
                                      ? {
                                          ...p,
                                          clauses: p.clauses.map((cl, cIdx) =>
                                            cIdx === idx
                                              ? { ...cl, text: txt }
                                              : cl
                                          ),
                                        }
                                      : p
                                  ),
                                }))
                              }
                              style={[
                                styles.inlineEditMultiline,
                                {
                                  color: activeScanStyle.bodyColor,
                                  borderColor: activeScanStyle.paperBorder,
                                },
                              ]}
                              placeholder="Clause body text..."
                            />
                            <TextInput
                              value={c.highlighted || ''}
                              onChangeText={(txt) =>
                                updatePdfData((pdf) => ({
                                  ...pdf,
                                  pages: pdf.pages.map((p, pIdx) =>
                                    pIdx === pageIdx
                                      ? {
                                          ...p,
                                          clauses: p.clauses.map((cl, cIdx) =>
                                            cIdx === idx
                                              ? {
                                                  ...cl,
                                                  highlighted: txt || undefined,
                                                }
                                              : cl
                                          ),
                                        }
                                      : p
                                  ),
                                }))
                              }
                              style={[
                                styles.inlineEditInputSm,
                                {
                                  color: activeScanStyle.titleColor,
                                  borderColor: activeScanStyle.paperBorder,
                                  backgroundColor: activeScanStyle.highlightBg,
                                  marginTop: 6,
                                },
                              ]}
                              placeholder="Highlighted annotation text (optional)..."
                              placeholderTextColor={activeScanStyle.mutedColor}
                            />
                          </View>
                        ) : (
                          <>
                            {c.heading ? (
                              <Text
                                style={{
                                  color: activeScanStyle.titleColor,
                                  fontSize: Math.round(13.5 * pdfZoom),
                                  fontWeight: '700',
                                }}
                              >
                                {c.heading}
                              </Text>
                            ) : null}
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
                          </>
                        )}
                      </View>
                    ))}

                    {isEditing && (
                      <TouchableOpacity
                        onPress={() =>
                          updatePdfData((pdf) => ({
                            ...pdf,
                            pages: pdf.pages.map((p, pIdx) =>
                              pIdx === pageIdx
                                ? {
                                    ...p,
                                    clauses: [
                                      ...p.clauses,
                                      {
                                        heading: `${p.clauses.length + 1}. New Clause Heading`,
                                        text: 'Enter clause or paragraph text here...',
                                      },
                                    ],
                                  }
                                : p
                            ),
                          }))
                        }
                        style={[
                          styles.addBlockBtn,
                          {
                            borderColor: activeScanStyle.paperBorder,
                            marginTop: 12,
                          },
                        ]}
                      >
                        <Feather
                          name="plus-circle"
                          size={13}
                          color={activeScanStyle.titleColor}
                        />
                        <Text
                          style={[
                            styles.addBlockBtnText,
                            { color: activeScanStyle.titleColor },
                          ]}
                        >
                          Add Paragraph / Clause to Page
                        </Text>
                      </TouchableOpacity>
                    )}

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
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            DIGITALLY SIGNED BY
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
                              fontSize: 12,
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
                              fontSize: 12,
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

                {/* Page Scrubber + Add/Delete Page */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: 12 }}
                  contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                >
                  {file.pdfData.pages.map((p, idx) => {
                    const isCurr = pageIdx === idx;
                    return (
                      <TouchableOpacity
                        key={idx}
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
                        <View style={styles.rowBetween}>
                          <Text
                            style={{
                              color: isCurr ? theme.text : theme.muted,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            Page {idx + 1}
                          </Text>
                          {isEditing && file.pdfData!.pages.length > 1 && (
                            <TouchableOpacity
                              onPress={() => {
                                updatePdfData((pdf) => {
                                  const nextPages = pdf.pages
                                    .filter((_, i) => i !== idx)
                                    .map((pg, i) => ({
                                      ...pg,
                                      pageNumber: i + 1,
                                    }));
                                  return {
                                    ...pdf,
                                    pageCount: nextPages.length,
                                    pages: nextPages,
                                  };
                                });
                                setActivePdfPage(Math.max(0, idx - 1));
                              }}
                            >
                              <Feather name="x" size={12} color="#EF4444" />
                            </TouchableOpacity>
                          )}
                        </View>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: theme.subtext,
                            fontSize: 12.5,
                            marginTop: 2,
                          }}
                        >
                          {p.title || `Page ${p.pageNumber}`}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => {
                      const newIdx = file.pdfData!.pages.length;
                      updatePdfData((pdf) => {
                        const nextPages = [
                          ...pdf.pages,
                          {
                            pageNumber: newIdx + 1,
                            title: `ADDENDUM PAGE ${newIdx + 1}`,
                            clauses: [
                              {
                                heading: `${newIdx + 1}.1 Additional Terms`,
                                text: 'Enter new PDF page content here...',
                              },
                            ],
                          },
                        ];
                        return {
                          ...pdf,
                          pageCount: nextPages.length,
                          pages: nextPages,
                        };
                      });
                      setActivePdfPage(newIdx);
                      setIsEditing(true);
                      onShowToast(`Added Page ${newIdx + 1}`);
                    }}
                    style={[
                      styles.addPageThumbBtn,
                      {
                        borderColor: theme.border,
                        backgroundColor: theme.cardAlt,
                      },
                    ]}
                  >
                    <Feather name="plus" size={14} color={theme.text} />
                    <Text
                      style={[styles.addBlockBtnText, { color: theme.text }]}
                    >
                      New Page
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            );
          })()}
        </View>
      )}

      {/* =====================================================================
          ENGINE 2: MS WORD (.DOCX / .DOC / .RTF) — READER & LIVE EDITOR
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
                onPress={toggleEditMode}
                style={[
                  styles.toolBtnSm,
                  {
                    backgroundColor: isEditing ? theme.accent : theme.cardAlt,
                    borderColor: isEditing ? theme.accent : theme.border,
                  },
                ]}
              >
                <Feather
                  name="edit-2"
                  size={11}
                  color={isEditing ? '#FFFFFF' : theme.text}
                />
                <Text
                  style={[
                    styles.toolBtnSmText,
                    { color: isEditing ? '#FFFFFF' : theme.text },
                  ]}
                >
                  {isEditing ? 'Editing DOCX' : 'Edit DOCX'}
                </Text>
              </TouchableOpacity>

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

          {!isEditing && !wordReflow ? (
            <WordPages doc={file.wordData} fileName={file.name} />
          ) : (
          <View
            style={[
              styles.wordPageSurface,
              {
                backgroundColor: wordReflow ? theme.card : '#FFFFFF',
                borderColor: isEditing
                  ? theme.accent
                  : wordReflow
                  ? theme.border
                  : '#D4D4D8',
                padding: isCompact ? 14 : 20,
              },
            ]}
          >
            <View style={styles.wordHeaderRow}>
              {isEditing ? (
                <TextInput
                  value={file.wordData.confidentiality || 'OPENXML // DOCX'}
                  onChangeText={(txt) =>
                    updateWordData((w) => ({ ...w, confidentiality: txt }))
                  }
                  style={[
                    styles.inlineEditInputSm,
                    {
                      color: '#2563EB',
                      borderColor: 'rgba(37, 99, 235, 0.35)',
                      minWidth: 160,
                    },
                  ]}
                />
              ) : (
                <Text style={styles.wordConfidentialText}>
                  {file.wordData.confidentiality || 'OPENXML // DOCX'}
                </Text>
              )}
              <Text style={styles.wordCountText}>
                {file.wordData.wordCount.toLocaleString()} words •{' '}
                {file.wordData.pageCount}p
              </Text>
            </View>

            {/* Word Document Title & Author */}
            {isEditing ? (
              <View style={{ marginBottom: 14, gap: 6 }}>
                <Text style={[styles.fieldEditLabel, { color: '#71717A' }]}>
                  Title & author
                </Text>
                <TextInput
                  value={file.wordData.title}
                  onChangeText={(txt) =>
                    updateWordData((w) => ({ ...w, title: txt }))
                  }
                  style={[
                    styles.inlineEditInput,
                    {
                      color: wordReflow ? theme.text : '#09090B',
                      borderColor: wordReflow ? theme.border : '#D4D4D8',
                      fontWeight: '700',
                      fontSize: 16,
                    },
                  ]}
                  placeholder="Document Title..."
                />
                <TextInput
                  value={file.wordData.author}
                  onChangeText={(txt) =>
                    updateWordData((w) => ({ ...w, author: txt }))
                  }
                  style={[
                    styles.inlineEditInputSm,
                    {
                      color: wordReflow ? theme.subtext : '#52525B',
                      borderColor: wordReflow ? theme.border : '#D4D4D8',
                    },
                  ]}
                  placeholder="Author / Department..."
                />
              </View>
            ) : (
              <>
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
              </>
            )}

            {/* Word Sections */}
            {file.wordData.sections.map((sec, sIdx) => (
              <View key={sec.id} style={{ marginBottom: 16 }}>
                {isEditing ? (
                  <View
                    style={[
                      styles.editableBlockBox,
                      {
                        borderColor: wordReflow ? theme.border : '#E4E4E7',
                        marginBottom: 8,
                      },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text
                        style={[styles.fieldEditLabel, { color: '#71717A' }]}
                      >
                        Section {sIdx + 1} heading
                      </Text>
                      {file.wordData!.sections.length > 1 && (
                        <TouchableOpacity
                          onPress={() =>
                            updateWordData((w) => ({
                              ...w,
                              sections: w.sections.filter(
                                (_, idx) => idx !== sIdx
                              ),
                            }))
                          }
                        >
                          <Feather name="trash-2" size={13} color="#EF4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                    <TextInput
                      value={sec.heading || ''}
                      onChangeText={(txt) =>
                        updateWordData((w) => ({
                          ...w,
                          sections: w.sections.map((s, idx) =>
                            idx === sIdx ? { ...s, heading: txt } : s
                          ),
                        }))
                      }
                      style={[
                        styles.inlineEditInputSm,
                        {
                          color: wordReflow ? theme.text : '#18181B',
                          borderColor: wordReflow ? theme.border : '#D4D4D8',
                          fontWeight: '700',
                          marginBottom: 8,
                        },
                      ]}
                      placeholder="Section Heading..."
                    />

                    {sec.paragraphs.map((p, pIdx) => (
                      <View key={pIdx} style={{ marginBottom: 8 }}>
                        <View style={styles.rowBetween}>
                          <Text
                            style={[
                              styles.fieldEditLabel,
                              { color: '#71717A' },
                            ]}
                          >
                            PARAGRAPH {pIdx + 1}
                          </Text>
                          {sec.paragraphs.length > 1 && (
                            <TouchableOpacity
                              onPress={() =>
                                updateWordData((w) => ({
                                  ...w,
                                  sections: w.sections.map((s, idx) =>
                                    idx === sIdx
                                      ? {
                                          ...s,
                                          paragraphs: s.paragraphs.filter(
                                            (_, i) => i !== pIdx
                                          ),
                                        }
                                      : s
                                  ),
                                }))
                              }
                            >
                              <Feather name="x" size={13} color="#EF4444" />
                            </TouchableOpacity>
                          )}
                        </View>
                        <TextInput
                          multiline
                          value={p}
                          onChangeText={(txt) =>
                            updateWordData((w) => ({
                              ...w,
                              sections: w.sections.map((s, idx) =>
                                idx === sIdx
                                  ? {
                                      ...s,
                                      paragraphs: s.paragraphs.map(
                                        (para, i) => (i === pIdx ? txt : para)
                                      ),
                                    }
                                  : s
                              ),
                            }))
                          }
                          style={[
                            styles.inlineEditMultiline,
                            {
                              color: wordReflow ? theme.text : '#27272A',
                              borderColor: wordReflow
                                ? theme.border
                                : '#D4D4D8',
                            },
                          ]}
                          placeholder="Paragraph text..."
                        />
                      </View>
                    ))}

                    <TouchableOpacity
                      onPress={() =>
                        updateWordData((w) => ({
                          ...w,
                          sections: w.sections.map((s, idx) =>
                            idx === sIdx
                              ? {
                                  ...s,
                                  paragraphs: [
                                    ...s.paragraphs,
                                    'New paragraph text...',
                                  ],
                                }
                              : s
                          ),
                        }))
                      }
                      style={[
                        styles.addBlockBtn,
                        {
                          borderColor: wordReflow ? theme.border : '#D4D4D8',
                        },
                      ]}
                    >
                      <Feather name="plus" size={12} color="#2563EB" />
                      <Text
                        style={[styles.addBlockBtnText, { color: '#2563EB' }]}
                      >
                        Add Paragraph
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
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
                  </>
                )}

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
                    {isEditing ? (
                      <View style={{ gap: 6 }}>
                        <TextInput
                          value={sec.callout.title}
                          onChangeText={(txt) =>
                            updateWordData((w) => ({
                              ...w,
                              sections: w.sections.map((s, idx) =>
                                idx === sIdx && s.callout
                                  ? {
                                      ...s,
                                      callout: { ...s.callout, title: txt },
                                    }
                                  : s
                              ),
                            }))
                          }
                          style={[
                            styles.inlineEditInputSm,
                            {
                              color: wordReflow ? theme.text : '#09090B',
                              borderColor: wordReflow
                                ? theme.border
                                : '#D4D4D8',
                              fontWeight: '700',
                            },
                          ]}
                        />
                        <TextInput
                          multiline
                          value={sec.callout.body}
                          onChangeText={(txt) =>
                            updateWordData((w) => ({
                              ...w,
                              sections: w.sections.map((s, idx) =>
                                idx === sIdx && s.callout
                                  ? {
                                      ...s,
                                      callout: { ...s.callout, body: txt },
                                    }
                                  : s
                              ),
                            }))
                          }
                          style={[
                            styles.inlineEditMultiline,
                            {
                              color: wordReflow ? theme.subtext : '#3F3F46',
                              borderColor: wordReflow
                                ? theme.border
                                : '#D4D4D8',
                            },
                          ]}
                        />
                      </View>
                    ) : (
                      <>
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
                      </>
                    )}
                  </View>
                )}

                {sec.table && (
                  <View>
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
                          {sec.table.headers.map((h, i) =>
                            isEditing ? (
                              <TextInput
                                key={i}
                                value={h}
                                onChangeText={(txt) =>
                                  updateWordData((w) => ({
                                    ...w,
                                    sections: w.sections.map((s, idx) =>
                                      idx === sIdx && s.table
                                        ? {
                                            ...s,
                                            table: {
                                              ...s.table,
                                              headers: s.table.headers.map(
                                                (hd, hIdx) =>
                                                  hIdx === i ? txt : hd
                                              ),
                                            },
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                style={[
                                  styles.wordTableHeaderCell,
                                  {
                                    color: wordReflow ? theme.text : '#09090B',
                                    borderRightWidth: 1,
                                    borderRightColor: wordReflow
                                      ? theme.border
                                      : '#E4E4E7',
                                  },
                                ]}
                              />
                            ) : (
                              <Text
                                key={i}
                                style={[
                                  styles.wordTableHeaderCell,
                                  {
                                    color: wordReflow ? theme.text : '#09090B',
                                  },
                                ]}
                              >
                                {h}
                              </Text>
                            )
                          )}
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
                            {r.map((cell, cIdx) =>
                              isEditing ? (
                                <TextInput
                                  key={cIdx}
                                  value={cell}
                                  onChangeText={(txt) =>
                                    updateWordData((w) => ({
                                      ...w,
                                      sections: w.sections.map((s, idx) =>
                                        idx === sIdx && s.table
                                          ? {
                                              ...s,
                                              table: {
                                                ...s.table,
                                                rows: s.table.rows.map(
                                                  (row, rrIdx) =>
                                                    rrIdx === rIdx
                                                      ? row.map((cl, ccIdx) =>
                                                          ccIdx === cIdx
                                                            ? txt
                                                            : cl
                                                        )
                                                      : row
                                                ),
                                              },
                                            }
                                          : s
                                      ),
                                    }))
                                  }
                                  style={[
                                    styles.wordTableCell,
                                    {
                                      color: wordReflow
                                        ? theme.text
                                        : '#27272A',
                                      borderRightWidth: 1,
                                      borderRightColor: wordReflow
                                        ? theme.border
                                        : '#E4E4E7',
                                    },
                                  ]}
                                />
                              ) : (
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
                              )
                            )}
                          </View>
                        ))}
                      </View>
                    </ScrollView>

                    {isEditing && (
                      <TouchableOpacity
                        onPress={() =>
                          updateWordData((w) => ({
                            ...w,
                            sections: w.sections.map((s, idx) =>
                              idx === sIdx && s.table
                                ? {
                                    ...s,
                                    table: {
                                      ...s.table,
                                      rows: [
                                        ...s.table.rows,
                                        s.table.headers.map(() => 'New cell'),
                                      ],
                                    },
                                  }
                                : s
                            ),
                          }))
                        }
                        style={[
                          styles.addBlockBtn,
                          {
                            borderColor: wordReflow ? theme.border : '#D4D4D8',
                            marginTop: 6,
                          },
                        ]}
                      >
                        <Feather name="plus" size={12} color="#2563EB" />
                        <Text
                          style={[styles.addBlockBtnText, { color: '#2563EB' }]}
                        >
                          Add Table Row
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            ))}

            {isEditing && (
              <TouchableOpacity
                onPress={() =>
                  updateWordData((w) => ({
                    ...w,
                    sections: [
                      ...w.sections,
                      {
                        id: `sec-${Date.now()}`,
                        heading: `${w.sections.length + 1}. New Document Section`,
                        level: 2,
                        paragraphs: ['Enter new section content here...'],
                      },
                    ],
                  }))
                }
                style={[
                  styles.addBlockBtn,
                  {
                    borderColor: '#2563EB',
                    backgroundColor: 'rgba(37, 99, 235, 0.08)',
                    marginTop: 4,
                  },
                ]}
              >
                <Feather name="plus-circle" size={13} color="#2563EB" />
                <Text style={[styles.addBlockBtnText, { color: '#2563EB' }]}>
                  Add New Document Section
                </Text>
              </TouchableOpacity>
            )}
          </View>
          )}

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
                        color: theme.muted,
                        fontSize: 12,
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
          ENGINE 3: MS EXCEL (.XLSX / .XLS / .CSV) — LIVE GRID & FORMULA EDITOR
      ===================================================================== */}
      {file.category === 'excel' && file.excelData && (
        <View style={styles.engineStack}>
          {(() => {
            const sheetIdx = Math.min(
              activeSheetIdx,
              file.excelData.length - 1
            );
            const sheet = file.excelData[sheetIdx] || file.excelData[0];
            const [rIdxStr, cIdxStr] = selectedCellCoord.split('-');
            const rIdx = parseInt(rIdxStr, 10) || 0;
            const cIdx = parseInt(cIdxStr, 10) || 0;
            const cellAddr = `${String.fromCharCode(65 + cIdx)}${rIdx + 2}`;
            const currentCellVal = String(sheet.rows?.[rIdx]?.[cIdx] ?? '');
            const currentFormulaOrVal =
              sheet.formulas?.[selectedCellCoord] || currentCellVal;

            const handleCellChange = (
              targetRow: number,
              targetCol: number,
              newVal: string
            ) => {
              const coordKey = `${targetRow}-${targetCol}`;
              updateExcelData((sheets) =>
                sheets.map((s, sIdx) => {
                  if (sIdx !== sheetIdx) return s;
                  const nextRows = s.rows.map((r, rr) =>
                    rr === targetRow
                      ? r.map((c, cc) => (cc === targetCol ? newVal : c))
                      : r
                  );
                  const nextFormulas = { ...(s.formulas || {}) };
                  if (newVal.trim().startsWith('=')) {
                    nextFormulas[coordKey] = newVal.trim();
                  } else {
                    delete nextFormulas[coordKey];
                  }
                  return recalculateSheetFormulas({
                    ...s,
                    rows: nextRows,
                    formulas: nextFormulas,
                  });
                })
              );
            };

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
                            flexGrow: 1,
                            flexBasis: isMobile ? '40%' : '20%',
                            minWidth: isCompact ? 130 : 150,
                            backgroundColor: theme.card,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        {isEditing ? (
                          <View style={{ gap: 4 }}>
                            <TextInput
                              value={m.label}
                              onChangeText={(txt) =>
                                updateExcelData((sheets) =>
                                  sheets.map((s, sIdx) =>
                                    sIdx === sheetIdx && s.summaryMetrics
                                      ? {
                                          ...s,
                                          summaryMetrics: s.summaryMetrics.map(
                                            (sm, mIdx) =>
                                              mIdx === i
                                                ? { ...sm, label: txt }
                                                : sm
                                          ),
                                        }
                                      : s
                                  )
                                )
                              }
                              style={[
                                styles.inlineEditInputSm,
                                {
                                  color: theme.muted,
                                  borderColor: theme.border,
                                },
                              ]}
                            />
                            <TextInput
                              value={m.value}
                              onChangeText={(txt) =>
                                updateExcelData((sheets) =>
                                  sheets.map((s, sIdx) =>
                                    sIdx === sheetIdx && s.summaryMetrics
                                      ? {
                                          ...s,
                                          summaryMetrics: s.summaryMetrics.map(
                                            (sm, mIdx) =>
                                              mIdx === i
                                                ? { ...sm, value: txt }
                                                : sm
                                          ),
                                        }
                                      : s
                                  )
                                )
                              }
                              style={[
                                styles.inlineEditInputSm,
                                {
                                  color: theme.text,
                                  borderColor: theme.border,
                                  fontWeight: '700',
                                },
                              ]}
                            />
                          </View>
                        ) : (
                          <>
                            <Text
                              numberOfLines={1}
                              style={[styles.kpiLabel, { color: theme.muted }]}
                            >
                              {m.label}
                            </Text>
                            <Text
                              style={[styles.kpiValue, { color: theme.text }]}
                            >
                              {m.value}
                            </Text>
                            <Text
                              style={[
                                styles.kpiDelta,
                                { color: theme.success },
                              ]}
                            >
                              {m.delta}
                            </Text>
                          </>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {/* Always-Live Editable Formula & Cell Bar + Grid Structure Actions */}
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
                    <TextInput
                      value={currentFormulaOrVal}
                      onChangeText={(txt) => handleCellChange(rIdx, cIdx, txt)}
                      placeholder="Edit selected cell value or =SUM(B2:B5)..."
                      placeholderTextColor={theme.muted}
                      style={[
                        styles.liveFormulaInput,
                        {
                          color: theme.text,
                          backgroundColor: theme.bg,
                          borderColor: theme.border,
                        },
                      ]}
                    />
                  </View>

                  {/* Quick Formula Insertion Chips */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, alignItems: 'center' }}
                  >
                    <Text
                      style={[styles.monoSectionLabel, { color: theme.muted }]}
                    >
                      Insert:
                    </Text>
                    {[
                      {
                        label: '=SUM',
                        expr: `=SUM(${String.fromCharCode(65 + Math.max(1, cIdx))}2:${String.fromCharCode(65 + Math.max(1, cIdx))}${Math.max(2, rIdx + 1)})`,
                      },
                      {
                        label: '=AVERAGE',
                        expr: `=AVERAGE(${String.fromCharCode(65 + Math.max(1, cIdx))}2:${String.fromCharCode(65 + Math.max(1, cIdx))}${Math.max(2, rIdx + 1)})`,
                      },
                      {
                        label: '=MAX',
                        expr: `=MAX(${String.fromCharCode(65 + Math.max(1, cIdx))}2:${String.fromCharCode(65 + Math.max(1, cIdx))}${Math.max(2, rIdx + 1)})`,
                      },
                      {
                        label: '=MIN',
                        expr: `=MIN(${String.fromCharCode(65 + Math.max(1, cIdx))}2:${String.fromCharCode(65 + Math.max(1, cIdx))}${Math.max(2, rIdx + 1)})`,
                      },
                    ].map((fxItem) => (
                      <TouchableOpacity
                        key={fxItem.label}
                        activeOpacity={0.75}
                        onPress={() => {
                          handleCellChange(rIdx, cIdx, fxItem.expr);
                          onShowToast(`Evaluated ${fxItem.expr} in ${cellAddr}`);
                        }}
                        style={[
                          styles.convertChip,
                          {
                            backgroundColor: theme.cardAlt,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.convertChipText,
                            { color: theme.text },
                          ]}
                        >
                          {fxItem.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <View style={styles.toolbarWrapRow}>
                    <View
                      style={[
                        styles.sheetSearchBox,
                        {
                          flex: 1,
                          minWidth: 160,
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

                    <View style={styles.rowCenterGap}>
                      <TouchableOpacity
                        activeOpacity={0.78}
                        onPress={() => {
                          updateExcelData((sheets) =>
                            sheets.map((s, sIdx) =>
                              sIdx === sheetIdx
                                ? {
                                    ...s,
                                    rows: [
                                      ...s.rows,
                                      s.columns.map((_, colI) =>
                                        colI === 0
                                          ? `Item ${s.rows.length + 1}`
                                          : '0'
                                      ),
                                    ],
                                  }
                                : s
                            )
                          );
                          setSelectedCellCoord(`${sheet.rows.length}-0`);
                          onShowToast('Added new row to sheet');
                        }}
                        style={[
                          styles.toolBtnSm,
                          {
                            backgroundColor: theme.cardAlt,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <Feather name="plus" size={12} color={theme.text} />
                        <Text
                          style={[styles.toolBtnSmText, { color: theme.text }]}
                        >
                          Row
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.78}
                        onPress={() => {
                          updateExcelData((sheets) =>
                            sheets.map((s, sIdx) =>
                              sIdx === sheetIdx
                                ? {
                                    ...s,
                                    columns: [
                                      ...s.columns,
                                      `Col ${s.columns.length + 1}`,
                                    ],
                                    rows: s.rows.map((r) => [...r, '-']),
                                  }
                                : s
                            )
                          );
                          onShowToast('Added new column to sheet');
                        }}
                        style={[
                          styles.toolBtnSm,
                          {
                            backgroundColor: theme.cardAlt,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <Feather name="plus" size={12} color={theme.text} />
                        <Text
                          style={[styles.toolBtnSmText, { color: theme.text }]}
                        >
                          Column
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* 2D Data Grid */}
                <View
                  style={[
                    styles.sheetTableOuter,
                    {
                      backgroundColor: theme.card,
                      borderColor: isEditing ? theme.accent : theme.border,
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
                            {isEditing ? (
                              <TextInput
                                value={col}
                                onChangeText={(txt) =>
                                  updateExcelData((sheets) =>
                                    sheets.map((s, sIdx) =>
                                      sIdx === sheetIdx
                                        ? {
                                            ...s,
                                            columns: s.columns.map((c, cI) =>
                                              cI === colIndex ? txt : c
                                            ),
                                          }
                                        : s
                                    )
                                  )
                                }
                                style={[
                                  styles.excelHeaderCellText,
                                  { color: theme.text, padding: 0 },
                                ]}
                              />
                            ) : (
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.excelHeaderCellText,
                                  { color: theme.text },
                                ]}
                              >
                                {String.fromCharCode(65 + colIndex)} • {col}
                              </Text>
                            )}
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
                                  fontSize: 12,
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
                                  {isEditing || isSelected ? (
                                    <TextInput
                                      value={String(row[colIndex] ?? '')}
                                      onFocus={() =>
                                        setSelectedCellCoord(coord)
                                      }
                                      onChangeText={(txt) =>
                                        handleCellChange(
                                          rowIndex,
                                          colIndex,
                                          txt
                                        )
                                      }
                                      style={{
                                        color: theme.text,
                                        fontWeight:
                                          isTotal || colIndex === 0
                                            ? '600'
                                            : '400',
                                        fontSize: 13,
                                        padding: 0,
                                      }}
                                    />
                                  ) : (
                                    <Text
                                      numberOfLines={1}
                                      style={{
                                        color: theme.text,
                                        fontWeight:
                                          isTotal || colIndex === 0
                                            ? '600'
                                            : '400',
                                        fontSize: 13,
                                      }}
                                    >
                                      {String(row[colIndex] ?? '')}
                                      {hasFormula ? ' ƒ' : ''}
                                    </Text>
                                  )}
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>

                {/* Sheet Tabs + Add Sheet */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {file.excelData.map((s, idx) => {
                    const active = sheetIdx === idx;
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

                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => {
                      const nextIdx = file.excelData!.length;
                      updateExcelData((sheets) => [
                        ...sheets,
                        {
                          name: `Sheet ${nextIdx + 1}`,
                          columns: ['Metric', 'Q1', 'Q2', 'Status'],
                          rows: [
                            ['Revenue', '$120K', '$145K', 'Active'],
                            ['Operating Margin', '28%', '32%', 'Verified'],
                          ],
                        },
                      ]);
                      setActiveSheetIdx(nextIdx);
                      setSelectedCellCoord('0-0');
                      onShowToast(`Created Sheet ${nextIdx + 1}`);
                    }}
                    style={[
                      styles.filterModeBtn,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        flexDirection: 'row',
                        gap: 4,
                      },
                    ]}
                  >
                    <Feather name="plus" size={12} color={theme.text} />
                    <Text
                      style={[styles.filterModeBtnText, { color: theme.text }]}
                    >
                      New Sheet
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </>
            );
          })()}
        </View>
      )}

      {/* =====================================================================
          ENGINE 4: MS POWERPOINT (.PPTX / .PPT / .KEY) — LIVE SLIDE EDITOR
      ===================================================================== */}
      {file.category === 'pptx' && file.pptxData && (
        <View style={styles.engineStack}>
          {(() => {
            const slideIdx = Math.min(
              activeSlideIdx,
              file.pptxData.length - 1
            );
            const slide = file.pptxData[slideIdx] || file.pptxData[0];

            const updateCurrentSlide = (
              patch: Partial<typeof slide>
            ) => {
              updatePptxData((slides) =>
                slides.map((s, i) => (i === slideIdx ? { ...s, ...patch } : s))
              );
            };

            if (!isEditing) {
              return (
                <SlideDeck
                  slides={file.pptxData!}
                  showNotes={showSpeakerNotes}
                  onActiveChange={setActiveSlideIdx}
                  tools={
                    <StageToggle
                      icon="message-square"
                      label="Notes"
                      active={showSpeakerNotes}
                      onPress={() => setShowSpeakerNotes((v) => !v)}
                    />
                  }
                />
              );
            }

            return (
              <>
                <View
                  style={[
                    styles.pptStage,
                    {
                      backgroundColor: theme.card,
                      borderColor: isEditing ? theme.accent : theme.border,
                      padding: isCompact ? 14 : 20,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    {isEditing ? (
                      <TextInput
                        value={slide.kicker}
                        onChangeText={(txt) =>
                          updateCurrentSlide({ kicker: txt })
                        }
                        style={[
                          styles.inlineEditInputSm,
                          {
                            color: theme.muted,
                            borderColor: theme.border,
                            minWidth: 160,
                          },
                        ]}
                        placeholder="Slide Kicker..."
                      />
                    ) : (
                      <Text style={[styles.pptKicker, { color: theme.muted }]}>
                        {slide.kicker}
                      </Text>
                    )}

                    <View style={styles.rowCenterGap}>
                      <TouchableOpacity
                        onPress={toggleEditMode}
                        style={[
                          styles.toolBtnSm,
                          {
                            backgroundColor: isEditing
                              ? theme.accent
                              : theme.cardAlt,
                            borderColor: isEditing
                              ? theme.accent
                              : theme.border,
                          },
                        ]}
                      >
                        <Feather
                          name="edit-2"
                          size={11}
                          color={isEditing ? '#FFFFFF' : theme.text}
                        />
                        <Text
                          style={[
                            styles.toolBtnSmText,
                            { color: isEditing ? '#FFFFFF' : theme.text },
                          ]}
                        >
                          {isEditing ? 'Editing Slide' : 'Edit Slide'}
                        </Text>
                      </TouchableOpacity>
                      <Text style={[styles.pptKicker, { color: theme.muted }]}>
                        {slide.slideNumber} / {file.pptxData.length}
                      </Text>
                    </View>
                  </View>

                  <View style={{ marginVertical: 16 }}>
                    {isEditing ? (
                      <View style={{ gap: 8 }}>
                        <Text
                          style={[
                            styles.fieldEditLabel,
                            { color: theme.muted },
                          ]}
                        >
                          SLIDE TITLE &amp; SUBTITLE
                        </Text>
                        <TextInput
                          value={slide.title}
                          onChangeText={(txt) =>
                            updateCurrentSlide({ title: txt })
                          }
                          style={[
                            styles.inlineEditInput,
                            {
                              color: theme.text,
                              borderColor: theme.border,
                              fontWeight: '700',
                              fontSize: 16,
                            },
                          ]}
                          placeholder="Slide Headline..."
                        />
                        <TextInput
                          value={slide.subtitle}
                          onChangeText={(txt) =>
                            updateCurrentSlide({ subtitle: txt })
                          }
                          style={[
                            styles.inlineEditInputSm,
                            {
                              color: theme.subtext,
                              borderColor: theme.border,
                            },
                          ]}
                          placeholder="Slide Subtitle..."
                        />

                        <Text
                          style={[
                            styles.fieldEditLabel,
                            { color: theme.muted, marginTop: 6 },
                          ]}
                        >
                          SLIDE BULLET POINTS
                        </Text>
                        {slide.bullets.map((b, bIdx) => (
                          <View key={bIdx} style={styles.editKeyTermRow}>
                            <TextInput
                              value={b}
                              onChangeText={(txt) =>
                                updateCurrentSlide({
                                  bullets: slide.bullets.map((item, i) =>
                                    i === bIdx ? txt : item
                                  ),
                                })
                              }
                              style={[
                                styles.inlineEditInputSm,
                                {
                                  flex: 1,
                                  color: theme.text,
                                  borderColor: theme.border,
                                },
                              ]}
                            />
                            {slide.bullets.length > 1 && (
                              <TouchableOpacity
                                onPress={() =>
                                  updateCurrentSlide({
                                    bullets: slide.bullets.filter(
                                      (_, i) => i !== bIdx
                                    ),
                                  })
                                }
                                style={styles.deleteIconBtn}
                              >
                                <Feather
                                  name="trash-2"
                                  size={13}
                                  color="#EF4444"
                                />
                              </TouchableOpacity>
                            )}
                          </View>
                        ))}

                        <TouchableOpacity
                          onPress={() =>
                            updateCurrentSlide({
                              bullets: [
                                ...slide.bullets,
                                'New key presentation takeaway...',
                              ],
                            })
                          }
                          style={[
                            styles.addBlockBtn,
                            { borderColor: theme.border },
                          ]}
                        >
                          <Feather name="plus" size={12} color={theme.text} />
                          <Text
                            style={[
                              styles.addBlockBtnText,
                              { color: theme.text },
                            ]}
                          >
                            Add Bullet Point
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <>
                        <Text style={[styles.pptTitle, { color: theme.text }]}>
                          {slide.title}
                        </Text>
                        <Text
                          style={[
                            styles.pptSubtitle,
                            { color: theme.subtext },
                          ]}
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
                      </>
                    )}
                  </View>

                  <View
                    style={[
                      styles.rowBetween,
                      styles.pptFooterRow,
                      { borderTopColor: theme.border },
                    ]}
                  >
                    {isEditing ? (
                      <TextInput
                        value={slide.metricBadge}
                        onChangeText={(txt) =>
                          updateCurrentSlide({ metricBadge: txt })
                        }
                        style={[
                          styles.inlineEditInputSm,
                          {
                            color: theme.text,
                            borderColor: theme.border,
                            minWidth: 140,
                          },
                        ]}
                        placeholder="Metric Badge..."
                      />
                    ) : (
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
                            color: theme.text,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {slide.metricBadge}
                        </Text>
                      </View>
                    )}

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

                {/* Slide Filmstrip + Add/Delete Slide */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                >
                  {file.pptxData.map((s, idx) => {
                    const active = slideIdx === idx;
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
                        <View style={styles.rowBetween}>
                          <Text
                            style={{
                              color: active ? theme.text : theme.muted,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            Slide {idx + 1}
                          </Text>
                          {isEditing && file.pptxData!.length > 1 && (
                            <TouchableOpacity
                              onPress={() => {
                                updatePptxData((slides) =>
                                  slides
                                    .filter((_, i) => i !== idx)
                                    .map((sl, i) => ({
                                      ...sl,
                                      slideNumber: i + 1,
                                    }))
                                );
                                setActiveSlideIdx(Math.max(0, idx - 1));
                              }}
                            >
                              <Feather name="x" size={12} color="#EF4444" />
                            </TouchableOpacity>
                          )}
                        </View>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: theme.subtext,
                            fontSize: 13,
                            fontWeight: '500',
                            marginTop: 2,
                          }}
                        >
                          {s.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => {
                      const nextNum = file.pptxData!.length + 1;
                      updatePptxData((slides) => [
                        ...slides,
                        {
                          slideNumber: nextNum,
                          layout: 'metrics',
                          kicker: `SLIDE 0${nextNum} // EXECUTIVE DECK`,
                          title: `New Slide ${nextNum} Headline`,
                          subtitle: 'Key strategic summary and milestone metrics',
                          bullets: [
                            'Primary initiative milestone completed ahead of schedule',
                            'Updated target metrics verified across all regions',
                          ],
                          metricBadge: 'NEW SLIDE',
                          speakerNotes:
                            'Enter presenter teleprompter notes for this slide...',
                          accentGradient: '',
                        },
                      ]);
                      setActiveSlideIdx(nextNum - 1);
                      setIsEditing(true);
                      onShowToast(`Added Slide ${nextNum}`);
                    }}
                    style={[
                      styles.addPageThumbBtn,
                      {
                        borderColor: theme.border,
                        backgroundColor: theme.cardAlt,
                      },
                    ]}
                  >
                    <Feather name="plus" size={14} color={theme.text} />
                    <Text
                      style={[styles.addBlockBtnText, { color: theme.text }]}
                    >
                      New Slide
                    </Text>
                  </TouchableOpacity>
                </ScrollView>

                {(showSpeakerNotes || isEditing) && (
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
                      {!isEditing && (
                        <TouchableOpacity
                          onPress={() => setShowSpeakerNotes(false)}
                        >
                          <Text style={{ color: theme.subtext, fontSize: 12.5 }}>
                            Hide
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    {isEditing ? (
                      <TextInput
                        multiline
                        value={slide.speakerNotes}
                        onChangeText={(txt) =>
                          updateCurrentSlide({ speakerNotes: txt })
                        }
                        style={[
                          styles.inlineEditMultiline,
                          {
                            color: theme.text,
                            borderColor: theme.border,
                            marginTop: 8,
                          },
                        ]}
                        placeholder="Speaker notes..."
                      />
                    ) : (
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
                    )}
                  </View>
                )}
              </>
            );
          })()}
        </View>
      )}

      {/* =====================================================================
          ENGINE 5: VECTOR ARTBOARD (.CANVA / .SVG / .FIG) — LIVE VECTOR EDITOR
      ===================================================================== */}
      {file.category === 'canva' && file.canvaData && (
        <View style={styles.engineStack}>
          {!isEditing ? (
            <ArtboardView
              design={file.canvaData}
              hiddenLayers={hiddenLayers}
            />
          ) : (
          <View
            style={[
              styles.canvaStage,
              {
                backgroundColor: theme.card,
                borderColor: isEditing ? theme.accent : theme.border,
              },
            ]}
          >
            <View style={styles.rowBetween}>
              {isEditing ? (
                <TextInput
                  value={file.canvaData.dimensions}
                  onChangeText={(txt) =>
                    updateCanvaData((c) => ({ ...c, dimensions: txt }))
                  }
                  style={[
                    styles.inlineEditInputSm,
                    {
                      color: theme.muted,
                      borderColor: theme.border,
                      minWidth: 160,
                    },
                  ]}
                />
              ) : (
                <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                  {file.canvaData.dimensions}
                </Text>
              )}
              <TouchableOpacity
                onPress={toggleEditMode}
                style={[
                  styles.toolBtnSm,
                  {
                    backgroundColor: isEditing ? theme.accent : theme.cardAlt,
                    borderColor: isEditing ? theme.accent : theme.border,
                  },
                ]}
              >
                <Feather
                  name="edit-2"
                  size={11}
                  color={isEditing ? '#FFFFFF' : theme.text}
                />
                <Text
                  style={[
                    styles.toolBtnSmText,
                    { color: isEditing ? '#FFFFFF' : theme.text },
                  ]}
                >
                  {isEditing ? 'Editing Canvas' : 'Edit Canvas'}
                </Text>
              </TouchableOpacity>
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
              {isEditing ? (
                <View style={{ gap: 8 }}>
                  <Text
                    style={[styles.fieldEditLabel, { color: theme.muted }]}
                  >
                    Headline, subheadline & button
                  </Text>
                  <TextInput
                    value={file.canvaData.headline}
                    onChangeText={(txt) =>
                      updateCanvaData((c) => ({ ...c, headline: txt }))
                    }
                    style={[
                      styles.inlineEditInput,
                      {
                        color: theme.text,
                        borderColor: theme.border,
                        fontWeight: '700',
                      },
                    ]}
                    placeholder="Artboard Headline..."
                  />
                  <TextInput
                    multiline
                    value={file.canvaData.subheadline}
                    onChangeText={(txt) =>
                      updateCanvaData((c) => ({ ...c, subheadline: txt }))
                    }
                    style={[
                      styles.inlineEditMultiline,
                      {
                        color: theme.subtext,
                        borderColor: theme.border,
                      },
                    ]}
                    placeholder="Artboard Subheadline..."
                  />
                  <TextInput
                    value={file.canvaData.ctaText}
                    onChangeText={(txt) =>
                      updateCanvaData((c) => ({ ...c, ctaText: txt }))
                    }
                    style={[
                      styles.inlineEditInputSm,
                      {
                        color: theme.text,
                        borderColor: theme.border,
                      },
                    ]}
                    placeholder="CTA Button Label..."
                  />
                </View>
              ) : (
                <>
                  {!hiddenLayers['layer-1'] && (
                    <Text style={[styles.canvaHeadline, { color: theme.text }]}>
                      {file.canvaData.headline}
                    </Text>
                  )}
                  {!hiddenLayers['layer-2'] && (
                    <Text
                      style={[
                        styles.canvaSubheadline,
                        { color: theme.subtext },
                      ]}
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
                </>
              )}
            </View>
          </View>
          )}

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
              {file.canvaData.brandColors.map((hex, idx) => (
                <TouchableOpacity
                  key={`${hex}-${idx}`}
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
                      fontSize: 12,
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
                Layers ({file.canvaData.layers.length})
              </Text>
              <Text style={{ color: theme.subtext, fontSize: 12.5 }}>
                {isEditing ? 'Edit layer names & specs' : 'Tap to toggle visibility'}
              </Text>
            </View>

            {file.canvaData.layers.map((layer, lIdx) => {
              const isHidden = Boolean(hiddenLayers[layer.id]);
              return (
                <View
                  key={layer.id}
                  style={[
                    styles.layerItem,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                      opacity: isHidden ? 0.45 : 1,
                    },
                  ]}
                >
                  {isEditing ? (
                    <View style={styles.editKeyTermRow}>
                      <View
                        style={[
                          styles.colorDot,
                          { backgroundColor: layer.colorHex },
                        ]}
                      />
                      <TextInput
                        value={layer.name}
                        onChangeText={(txt) =>
                          updateCanvaData((c) => ({
                            ...c,
                            layers: c.layers.map((l, i) =>
                              i === lIdx ? { ...l, name: txt } : l
                            ),
                          }))
                        }
                        style={[
                          styles.inlineEditInputSm,
                          {
                            flex: 1,
                            color: theme.text,
                            borderColor: theme.border,
                          },
                        ]}
                      />
                      <TextInput
                        value={layer.detail}
                        onChangeText={(txt) =>
                          updateCanvaData((c) => ({
                            ...c,
                            layers: c.layers.map((l, i) =>
                              i === lIdx ? { ...l, detail: txt } : l
                            ),
                          }))
                        }
                        style={[
                          styles.inlineEditInputSm,
                          {
                            flex: 1,
                            color: theme.subtext,
                            borderColor: theme.border,
                          },
                        ]}
                      />
                      {file.canvaData!.layers.length > 1 && (
                        <TouchableOpacity
                          onPress={() =>
                            updateCanvaData((c) => ({
                              ...c,
                              layers: c.layers.filter((_, i) => i !== lIdx),
                            }))
                          }
                          style={styles.deleteIconBtn}
                        >
                          <Feather name="trash-2" size={13} color="#EF4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    <TouchableOpacity
                      activeOpacity={0.78}
                      onPress={() =>
                        setHiddenLayers((prev) => ({
                          ...prev,
                          [layer.id]: !prev[layer.id],
                        }))
                      }
                      style={styles.rowBetweenFlex}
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
                              color: theme.muted,
                              fontSize: 12,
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
                  )}
                </View>
              );
            })}

            {isEditing && (
              <TouchableOpacity
                onPress={() =>
                  updateCanvaData((c) => ({
                    ...c,
                    layers: [
                      ...c.layers,
                      {
                        id: `layer-${Date.now()}`,
                        name: `Vector Node ${c.layers.length + 1}`,
                        type: 'vector',
                        detail: 'Custom SVG Path • 100% Opacity',
                        colorHex: '#3B82F6',
                        visible: true,
                      },
                    ],
                  }))
                }
                style={[styles.addBlockBtn, { borderColor: theme.border }]}
              >
                <Feather name="plus" size={12} color={theme.text} />
                <Text style={[styles.addBlockBtnText, { color: theme.text }]}>
                  Add Vector Layer
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* =====================================================================
          ENGINE 6: ZIP ARCHIVES, CODE & BINARY STREAM — LIVE CODE EDITOR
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
                      Archive contents (
                      {file.codeData.archiveEntries.length})
                    </Text>
                    <Text
                      style={[styles.monoSectionLabel, { color: theme.muted }]}
                    >
                      Tap a file to view or edit
                    </Text>
                  </View>

                  {file.codeData.archiveEntries.map((entry) => {
                    const isSelected = selectedArchivePath === entry.path;
                    return (
                      <TouchableOpacity
                        key={entry.path}
                        activeOpacity={0.78}
                        onPress={() =>
                          setSelectedArchivePath(
                            isSelected ? null : entry.path
                          )
                        }
                        style={[
                          styles.layerItem,
                          {
                            backgroundColor: isSelected
                              ? theme.bg
                              : theme.cardAlt,
                            borderColor: isSelected
                              ? theme.accent
                              : theme.border,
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
                              fontSize: 13,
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
                            fontSize: 12,
                          }}
                        >
                          {entry.sizeBytes} B
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

            <View
              style={[
                styles.codeBlockSurface,
                {
                  backgroundColor: theme.card,
                  borderColor: isEditing ? theme.accent : theme.border,
                },
              ]}
            >
              <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                  {selectedArchivePath
                    ? selectedArchivePath
                    : `${file.extension} source`}
                </Text>
                <View style={styles.rowCenterGap}>
                  <TouchableOpacity
                    onPress={toggleEditMode}
                    style={[
                      styles.toolBtnSm,
                      {
                        backgroundColor: isEditing
                          ? theme.accent
                          : theme.cardAlt,
                        borderColor: isEditing ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <Feather
                      name="edit-2"
                      size={11}
                      color={isEditing ? '#FFFFFF' : theme.text}
                    />
                    <Text
                      style={[
                        styles.toolBtnSmText,
                        { color: isEditing ? '#FFFFFF' : theme.text },
                      ]}
                    >
                      {isEditing ? 'Editing Code' : 'Edit Source'}
                    </Text>
                  </TouchableOpacity>
                  <Text
                    style={[styles.monoSectionLabel, { color: theme.muted }]}
                  >
                    {file.codeData.lineCount} lines
                  </Text>
                </View>
              </View>

              {(() => {
                const activeEntry = file.codeData.archiveEntries?.find(
                  (e) => e.path === selectedArchivePath
                );
                const bufferText = activeEntry
                  ? activeEntry.previewText || ''
                  : file.codeData.content;

                return isEditing ? (
                  <TextInput
                    multiline
                    value={bufferText}
                    onChangeText={updateCodeContent}
                    style={[
                      styles.codeEditorInput,
                      {
                        color: theme.text,
                        backgroundColor: theme.bg,
                        borderColor: theme.border,
                      },
                    ]}
                    placeholder="Enter source code or text content..."
                    placeholderTextColor={theme.muted}
                  />
                ) : (
                  <Text
                    selectable
                    style={[styles.codeBlockText, { color: theme.text }]}
                  >
                    {bufferText}
                  </Text>
                );
              })()}
            </View>
          </View>
        )}

      {(file.category === 'binary' || file.category === 'media') &&
        file.mediaBinaryData && (
          <View
            style={[
              styles.codeBlockSurface,
              {
                backgroundColor: theme.card,
                borderColor: isEditing ? theme.accent : theme.border,
              },
            ]}
          >
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={[styles.monoSectionLabel, { color: theme.muted }]}>
                Binary inspector
              </Text>
              <Text style={[styles.monoSectionLabel, { color: theme.subtext }]}>
                MAGIC: {file.mediaBinaryData.magicBytesHex}
              </Text>
            </View>
            {file.mediaBinaryData.hexRows.map((r, rIdx) =>
              isEditing ? (
                <View
                  key={r.offset}
                  style={[styles.editKeyTermRow, { marginBottom: 4 }]}
                >
                  <Text
                    style={[
                      styles.codeBlockText,
                      { color: theme.muted, width: 70 },
                    ]}
                  >
                    {r.offset}
                  </Text>
                  <TextInput
                    value={r.hex}
                    onChangeText={(txt) => {
                      const nextRows = file.mediaBinaryData!.hexRows.map(
                        (row, i) => (i === rIdx ? { ...row, hex: txt } : row)
                      );
                      onUpdateFile({
                        ...file,
                        mediaBinaryData: {
                          ...file.mediaBinaryData!,
                          hexRows: nextRows,
                        },
                        updatedAt: 'Edited just now',
                      });
                    }}
                    style={[
                      styles.inlineEditInputSm,
                      {
                        flex: 1,
                        fontFamily: MONO_FONT,
                        color: theme.text,
                        borderColor: theme.border,
                      },
                    ]}
                  />
                  <TextInput
                    value={r.ascii}
                    onChangeText={(txt) => {
                      const nextRows = file.mediaBinaryData!.hexRows.map(
                        (row, i) => (i === rIdx ? { ...row, ascii: txt } : row)
                      );
                      onUpdateFile({
                        ...file,
                        mediaBinaryData: {
                          ...file.mediaBinaryData!,
                          hexRows: nextRows,
                        },
                        updatedAt: 'Edited just now',
                      });
                    }}
                    style={[
                      styles.inlineEditInputSm,
                      {
                        width: 110,
                        fontFamily: MONO_FONT,
                        color: theme.subtext,
                        borderColor: theme.border,
                      },
                    ]}
                  />
                </View>
              ) : (
                <Text
                  key={r.offset}
                  style={[styles.codeBlockText, { color: theme.text }]}
                >
                  {r.offset}  {r.hex}  {r.ascii}
                </Text>
              )
            )}
          </View>
        )}
      </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: SPACE.lg,
  },
  engineStack: {
    gap: SPACE.lg,
  },
  headerCard: {
    borderWidth: 1,
    borderRadius: RADIUS.xl,
    padding: SPACE.lg,
  },
  controlBarCard: {
    borderWidth: 1,
    borderRadius: RADIUS.xl,
    padding: SPACE.lg,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowBetweenFlex: {
    flex: 1,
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
    gap: SPACE.sm,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    flexShrink: 0,
  },
  headerActionsPhoneRow: {
    flexDirection: 'row',
    marginTop: SPACE.md,
  },
  docMeta: {
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 2,
  },
  drawerTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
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
    gap: SPACE.md,
  },
  toolbarTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginLeft: SPACE.sm,
  },
  monoSectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    flexShrink: 0,
  },
  docTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  docTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  docTitleInput: {
    fontSize: 15,
    fontWeight: '600',
    borderWidth: 1.5,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  docMetaMono: {
    fontSize: 12,
    marginTop: 2,
  },
  editToggleBtn: {
    height: 40,
    paddingHorizontal: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    flexShrink: 0,
  },
  editToggleBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  exportBtn: {
    height: 40,
    paddingHorizontal: 11,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    flexShrink: 0,
  },
  exportBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  editActiveBanner: {
    marginTop: SPACE.md,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  editBannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  converterStrip: {
    marginTop: SPACE.md,
    paddingTop: SPACE.md,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  converterStripLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginRight: SPACE.md,
  },
  converterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingRight: SPACE.xs,
  },
  convertChip: {
    height: 32,
    paddingHorizontal: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  convertChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  toolBtnSm: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  toolBtnSmText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filterModeBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterModeBtnText: {
    fontSize: 13,
  },
  ocrTextStream: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: SPACE.sm,
  },
  camScannerStageOuter: {
    borderRadius: RADIUS.lg,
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
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  scanGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  scanBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  segmentedControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segmentItem: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
  },
  highlightToggleBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scannedPaperSheet: {
    borderRadius: RADIUS.md,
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
    fontSize: 12,
    fontWeight: '600',
  },
  pdfSheetTitle: {
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  pdfTermsBox: {
    borderRadius: RADIUS.md,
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
    borderRadius: RADIUS.sm,
    flexShrink: 0,
  },
  pageThumbCard: {
    width: 132,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 9,
  },
  addPageThumbBtn: {
    height: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  fieldEditLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  inlineEditInput: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13.5,
  },
  inlineEditInputSm: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 12.5,
  },
  inlineEditMultiline: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    lineHeight: 19,
    minHeight: 62,
    textAlignVertical: 'top',
  },
  editableBlockBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    padding: 10,
  },
  editKeyTermRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deleteIconBtn: {
    padding: 6,
  },
  addBlockBtn: {
    height: 36,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  addBlockBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  wordPageSurface: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
  },
  wordHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(161, 161, 170, 0.25)',
    paddingBottom: 8,
    marginBottom: 12,
  },
  wordConfidentialText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '600',
  },
  wordCountText: {
    color: '#71717A',
    fontSize: 12,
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
    borderRadius: RADIUS.md,
    marginVertical: 6,
  },
  wordCalloutTitle: {
    fontWeight: '600',
    fontSize: 12.5,
  },
  wordTableContainer: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    marginTop: 6,
  },
  wordTableHeader: {
    flexDirection: 'row',
  },
  wordTableHeaderCell: {
    width: 132,
    padding: 9,
    fontSize: 12.5,
    fontWeight: '600',
  },
  wordTableRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  wordTableCell: {
    width: 132,
    padding: 9,
    fontSize: 12.5,
  },
  commentItem: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 6,
  },
  kpiGridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.md,
  },
  kpiCard: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 11,
  },
  kpiLabel: {
    fontSize: 12,
  },
  kpiValue: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 3,
  },
  kpiDelta: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  cellCoordBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  cellCoordText: {
    fontFamily: MONO_FONT,
    fontWeight: '700',
    fontSize: 12.5,
  },
  fxLabel: {
    fontFamily: MONO_FONT,
    fontWeight: '700',
    fontStyle: 'italic',
    marginHorizontal: 8,
    fontSize: 12.5,
  },
  liveFormulaInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    fontSize: 13,
    fontFamily: MONO_FONT,
  },
  sheetSearchBox: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    padding: 0,
  },
  sheetTableOuter: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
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
    fontSize: 12,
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
    justifyContent: 'center',
  },
  signInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 11,
    fontSize: 13,
    marginTop: 8,
  },
  pptStage: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  pptKicker: {
    fontSize: 12,
    fontWeight: '600',
  },
  pptTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  pptSubtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  pptBulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 9,
  },
  pptBulletText: {
    fontSize: 13,
    flex: 1,
  },
  pptFooterRow: {
    borderTopWidth: 1,
    paddingTop: 12,
  },
  pptMetricBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  pptNavBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideThumb: {
    width: 140,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  canvaStage: {
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
  },
  canvaArtboardInner: {
    borderRadius: RADIUS.md,
    marginTop: 10,
    borderWidth: 1,
  },
  canvaHeadline: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  canvaSubheadline: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 19,
  },
  canvaCtaPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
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
    borderRadius: RADIUS.md,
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
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 6,
  },
  codeBlockSurface: {
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
  },
  codeBlockText: {
    fontSize: 12.5,
    fontFamily: MONO_FONT,
    lineHeight: 17,
  },
  codeEditorInput: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    lineHeight: 18,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 10,
    minHeight: 220,
    textAlignVertical: 'top',
  },
  nativePdfContainer: {
    height: 500,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
  },
  iconToolBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  findReplaceBar: {
    marginTop: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: SPACE.sm,
  },
  findReplaceInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  watermarkStampPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: '#E11D48',
    backgroundColor: 'rgba(225, 29, 72, 0.1)',
  },
  watermarkStampPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E11D48',
    letterSpacing: 0.6,
  },
  scannedImageFrame: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    marginBottom: 14,
    backgroundColor: '#09090B',
  },
  scannedImagePreview: {
    width: '100%',
    height: 230,
  },
  scannedImageCaptionRow: {
    borderTopWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(24, 24, 27, 0.06)',
  },
});
