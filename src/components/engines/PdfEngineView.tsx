import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { UniversalFileItem } from '../../core/file-types';
import { exportAndShareImageFile } from '../../core/format-converter';
import { persistBase64Image } from '../../core/original-file';
import { pdfDataFromRenderer } from '../../core/pdf-text';
import { AppThemeColors, MONO_FONT, RADIUS, SPACE } from '../../theme/theme';
import { StageToggle } from '../document/PageStage';
import { PdfPages } from '../document/PdfPages';
import { SignaturePadModal } from '../scanner/SignaturePadModal';
import {
  CAMSCANNER_FILTERS,
  CamScannerFilterMode,
  viewerStyles,
} from './viewerShared';

import { fontWeightStyle } from '../../theme/theme';
interface PdfEngineViewProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  isEditing: boolean;
  isCompact: boolean;
  hasOriginal: boolean;
  activePdfPage: number;
  onChangePdfPage: (idx: number) => void;
  onOpenOriginal: () => void;
  onEnrichPdfText?: (data: Parameters<typeof pdfDataFromRenderer>[1]) => void;
  onUpdatePdf: (
    updater: (
      pdf: NonNullable<UniversalFileItem['pdfData']>
    ) => NonNullable<UniversalFileItem['pdfData']>
  ) => void;
  onSplitPdfPage?: (sourceFile: UniversalFileItem, pageIndex: number) => void;
  onRequestEdit: () => void;
  onShowToast: (msg: string) => void;
}

