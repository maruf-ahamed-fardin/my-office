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
import { UniversalFileItem } from '../../core/file-types';
import { AppThemeColors } from '../../theme/theme';
import { FormatEmblem } from '../icons/FormatEmblem';

interface UniversalViewerStageProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  onBack: () => void;
  onConvertToPdf: (file: UniversalFileItem) => void;
  onShowToast: (msg: string) => void;
}

export const UniversalViewerStage: React.FC<UniversalViewerStageProps> = ({
  file,
  theme,
  onBack,
  onConvertToPdf,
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

  // PDF state
  const [activePdfPage, setActivePdfPage] = useState(0);
  const [pdfHighlightOn, setPdfHighlightOn] = useState(true);
  const [pdfCustomSigned, setPdfCustomSigned] = useState(false);
  const [pdfSignerName, setPdfSignerName] = useState('Fardin • Principal Executive');
  const [showSignBox, setShowSignBox] = useState(false);

  // PPTX state
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);

  // Canva state
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});

  // Archive / Code state
  const [selectedArchivePreview, setSelectedArchivePreview] = useState<string | null>(null);

  return (
    <View style={styles.sectionStack}>
      {/* Sticky Document Action Bar */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.rowCenterFlex}>
            <TouchableOpacity
              onPress={onBack}
              style={[
                styles.backBtn,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <Feather name="chevron-left" size={18} color={theme.text} />
            </TouchableOpacity>
            <FormatEmblem category={file.category} extension={file.extension} size="sm" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text
                numberOfLines={1}
                style={[styles.docHeaderTitle, { color: theme.text }]}
              >
                {file.name}
              </Text>
              <View style={styles.rowCenter}>
                <View style={styles.greenPulseDot} />
                <Text style={styles.latencySubtext}>
                  Hydrated in {file.openLatencyMs}ms • {file.sizeFormatted}
                </Text>
              </View>
            </View>
          </View>

          {file.category !== 'pdf' && (
            <TouchableOpacity
              onPress={() => onConvertToPdf(file)}
              style={styles.exportPdfBtn}
            >
              <Feather name="file-plus" size={13} color="#FFFFFF" />
              <Text style={styles.exportPdfBtnText}>To PDF</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* =====================================================================
          1. MS WORD ENGINE (.DOCX / .DOC / .RTF)
      ===================================================================== */}
      {file.category === 'word' && file.wordData && (
        <View style={styles.sectionStack}>
          <View
            style={[
              styles.card,
              styles.rowBetween,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                paddingVertical: 10,
              },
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
                {file.wordData.wordCount.toLocaleString()} words • {file.wordData.pageCount}p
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
              {file.wordData.title}
            </Text>
            <Text
              style={{
                color: wordReflow ? theme.subtext : '#475569',
                fontSize: 12,
                marginBottom: 12,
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

          {showWordComments && file.wordData.comments && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text
                style={{
                  color: theme.text,
                  fontSize: 13,
                  fontWeight: '700',
                  marginBottom: 8,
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
          2. MS EXCEL ENGINE (.XLSX / .XLS / .CSV)
      ===================================================================== */}
      {file.category === 'excel' && file.excelData && (
        <View style={styles.sectionStack}>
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
                  <Feather name="search" size={15} color="#10B981" style={{ marginRight: 8 }} />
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
          3. ADOBE PDF ENGINE (.PDF / .EPUB)
      ===================================================================== */}
      {file.category === 'pdf' && file.pdfData && (
        <View style={styles.sectionStack}>
          <View
            style={[
              styles.card,
              styles.rowBetween,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                paddingVertical: 10,
              },
            ]}
          >
            <View style={styles.rowCenter}>
              <TouchableOpacity
                onPress={() => setPdfHighlightOn((v) => !v)}
                style={[
                  styles.modePill,
                  styles.rowCenter,
                  pdfHighlightOn && { backgroundColor: 'rgba(245, 158, 11, 0.25)' },
                ]}
              >
                <Feather
                  name="edit-3"
                  size={12}
                  color={pdfHighlightOn ? '#FBBF24' : theme.subtext}
                />
                <Text
                  style={{
                    color: pdfHighlightOn ? '#FBBF24' : theme.subtext,
                    fontSize: 12,
                    fontWeight: '700',
                    marginLeft: 5,
                  }}
                >
                  Highlights
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowSignBox((v) => !v)}
                style={[
                  styles.modePill,
                  styles.rowCenter,
                  { backgroundColor: '#E5252A', marginLeft: 8 },
                ]}
              >
                <Feather name="pen-tool" size={12} color="#FFFFFF" />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: '700',
                    marginLeft: 5,
                  }}
                >
                  e-Sign PDF
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.rowCenter}>
              <TouchableOpacity
                disabled={activePdfPage === 0}
                onPress={() => setActivePdfPage((p) => Math.max(0, p - 1))}
                style={[styles.scaleBtn, { borderColor: theme.border }]}
              >
                <Feather name="chevron-left" size={14} color={theme.text} />
              </TouchableOpacity>
              <Text style={{ color: theme.text, fontSize: 12, marginHorizontal: 8 }}>
                {activePdfPage + 1} / {file.pdfData.pages.length}
              </Text>
              <TouchableOpacity
                disabled={activePdfPage >= file.pdfData.pages.length - 1}
                onPress={() =>
                  setActivePdfPage((p) =>
                    Math.min(file.pdfData!.pages.length - 1, p + 1)
                  )
                }
                style={[styles.scaleBtn, { borderColor: theme.border }]}
              >
                <Feather name="chevron-right" size={14} color={theme.text} />
              </TouchableOpacity>
            </View>
          </View>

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
                    onShowToast('Document Cryptographically Sealed (SHA-256)');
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

          {(() => {
            const page = file.pdfData.pages[activePdfPage] || file.pdfData.pages[0];
            return (
              <View style={styles.pdfPaper}>
                <View style={[styles.rowBetween, styles.pdfHeaderDivider]}>
                  <Text style={styles.pdfDocIdText}>
                    DOC ID: {file.pdfData.docId}
                  </Text>
                  <Text style={{ color: '#E5252A', fontSize: 11, fontWeight: '700' }}>
                    PAGE {page.pageNumber} OF {file.pdfData.pages.length}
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

                {(file.pdfData.isSigned || pdfCustomSigned) && (
                  <View style={styles.pdfSigFooter}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#64748B', fontSize: 10, fontWeight: '700' }}>
                        VERIFIED CRYPTOGRAPHIC SIGNATURE
                      </Text>
                      <Text style={styles.pdfSigName}>
                        {pdfCustomSigned ? pdfSignerName : file.pdfData.signerName}
                      </Text>
                      <Text style={{ color: '#94A3B8', fontSize: 10 }}>
                        SHA-256: {file.pdfData.signatureHash || '9c42e81b...77a1f09d'}
                      </Text>
                    </View>
                    <View style={[styles.validSealBadge, styles.rowCenter]}>
                      <Feather name="check-circle" size={12} color="#065F46" />
                      <Text
                        style={{
                          color: '#065F46',
                          fontSize: 11,
                          fontWeight: '800',
                          marginLeft: 4,
                        }}
                      >
                        SEALED
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            );
          })()}
        </View>
      )}

      {/* =====================================================================
          4. MS POWERPOINT ENGINE (.PPTX / .PPT / .KEY)
      ===================================================================== */}
      {file.category === 'pptx' && file.pptxData && (
        <View style={styles.sectionStack}>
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
                        <Feather name="chevron-left" size={15} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          setActiveSlideIdx((i) =>
                            Math.min(file.pptxData!.length - 1, i + 1)
                          )
                        }
                        style={[styles.pptNavBtn, { marginLeft: 8 }]}
                      >
                        <Feather name="chevron-right" size={15} color="#FFFFFF" />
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
          5. CANVA & VECTOR ARTBOARD ENGINE (.CANVA / .SVG / .FIG)
      ===================================================================== */}
      {file.category === 'canva' && file.canvaData && (
        <View style={styles.sectionStack}>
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
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text
              style={{
                color: theme.text,
                fontWeight: '700',
                fontSize: 12,
                marginBottom: 8,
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
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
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
          6. ZIP ARCHIVES & CODE ENGINE (.ZIP / .JSON / .MD / .XML)
      ===================================================================== */}
      {(file.category === 'archive' || file.category === 'code') &&
        file.codeData && (
          <View style={styles.sectionStack}>
            {file.codeData.archiveEntries &&
              file.codeData.archiveEntries.length > 0 && (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                >
                  <View style={[styles.rowBetween, { marginBottom: 8 }]}>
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

      {/* =====================================================================
          7. UNIVERSAL BINARY & HEX INSPECTOR
      ===================================================================== */}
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
  sectionStack: {
    gap: 14,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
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
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  docHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
    marginRight: 6,
    marginTop: 2,
  },
  latencySubtext: {
    color: '#34D399',
    fontSize: 11,
    marginTop: 2,
  },
  exportPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 5,
  },
  exportPdfBtnText: {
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
  pdfDocIdText: {
    color: '#64748B',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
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
});
