import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { UniversalFileItem, whenLabel } from '../../core/file-types';
import {
  CONVERTIBLE_TARGETS,
  ConvertibleTargetFormat,
  exportAndShareConvertedFile,
} from '../../core/format-converter';
import { originalKindOf } from '../../core/original-file';
import { pdfDataFromRenderer } from '../../core/pdf-text';
import {
  AppThemeColors,
  fontWeightStyle,
  NATIVE_FORMAT_PALETTE,
  RADIUS,
  SPACE,
  TABULAR_NUMS,
  TYPE,
} from '../../theme/theme';
import { useLayout } from '../../theme/useLayout';
import { OriginalDocumentView } from '../document/OriginalDocumentView';
import { FormatEmblem } from '../icons/FormatEmblem';
import { Button, Chip, IconButton, Segmented, TextField } from '../ui/primitives';
import { PdfEngineView } from './PdfEngineView';
import {
  CanvaEngineView,
  CodeBinaryEngineView,
  PptxEngineView,
  SheetEngineView,
} from './SheetDeckDesignEngines';
import { WordEngineView } from './WordEngineView';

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
  onEnrichFile?: (id: string, patch: Partial<UniversalFileItem>) => void;
  onSplitPdfPage?: (sourceFile: UniversalFileItem, pageIndex: number) => void;
  onShowToast: (msg: string) => void;
}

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
  const isMobile = windowWidth < 700;
  const { isPhone } = useLayout();

  const [isEditing, setIsEditing] = useState(false);
  const [undoStack, setUndoStack] = useState<UniversalFileItem[]>([]);
  const [redoStack, setRedoStack] = useState<UniversalFileItem[]>([]);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [showConvertBar, setShowConvertBar] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const [activePdfPage, setActivePdfPage] = useState(0);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [selectedArchivePath, setSelectedArchivePath] = useState<string | null>(
    null
  );

  const originalKind = originalKindOf(file);
  const isEditedDoc =
    file.touchedVerb === 'Edited' || file.pdfData?.textSource === 'edited';
  const [showOriginal, setShowOriginal] = useState(
    Boolean(originalKind && !isEditedDoc)
  );

  useEffect(() => {
    setIsEditing(false);
    setUndoStack([]);
    setRedoStack([]);
    setActivePdfPage(0);
    setActiveSlideIdx(0);
    setActiveSheetIdx(0);
    setSelectedArchivePath(null);
    setShowFindReplace(false);
    setShowConvertBar(false);
    const kind = originalKindOf(file);
    const edited =
      file.touchedVerb === 'Edited' || file.pdfData?.textSource === 'edited';
    setShowOriginal(Boolean(kind && !edited));
  }, [file.id]);

  const applyRendererPdfText = (
    data: Parameters<typeof pdfDataFromRenderer>[1]
  ) => {
    const pdf = file.pdfData;
    if (!pdf || !onEnrichFile) return;
    const legacyImport =
      pdf.textSource === undefined &&
      file.source === 'Device Upload' &&
      !/Edited/.test(file.subtitle);
    if (pdf.textSource !== 'estimate' && !legacyImport) return;
    if (!data.pages.some((p) => p.paras.length)) return;
    const next = pdfDataFromRenderer(file.name, data, pdf);
    onEnrichFile(file.id, {
      pdfData: next,
      subtitle: `${next.pageCount} ${next.pageCount === 1 ? 'page' : 'pages'} · PDF`,
    });
  };

  const availableTargets = CONVERTIBLE_TARGETS.filter(
    (t) => t.format !== file.category
  );

  const pushHistoryAndUpdate = (nextFile: UniversalFileItem) => {
    setUndoStack((prev) => [...prev.slice(-19), file]);
    setRedoStack([]);
    onUpdateFile(nextFile);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-19), file]);
    onUpdateFile(previous);
    onShowToast('Undid last change');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-19), file]);
    onUpdateFile(next);
    onShowToast('Redid change');
  };

  const toggleEditMode = () => {
    if (isEditing) {
      setIsEditing(false);
      onShowToast(`Saved changes to ${file.name}`);
    } else {
      setShowOriginal(false);
      setIsEditing(true);
      onShowToast(`Editing ${file.name}`);
    }
  };

  const updateFileName = (newName: string) => {
    pushHistoryAndUpdate({
      ...file,
      name: newName,
      updatedAt: 'Edited just now',
    });
  };

  const updatePdfData = (
    updater: (
      pdf: NonNullable<UniversalFileItem['pdfData']>
    ) => NonNullable<UniversalFileItem['pdfData']>
  ) => {
    if (!file.pdfData) return;
    const nextPdf = updater(file.pdfData);
    pushHistoryAndUpdate({
      ...file,
      pdfData: { ...nextPdf, textSource: 'edited' },
      updatedAt: 'Edited just now',
      subtitle: `${nextPdf.pages.length} ${
        nextPdf.pages.length === 1 ? 'page' : 'pages'
      } · Edited`,
    });
  };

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
        s.paragraphs.join(' ').trim().split(/\s+/).filter(Boolean).length,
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
      subtitle: `${updatedWord.pageCount}p · ${updatedWord.wordCount} words · Edited`,
    });
  };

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
      subtitle: `${nextSheets.length} sheets · ${totalRows} rows · Edited`,
    });
  };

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
      subtitle: `${nextSlides.length} slides · 16:9 Deck · Edited`,
    });
  };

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
      subtitle: `${nextCanva.layers.length} layers · Edited`,
    });
  };

  const updateCodeContent = (newText: string) => {
    if (!file.codeData) return;
    if (selectedArchivePath && file.codeData.archiveEntries) {
      const nextEntries = file.codeData.archiveEntries.map((entry) =>
        entry.path === selectedArchivePath
          ? { ...entry, previewText: newText, sizeBytes: newText.length }
          : entry
      );
      pushHistoryAndUpdate({
        ...file,
        codeData: { ...file.codeData, archiveEntries: nextEntries },
        updatedAt: 'Edited just now',
      });
      return;
    }
    const lines = newText.split(/\r?\n/).length;
    pushHistoryAndUpdate({
      ...file,
      codeData: { ...file.codeData, content: newText, lineCount: lines },
      updatedAt: 'Edited just now',
      subtitle: `${lines} lines · Edited`,
    });
  };

  const handleExecuteReplaceAll = () => {
    const q = findQuery.trim();
    if (!q) {
      onShowToast('Enter text to find');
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
    } else if (file.category === 'excel' && file.excelData) {
      updateExcelData((sheets) =>
        sheets.map((s) => ({
          ...s,
          columns: s.columns.map(replaceStr),
          rows: s.rows.map((row) => row.map((cell) => replaceStr(String(cell)))),
        }))
      );
    } else if (file.category === 'canva' && file.canvaData) {
      updateCanvaData((c) => ({
        ...c,
        headline: replaceStr(c.headline),
        subheadline: replaceStr(c.subheadline),
        ctaText: replaceStr(c.ctaText),
      }));
    } else if (file.codeData) {
      updateCodeContent(replaceStr(file.codeData.content));
    }
    onShowToast(`Replaced "${q}" with "${r}"`);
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
    <View style={[styles.headerActions, isPhone && { width: '100%' }]}>
      {(undoStack.length > 0 || redoStack.length > 0) && (
        <>
          <IconButton
            icon="rotate-ccw"
            size={36}
            onPress={handleUndo}
            disabled={undoStack.length === 0}
            variant="soft"
            accessibilityLabel="Undo"
          />
          <IconButton
            icon="rotate-cw"
            size={36}
            onPress={handleRedo}
            disabled={redoStack.length === 0}
            variant="soft"
            accessibilityLabel="Redo"
          />
        </>
      )}
      <IconButton
        icon="search"
        size={36}
        onPress={() => setShowFindReplace((v) => !v)}
        variant={showFindReplace ? 'active' : 'soft'}
        accessibilityLabel="Find and replace"
      />
      <IconButton
        icon="repeat"
        size={36}
        onPress={() => setShowConvertBar((v) => !v)}
        variant={showConvertBar ? 'active' : 'soft'}
        accessibilityLabel="Convert document format"
      />
      <Button
        label={isEditing ? 'Done' : 'Edit'}
        icon={isEditing ? 'check' : 'edit-3'}
        variant={isEditing ? 'primary' : 'soft'}
        size="sm"
        flex={isPhone}
        onPress={toggleEditMode}
        style={isEditing ? { backgroundColor: theme.success } : undefined}
      />
      <Button
        label={isExporting ? 'Saving' : 'Export'}
        icon="share"
        variant={isEditing ? 'soft' : 'primary'}
        size="sm"
        flex={isPhone}
        loading={isExporting}
        onPress={handleExportCurrent}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Unified Document Top Bar */}
      <View
        style={[
          styles.headerCard,
          {
            backgroundColor: theme.card,
            borderColor: isEditing ? theme.accent : theme.border,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <IconButton
            icon="arrow-left"
            size={38}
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
              <Text numberOfLines={1} style={[TYPE.subhead, { color: theme.text }]}>
                {file.name}
              </Text>
            )}
            <Text numberOfLines={1} style={[styles.docMeta, TABULAR_NUMS, { color: theme.muted }]}>
              {NATIVE_FORMAT_PALETTE[file.category]?.label || file.extension} ·{' '}
              {file.sizeFormatted} · {whenLabel(file)}
            </Text>
          </View>
          {!isPhone && renderHeaderActions()}
        </View>

        {isPhone && renderHeaderActions()}

        {isEditing && (
          <View
            style={[
              styles.editActiveBanner,
              { backgroundColor: theme.accentSoft },
            ]}
          >
            <View
              style={[styles.activeDot, { backgroundColor: theme.accent }]}
            />
            <Text
              numberOfLines={1}
              style={[styles.editBannerText, { color: theme.accentText }]}
            >
              Editing · auto-saved offline
            </Text>
          </View>
        )}

        {showFindReplace && (
          <View
            style={[
              styles.drawer,
              { backgroundColor: theme.cardAlt, borderColor: theme.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.drawerTitle, { color: theme.text }]}>
                Find & replace
              </Text>
              <IconButton
                icon="x"
                size={30}
                variant="ghost"
                onPress={() => setShowFindReplace(false)}
                accessibilityLabel="Close find"
              />
            </View>
            <View
              style={[
                styles.findRow,
                isPhone && { flexDirection: 'column', alignItems: 'stretch' },
              ]}
            >
              <TextField
                value={findQuery}
                onChangeText={setFindQuery}
                placeholder="Find text"
                icon="search"
                autoCapitalize="none"
                style={[{ backgroundColor: theme.card }, !isPhone && { flex: 1 }]}
              />
              <TextField
                value={replaceQuery}
                onChangeText={setReplaceQuery}
                placeholder="Replace with"
                icon="corner-down-right"
                autoCapitalize="none"
                style={[{ backgroundColor: theme.card }, !isPhone && { flex: 1 }]}
              />
              <Button
                label="Replace all"
                icon="repeat"
                size="sm"
                onPress={handleExecuteReplaceAll}
                fullWidth={isPhone}
              />
            </View>
          </View>
        )}

        {showConvertBar && (
          <View
            style={[styles.convertRow, { borderTopColor: theme.border }]}
          >
            <Text
              numberOfLines={1}
              style={[styles.convertLabel, { color: theme.muted }]}
            >
              Convert to
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.convertScroll}
            >
              {availableTargets.map((target) => (
                <Chip
                  key={target.format}
                  label={TARGET_SHORT_LABEL[target.format] || target.ext}
                  dotColor={NATIVE_FORMAT_PALETTE[target.format].solidHex}
                  onPress={() => {
                    setShowConvertBar(false);
                    onConvertFormat(file, target.format);
                  }}
                />
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Browser View vs Editable Switch for Imported Files */}
      {originalKind && !isEditing ? (
        <Segmented
          value={showOriginal ? 'original' : 'editable'}
          onChange={(v) => setShowOriginal(v === 'original')}
          options={[
            { value: 'original', label: 'Browser View', icon: 'monitor' },
            { value: 'editable', label: 'Reader & Edit', icon: 'edit-3' },
          ]}
        />
      ) : null}

      {originalKind && showOriginal && !isEditing ? (
        <OriginalDocumentView
          uri={file.rawUri!}
          kind={originalKind}
          height={Math.max(460, windowHeight - (isMobile ? 165 : 190))}
          onFallback={() => setShowOriginal(false)}
          onText={originalKind === 'pdf' ? applyRendererPdfText : undefined}
        />
      ) : (
        <>
          {file.category === 'pdf' && file.pdfData && (
            <PdfEngineView
              file={file}
              theme={theme}
              isEditing={isEditing}
              isCompact={isCompact}
              hasOriginal={Boolean(file.rawUri)}
              activePdfPage={activePdfPage}
              onChangePdfPage={setActivePdfPage}
              onOpenOriginal={() => setShowOriginal(true)}
              onUpdatePdf={updatePdfData}
              onSplitPdfPage={onSplitPdfPage}
              onRequestEdit={() => setIsEditing(true)}
              onShowToast={onShowToast}
            />
          )}

          {file.category === 'word' && file.wordData && (
            <WordEngineView
              file={file}
              theme={theme}
              isEditing={isEditing}
              isCompact={isCompact}
              hasOriginal={Boolean(file.rawUri)}
              onOpenOriginal={() => setShowOriginal(true)}
              onUpdateWord={updateWordData}
              onShowToast={onShowToast}
            />
          )}

          {file.category === 'excel' && file.excelData && (
            <SheetEngineView
              file={file}
              theme={theme}
              isEditing={isEditing}
              isCompact={isCompact}
              isMobile={isMobile}
              activeSheetIdx={activeSheetIdx}
              onChangeSheetIdx={setActiveSheetIdx}
              onUpdateExcel={updateExcelData}
              onShowToast={onShowToast}
            />
          )}

          {file.category === 'pptx' && file.pptxData && (
            <PptxEngineView
              file={file}
              theme={theme}
              isEditing={isEditing}
              isCompact={isCompact}
              hasOriginal={Boolean(file.rawUri)}
              activeSlideIdx={activeSlideIdx}
              onChangeSlideIdx={setActiveSlideIdx}
              onOpenOriginal={() => setShowOriginal(true)}
              onUpdatePptx={updatePptxData}
              onRequestEdit={() => setIsEditing(true)}
              onShowToast={onShowToast}
            />
          )}

          {file.category === 'canva' && file.canvaData && (
            <CanvaEngineView
              file={file}
              theme={theme}
              isEditing={isEditing}
              onUpdateCanva={updateCanvaData}
              onShowToast={onShowToast}
            />
          )}

          <CodeBinaryEngineView
            file={file}
            theme={theme}
            isEditing={isEditing}
            selectedArchivePath={selectedArchivePath}
            onSelectArchivePath={setSelectedArchivePath}
            onUpdateCode={updateCodeContent}
            onUpdateBinary={(hexRows) =>
              pushHistoryAndUpdate({
                ...file,
                mediaBinaryData: { ...file.mediaBinaryData!, hexRows },
                updatedAt: 'Edited just now',
              })
            }
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: SPACE.md,
  },
  headerCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACE.md,
    gap: SPACE.sm,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  docTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  docTitleInput: {
    fontSize: 15,
    ...fontWeightStyle('600'),
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  docMeta: {
    fontSize: 12.5,
    ...fontWeightStyle('500'),
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  editActiveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 6.5,
    borderRadius: RADIUS.sm,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  editBannerText: {
    fontSize: 12,
    ...fontWeightStyle('600'),
  },
  drawer: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACE.sm,
    gap: SPACE.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drawerTitle: {
    fontSize: 13.5,
    ...fontWeightStyle('600'),
  },
  findRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  convertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: SPACE.sm,
  },
  convertLabel: {
    fontSize: 12.5,
    ...fontWeightStyle('600'),
  },
  convertScroll: {
    flexDirection: 'row',
    gap: SPACE.xs,
  },
});