export const PdfEngineView: React.FC<PdfEngineViewProps> = ({
  file,
  theme,
  isEditing,
  isCompact,
  hasOriginal,
  activePdfPage,
  onChangePdfPage,
  onOpenOriginal,
  onUpdatePdf,
  onSplitPdfPage,
  onRequestEdit,
  onShowToast,
}) => {
  const pdf = file.pdfData;
  const [scanFilter, setScanFilter] = useState<CamScannerFilterMode>('magic');
  const [pdfZoom, setPdfZoom] = useState(1);
  const [highlightsOn, setHighlightsOn] = useState(true);
  const [showWatermarkBox, setShowWatermarkBox] = useState(false);
  const [showOcrDrawer, setShowOcrDrawer] = useState(false);
  const [showSignBox, setShowSignBox] = useState(false);
  const [showDrawPad, setShowDrawPad] = useState(false);
  const [watermarkInput, setWatermarkInput] = useState(
    pdf?.watermark || 'CONFIDENTIAL'
  );
  const [signerName, setSignerName] = useState('Fardin · Verified Signer');

  if (!pdf) return null;

  const activeStyle =
    CAMSCANNER_FILTERS.find((f) => f.id === scanFilter) ||
    CAMSCANNER_FILTERS[0];
  const pageIdx = Math.min(activePdfPage, Math.max(0, pdf.pages.length - 1));
  const page = pdf.pages[pageIdx] || pdf.pages[0];
  const isDarkPaper = scanFilter === 'night';
  const inputSurfaceBg = isDarkPaper ? 'rgba(255,255,255,0.04)' : '#F8FAFC';

  return (
    <View style={viewerStyles.engineStack}>
      {/* Compact PDF Tools & Scan Filters Bar */}
      <View
        style={[
          viewerStyles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={viewerStyles.rowCenterGap}
        >
          <View style={[viewerStyles.rowCenterGap, { marginRight: 4 }]}>
            <MaterialCommunityIcons
              name="file-pdf-box"
              size={16}
              color={theme.accent}
            />
            <Text style={[viewerStyles.sectionLabel, { color: theme.text }]}>
              Page {pageIdx + 1}/{pdf.pages.length}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => setShowWatermarkBox((v) => !v)}
            style={[
              viewerStyles.pillBtn,
              {
                backgroundColor: showWatermarkBox
                  ? theme.primaryBg
                  : theme.cardAlt,
                borderColor: showWatermarkBox ? theme.primaryBg : theme.border,
              },
            ]}
          >
            <Feather
              name="shield"
              size={12}
              color={showWatermarkBox ? theme.primaryText : theme.text}
            />
            <Text
              style={[
                viewerStyles.pillBtnText,
                { color: showWatermarkBox ? theme.primaryText : theme.text },
              ]}
            >
              Watermark
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => setShowOcrDrawer((v) => !v)}
            style={[
              viewerStyles.pillBtn,
              {
                backgroundColor: showOcrDrawer
                  ? theme.primaryBg
                  : theme.cardAlt,
                borderColor: showOcrDrawer ? theme.primaryBg : theme.border,
              },
            ]}
          >
            <Feather
              name="type"
              size={12}
              color={showOcrDrawer ? theme.primaryText : theme.text}
            />
            <Text
              style={[
                viewerStyles.pillBtnText,
                { color: showOcrDrawer ? theme.primaryText : theme.text },
              ]}
            >
              OCR Text
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => setShowSignBox((v) => !v)}
            style={[
              viewerStyles.pillBtn,
              {
                backgroundColor: pdf.isSigned
                  ? theme.isDark
                    ? 'rgba(34, 197, 126, 0.14)'
                    : 'rgba(21, 128, 61, 0.10)'
                  : showSignBox
                  ? theme.primaryBg
                  : theme.cardAlt,
                borderColor: pdf.isSigned
                  ? theme.success
                  : showSignBox
                  ? theme.primaryBg
                  : theme.border,
              },
            ]}
          >
            <Feather
              name={pdf.isSigned ? 'check-circle' : 'pen-tool'}
              size={12}
              color={
                pdf.isSigned
                  ? theme.success
                  : showSignBox
                  ? theme.primaryText
                  : theme.text
              }
            />
            <Text
              style={[
                viewerStyles.pillBtnText,
                {
                  color: pdf.isSigned
                    ? theme.success
                    : showSignBox
                    ? theme.primaryText
                    : theme.text,
                },
              ]}
            >
              {pdf.isSigned ? 'Signed' : 'Sign'}
            </Text>
          </TouchableOpacity>

          {onSplitPdfPage && pdf.pages.length > 1 && (
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => onSplitPdfPage(file, activePdfPage)}
              style={[
                viewerStyles.pillBtn,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <Feather name="scissors" size={12} color={theme.text} />
              <Text style={[viewerStyles.pillBtnText, { color: theme.text }]}>
                Split Page
              </Text>
            </TouchableOpacity>
          )}

          {page.scanImageUri ? (
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={async () => {
                const base = file.name.replace(/\.[^.]+$/, '');
                const res = await exportAndShareImageFile(
                  page.scanImageUri!,
                  `${base}_Page_${pageIdx + 1}.jpg`
                );
                onShowToast(res.message);
              }}
              style={[
                viewerStyles.pillBtn,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <Feather name="image" size={12} color={theme.text} />
              <Text style={[viewerStyles.pillBtnText, { color: theme.text }]}>
                Save JPG
              </Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>

        {/* Paper Look Presets */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={viewerStyles.rowCenterGap}
        >
          {CAMSCANNER_FILTERS.map((preset) => {
            const active = scanFilter === preset.id;
            return (
              <TouchableOpacity
                key={preset.id}
                activeOpacity={0.78}
                onPress={() => setScanFilter(preset.id)}
                style={[
                  viewerStyles.pillBtn,
                  {
                    paddingVertical: 5,
                    backgroundColor: active ? theme.accentSoft : theme.cardAlt,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: preset.paperBg,
                    borderWidth: 1,
                    borderColor: preset.mutedColor,
                  }}
                />
                <Text
                  style={[
                    viewerStyles.pillBtnText,
                    {
                      fontSize: 12,
                      color: active ? theme.accentText : theme.subtext,
                    },
                  ]}
                >
                  {preset.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Watermark Drawer */}
      {showWatermarkBox && (
        <View
          style={[
            viewerStyles.card,
            { backgroundColor: theme.card, borderColor: theme.borderStrong },
          ]}
        >
          <View style={viewerStyles.rowBetween}>
            <Text style={[viewerStyles.sectionLabel, { color: theme.text }]}>
              Page Watermark Stamp
            </Text>
            <TouchableOpacity onPress={() => setShowWatermarkBox(false)}>
              <Feather name="x" size={16} color={theme.muted} />
            </TouchableOpacity>
          </View>
          <View style={viewerStyles.rowWrap}>
            {['CONFIDENTIAL', 'APPROVED', 'DRAFT', 'VERIFIED'].map((preset) => (
              <TouchableOpacity
                key={preset}
                onPress={() => {
                  setWatermarkInput(preset);
                  onUpdatePdf((prev) => ({ ...prev, watermark: preset }));
                  onShowToast(`Applied watermark: ${preset}`);
                }}
                style={[
                  viewerStyles.pillBtn,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <Text style={[viewerStyles.monoLabel, { color: theme.text }]}>
                  {preset}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={viewerStyles.rowCenterGap}>
            <TextInput
              value={watermarkInput}
              onChangeText={setWatermarkInput}
              placeholder="Custom watermark text..."
              placeholderTextColor={theme.muted}
              style={[
                viewerStyles.input,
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
                onUpdatePdf((prev) => ({
                  ...prev,
                  watermark: watermarkInput.trim(),
                }));
                setShowWatermarkBox(false);
                onShowToast(
                  watermarkInput.trim()
                    ? `Stamped "${watermarkInput.trim()}"`
                    : 'Watermark removed'
                );
              }}
              style={[
                viewerStyles.pillBtn,
                {
                  backgroundColor: theme.primaryBg,
                  borderColor: theme.primaryBg,
                  paddingVertical: 9,
                },
              ]}
            >
              <Text
                style={[viewerStyles.pillBtnText, { color: theme.primaryText }]}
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
            viewerStyles.card,
            { backgroundColor: theme.card, borderColor: theme.borderStrong },
          ]}
        >
          <View style={viewerStyles.rowBetween}>
            <Text style={[viewerStyles.sectionLabel, { color: theme.text }]}>
              Page {pageIdx + 1} Extracted Text
            </Text>
            <TouchableOpacity onPress={() => setShowOcrDrawer(false)}>
              <Feather name="x" size={16} color={theme.muted} />
            </TouchableOpacity>
          </View>
          <Text
            selectable
            style={{
              fontFamily: MONO_FONT,
              fontSize: 12.5,
              lineHeight: 19,
              color: theme.text,
              backgroundColor: theme.cardAlt,
              padding: SPACE.sm,
              borderRadius: RADIUS.sm,
            }}
          >
            {[
              page.title,
              page.ocrText,
              ...page.clauses
                .filter(
                  (c) =>
                    !c.text.includes('Tap Edit to add a transcription') &&
                    !c.text.includes('Captured optical document image')
                )
                .map((c) =>
                  [c.heading, `${c.text}${c.highlighted || ''}`]
                    .filter(Boolean)
                    .join('\n')
                ),
            ]
              .filter(Boolean)
              .join('\n\n') || 'No text recognized on this page yet.'}
          </Text>
        </View>
      )}

      {/* Digital Signature Drawer */}
      {showSignBox && (
        <View
          style={[
            viewerStyles.card,
            { backgroundColor: theme.card, borderColor: theme.borderStrong },
          ]}
        >
          <View style={viewerStyles.rowBetween}>
            <Text style={[viewerStyles.sectionLabel, { color: theme.text }]}>
              Add Signature (Draw or Type)
            </Text>
            <TouchableOpacity onPress={() => setShowSignBox(false)}>
              <Feather name="x" size={16} color={theme.muted} />
            </TouchableOpacity>
          </View>

          {pdf.signatureImageUri ? (
            <View
              style={[
                viewerStyles.rowBetween,
                {
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: theme.border,
                  borderRadius: RADIUS.sm,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                },
              ]}
            >
              <Image
                source={{ uri: pdf.signatureImageUri }}
                resizeMode="contain"
                style={{ width: 150, height: 48 }}
              />
              <TouchableOpacity
                onPress={() => {
                  onUpdatePdf((prev) => ({
                    ...prev,
                    signatureImageUri: undefined,
                    isSigned: Boolean(prev.signerName),
                  }));
                  onShowToast('Removed drawn signature');
                }}
              >
                <Text style={{ fontSize: 12, ...fontWeightStyle('600'), color: theme.danger }}>
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={viewerStyles.rowWrap}>
            <TouchableOpacity
              onPress={() => setShowDrawPad(true)}
              style={[
                viewerStyles.pillBtn,
                {
                  backgroundColor: theme.accentSoft,
                  borderColor: theme.accent,
                  paddingVertical: 8,
                },
              ]}
            >
              <Feather name="edit-3" size={13} color={theme.accentText} />
              <Text
                style={[viewerStyles.pillBtnText, { color: theme.accentText }]}
              >
                {pdf.signatureImageUri ? 'Redraw Ink Signature' : 'Draw Signature with Finger'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={viewerStyles.rowCenterGap}>
            <TextInput
              value={signerName}
              onChangeText={setSignerName}
              placeholder="Full legal name & role..."
              placeholderTextColor={theme.muted}
              style={[
                viewerStyles.input,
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
                onUpdatePdf((prev) => ({
                  ...prev,
                  isSigned: true,
                  signerName: signerName.trim() || 'Authorized Signer',
                }));
                setShowSignBox(false);
                onShowToast('Document signed');
              }}
              style={[
                viewerStyles.pillBtn,
                {
                  backgroundColor: theme.primaryBg,
                  borderColor: theme.primaryBg,
                  paddingVertical: 9,
                },
              ]}
            >
              <Text
                style={[viewerStyles.pillBtnText, { color: theme.primaryText }]}
              >
                Apply
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* PDF Reader vs Clean Paper Editor */}
      {!isEditing ? (
        <PdfPages
          pdf={pdf}
          paper={activeStyle}
          highlights={highlightsOn}
          onActiveChange={onChangePdfPage}
          tools={
            <>
              <StageToggle
                icon="edit-3"
                label="Highlights"
                active={highlightsOn}
                onPress={() => setHighlightsOn((v) => !v)}
              />
              {hasOriginal ? (
                <StageToggle
                  icon="monitor"
                  label="Original"
                  onPress={onOpenOriginal}
                />
              ) : null}
            </>
          }
        />
      ) : (
        <View
          style={[
            viewerStyles.paperStageWrap,
            { backgroundColor: theme.sunken, borderColor: theme.border },
          ]}
        >
          {/* Zoom & Highlights sub-bar inside Edit mode */}
          <View
            style={[
              viewerStyles.rowBetween,
              { width: '100%', maxWidth: 780, marginBottom: 8 },
            ]}
          >
            <View style={viewerStyles.rowCenterGap}>
              {[0.95, 1, 1.15].map((z) => {
                const active = pdfZoom === z;
                return (
                  <TouchableOpacity
                    key={z}
                    onPress={() => setPdfZoom(z)}
                    style={[
                      viewerStyles.pillBtn,
                      {
                        paddingVertical: 5,
                        backgroundColor: active
                          ? theme.primaryBg
                          : theme.card,
                        borderColor: active ? theme.primaryBg : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        viewerStyles.pillBtnText,
                        {
                          fontSize: 11.5,
                          color: active ? theme.primaryText : theme.text,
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
              onPress={() => setHighlightsOn((v) => !v)}
              style={[
                viewerStyles.pillBtn,
                {
                  paddingVertical: 5,
                  backgroundColor: highlightsOn
                    ? theme.accentSoft
                    : theme.card,
                  borderColor: highlightsOn ? theme.accent : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  viewerStyles.pillBtnText,
                  {
                    fontSize: 11.5,
                    color: highlightsOn ? theme.accentText : theme.subtext,
                  },
                ]}
              >
                {highlightsOn ? 'Highlights On' : 'Highlights Off'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Clean Editable Paper Sheet */}
          <View
            style={[
              viewerStyles.paperSheet,
              {
                backgroundColor: activeStyle.paperBg,
                borderColor: activeStyle.paperBorder,
                padding: isCompact ? 16 : 26,
                gap: 14,
              },
            ]}
          >
            {/* Header Row: Doc ID & Page Index */}
            <View style={viewerStyles.rowBetween}>
              <TextInput
                value={pdf.docId}
                onChangeText={(txt) =>
                  onUpdatePdf((prev) => ({ ...prev, docId: txt }))
                }
                placeholder="DOC-ID"
                placeholderTextColor={activeStyle.mutedColor}
                style={[
                  viewerStyles.inputSm,
                  {
                    fontFamily: MONO_FONT,
                    color: activeStyle.bodyColor,
                    borderColor: activeStyle.paperBorder,
                    backgroundColor: inputSurfaceBg,
                    minWidth: 110,
                  },
                ]}
              />
              <Text
                style={[
                  viewerStyles.monoLabel,
                  { color: activeStyle.accentColor },
                ]}
              >
                PAGE {page.pageNumber} / {pdf.pages.length}
              </Text>
            </View>

            {/* Page Title */}
            <View>
              <Text
                style={[
                  viewerStyles.fieldLabel,
                  { color: activeStyle.mutedColor },
                ]}
              >
                Page Title
              </Text>
              <TextInput
                value={page.title}
                onChangeText={(txt) =>
                  onUpdatePdf((prev) => ({
                    ...prev,
                    pages: prev.pages.map((p, i) =>
                      i === pageIdx ? { ...p, title: txt } : p
                    ),
                  }))
                }
                placeholder="Untitled Page"
                placeholderTextColor={activeStyle.mutedColor}
                style={[
                  viewerStyles.input,
                  {
                    color: activeStyle.titleColor,
                    borderColor: activeStyle.paperBorder,
                    backgroundColor: inputSurfaceBg,
                    ...fontWeightStyle('700'),
                    fontSize: Math.round(15 * pdfZoom),
                  },
                ]}
              />
            </View>

            {/* Attached Scanned Photo Preview */}
            {page.scanImageUri ? (
              <View
                style={{
                  borderWidth: 1,
                  borderColor: activeStyle.paperBorder,
                  borderRadius: RADIUS.md,
                  overflow: 'hidden',
                  backgroundColor: inputSurfaceBg,
                }}
              >
                <Image
                  source={{ uri: page.scanImageUri }}
                  style={{ width: '100%', height: 220 }}
                  resizeMode="contain"
                />
                <View
                  style={[
                    viewerStyles.rowBetween,
                    {
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderTopWidth: 1,
                      borderTopColor: activeStyle.paperBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      viewerStyles.monoLabel,
                      { color: activeStyle.mutedColor },
                    ]}
                  >
                    Attached scan image
                    {page.scanRotation ? ` · ${page.scanRotation}°` : ''}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Key Terms */}
            <View
              style={[
                viewerStyles.editSectionBox,
                {
                  borderColor: activeStyle.paperBorder,
                  backgroundColor: inputSurfaceBg,
                },
              ]}
            >
              <View style={viewerStyles.rowBetween}>
                <Text
                  style={[
                    viewerStyles.fieldLabel,
                    { color: activeStyle.mutedColor, marginBottom: 0 },
                  ]}
                >
                  Metadata & Key Terms
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    onUpdatePdf((prev) => ({
                      ...prev,
                      pages: prev.pages.map((p, pIdx) =>
                        pIdx === pageIdx
                          ? {
                              ...p,
                              keyTerms: [
                                ...(p.keyTerms || []),
                                { label: 'Field', value: 'Value' },
                              ],
                            }
                          : p
                      ),
                    }))
                  }
                  style={viewerStyles.rowCenterGap}
                >
                  <Feather
                    name="plus"
                    size={13}
                    color={activeStyle.accentColor}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      ...fontWeightStyle('600'),
                      color: activeStyle.accentColor,
                    }}
                  >
                    Add term
                  </Text>
                </TouchableOpacity>
              </View>

              {(page.keyTerms || []).map((kt, kIdx) => (
                <View key={kIdx} style={viewerStyles.rowCenterGap}>
                  <TextInput
                    value={kt.label}
                    onChangeText={(txt) =>
                      onUpdatePdf((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p, pIdx) =>
                          pIdx === pageIdx
                            ? {
                                ...p,
                                keyTerms: (p.keyTerms || []).map((item, i) =>
                                  i === kIdx ? { ...item, label: txt } : item
                                ),
                              }
                            : p
                        ),
                      }))
                    }
                    placeholder="Label"
                    placeholderTextColor={activeStyle.mutedColor}
                    style={[
                      viewerStyles.inputSm,
                      {
                        flex: 1,
                        color: activeStyle.mutedColor,
                        borderColor: activeStyle.paperBorder,
                        backgroundColor: activeStyle.paperBg,
                      },
                    ]}
                  />
                  <TextInput
                    value={kt.value}
                    onChangeText={(txt) =>
                      onUpdatePdf((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p, pIdx) =>
                          pIdx === pageIdx
                            ? {
                                ...p,
                                keyTerms: (p.keyTerms || []).map((item, i) =>
                                  i === kIdx ? { ...item, value: txt } : item
                                ),
                              }
                            : p
                        ),
                      }))
                    }
                    placeholder="Value"
                    placeholderTextColor={activeStyle.mutedColor}
                    style={[
                      viewerStyles.inputSm,
                      {
                        flex: 1.4,
                        ...fontWeightStyle('600'),
                        color: activeStyle.titleColor,
                        borderColor: activeStyle.paperBorder,
                        backgroundColor: activeStyle.paperBg,
                      },
                    ]}
                  />
                  <TouchableOpacity
                    onPress={() =>
                      onUpdatePdf((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p, pIdx) =>
                          pIdx === pageIdx
                            ? {
                                ...p,
                                keyTerms: (p.keyTerms || []).filter(
                                  (_, i) => i !== kIdx
                                ),
                              }
                            : p
                        ),
                      }))
                    }
                    style={viewerStyles.deleteIconBtn}
                  >
                    <Feather name="trash-2" size={14} color={theme.danger} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            {/* Clauses / Body Blocks */}
            {page.clauses.map((clause, cIdx) => (
              <View
                key={cIdx}
                style={[
                  viewerStyles.editSectionBox,
                  {
                    borderColor: activeStyle.paperBorder,
                    backgroundColor: inputSurfaceBg,
                  },
                ]}
              >
                <View style={viewerStyles.rowBetween}>
                  <Text
                    style={[
                      viewerStyles.fieldLabel,
                      { color: activeStyle.mutedColor, marginBottom: 0 },
                    ]}
                  >
                    Block {cIdx + 1}
                  </Text>
                  {page.clauses.length > 1 && (
                    <TouchableOpacity
                      onPress={() =>
                        onUpdatePdf((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p, pIdx) =>
                            pIdx === pageIdx
                              ? {
                                  ...p,
                                  clauses: p.clauses.filter(
                                    (_, i) => i !== cIdx
                                  ),
                                }
                              : p
                          ),
                        }))
                      }
                    >
                      <Feather name="trash-2" size={14} color={theme.danger} />
                    </TouchableOpacity>
                  )}
                </View>
                <TextInput
                  value={clause.heading}
                  onChangeText={(txt) =>
                    onUpdatePdf((prev) => ({
                      ...prev,
                      pages: prev.pages.map((p, pIdx) =>
                        pIdx === pageIdx
                          ? {
                              ...p,
                              clauses: p.clauses.map((cl, i) =>
                                i === cIdx ? { ...cl, heading: txt } : cl
                              ),
                            }
                          : p
                      ),
                    }))
                  }
                  placeholder="Section heading..."
                  placeholderTextColor={activeStyle.mutedColor}
                  style={[
                    viewerStyles.inputSm,
                    {
                      color: activeStyle.titleColor,
                      borderColor: activeStyle.paperBorder,
                      backgroundColor: activeStyle.paperBg,
                      ...fontWeightStyle('700'),
                    },
                  ]}
                />
                <TextInput
                  multiline
                  value={clause.text}
                  onChangeText={(txt) =>
                    onUpdatePdf((prev) => ({
                      ...prev,
                      pages: prev.pages.map((p, pIdx) =>
                        pIdx === pageIdx
                          ? {
                              ...p,
                              clauses: p.clauses.map((cl, i) =>
                                i === cIdx ? { ...cl, text: txt } : cl
                              ),
                            }
                          : p
                      ),
                    }))
                  }
                  placeholder="Paragraph content..."
                  placeholderTextColor={activeStyle.mutedColor}
                  style={[
                    viewerStyles.inputMultiline,
                    {
                      color: activeStyle.bodyColor,
                      borderColor: activeStyle.paperBorder,
                      backgroundColor: activeStyle.paperBg,
                      fontSize: Math.round(13.5 * pdfZoom),
                    },
                  ]}
                />
                <TextInput
                  value={clause.highlighted || ''}
                  onChangeText={(txt) =>
                    onUpdatePdf((prev) => ({
                      ...prev,
                      pages: prev.pages.map((p, pIdx) =>
                        pIdx === pageIdx
                          ? {
                              ...p,
                              clauses: p.clauses.map((cl, i) =>
                                i === cIdx ? { ...cl, highlighted: txt } : cl
                              ),
                            }
                          : p
                      ),
                    }))
                  }
                  placeholder="Optional highlighted callout text..."
                  placeholderTextColor={activeStyle.mutedColor}
                  style={[
                    viewerStyles.inputSm,
                    {
                      color: activeStyle.bodyColor,
                      borderColor: activeStyle.paperBorder,
                      backgroundColor: highlightsOn
                        ? activeStyle.highlightBg
                        : activeStyle.paperBg,
                    },
                  ]}
                />
              </View>
            ))}

            <TouchableOpacity
              onPress={() =>
                onUpdatePdf((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p, pIdx) =>
                    pIdx === pageIdx
                      ? {
                          ...p,
                          clauses: [
                            ...p.clauses,
                            {
                              heading: `${p.clauses.length + 1}. Section`,
                              text: 'Enter paragraph text here...',
                            },
                          ],
                        }
                      : p
                  ),
                }))
              }
              style={[
                viewerStyles.addInlineBtn,
                {
                  borderColor: activeStyle.accentColor,
                  backgroundColor: inputSurfaceBg,
                },
              ]}
            >
              <Feather
                name="plus-circle"
                size={14}
                color={activeStyle.accentColor}
              />
              <Text
                style={[
                  viewerStyles.addInlineBtnText,
                  { color: activeStyle.accentColor },
                ]}
              >
                Add Section Block
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Multi-Page Switcher & Add/Remove Pages Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={viewerStyles.stripScroll}
      >
        {pdf.pages.map((p, idx) => {
          const isCurr = pageIdx === idx;
          return (
            <TouchableOpacity
              key={`${p.pageNumber}-${idx}`}
              activeOpacity={0.78}
              onPress={() => onChangePdfPage(idx)}
              style={[
                viewerStyles.thumbCard,
                {
                  backgroundColor: isCurr ? theme.accentSoft : theme.card,
                  borderColor: isCurr ? theme.accent : theme.border,
                },
              ]}
            >
              <View style={viewerStyles.rowBetween}>
                <Text
                  style={{
                    color: isCurr ? theme.accentText : theme.muted,
                    fontSize: 12,
                    ...fontWeightStyle('700'),
                  }}
                >
                  Page {idx + 1}
                </Text>
                {isEditing && pdf.pages.length > 1 && (
                  <TouchableOpacity
                    onPress={() => {
                      onUpdatePdf((prev) => {
                        const nextPages = prev.pages
                          .filter((_, i) => i !== idx)
                          .map((pg, i) => ({ ...pg, pageNumber: i + 1 }));
                        return {
                          ...prev,
                          pageCount: nextPages.length,
                          pages: nextPages,
                        };
                      });
                      onChangePdfPage(Math.max(0, idx - 1));
                    }}
                  >
                    <Feather name="x" size={13} color={theme.danger} />
                  </TouchableOpacity>
                )}
              </View>
              <Text
                numberOfLines={1}
                style={{ color: theme.subtext, fontSize: 12, marginTop: 2 }}
              >
                {p.title || `Page ${p.pageNumber}`}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          activeOpacity={0.78}
          onPress={() => {
            const newIdx = pdf.pages.length;
            onUpdatePdf((prev) => {
              const nextPages = [
                ...prev.pages,
                {
                  pageNumber: newIdx + 1,
                  title: `Page ${newIdx + 1}`,
                  clauses: [
                    {
                      heading: `${newIdx + 1}.1 Notes`,
                      text: 'Enter new page content here...',
                    },
                  ],
                },
              ];
              return { ...prev, pageCount: nextPages.length, pages: nextPages };
            });
            onChangePdfPage(newIdx);
            onRequestEdit();
            onShowToast(`Added Page ${newIdx + 1}`);
          }}
          style={[
            viewerStyles.thumbCard,
            {
              backgroundColor: theme.cardAlt,
              borderColor: theme.border,
              justifyContent: 'center',
              alignItems: 'center',
              flexDirection: 'row',
              gap: 6,
            },
          ]}
        >
          <Feather name="plus" size={14} color={theme.accent} />
          <Text style={[viewerStyles.pillBtnText, { color: theme.accentText }]}>
            New Page
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <SignaturePadModal
        visible={showDrawPad}
        onClose={() => setShowDrawPad(false)}
        onSave={async (pngDataUri) => {
          const saved = await persistBase64Image(
            pngDataUri,
            'signature.png',
            `pdf-sig-${Date.now()}`,
            'image/png'
          );
          onUpdatePdf((prev) => ({
            ...prev,
            isSigned: true,
            signatureImageUri: saved.uri,
            signerName: signerName.trim() || prev.signerName || 'Authorized Signer',
          }));
          setShowSignBox(false);
          onShowToast('Hand-drawn signature applied');
        }}
      />
    </View>
  );
};
