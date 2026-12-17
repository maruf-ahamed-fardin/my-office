import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { UniversalFileItem } from '../../core/file-types';
import { recalculateSheetFormulas } from '../../core/formula-engine';
import { AppThemeColors, MONO_FONT, RADIUS, SPACE } from '../../theme/theme';
import { ArtboardView } from '../document/ArtboardView';
import { StageToggle } from '../document/PageStage';
import { SlideDeck } from '../document/SlideDeck';
import { viewerStyles } from './viewerShared';

import { fontWeightStyle } from '../../theme/theme';
/* ============================================================================
   1. EXCEL SPREADSHEET ENGINE
============================================================================ */
interface SheetEngineProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  isEditing: boolean;
  isCompact: boolean;
  isMobile: boolean;
  activeSheetIdx: number;
  onChangeSheetIdx: (i: number) => void;
  onUpdateExcel: (
    updater: (
      sheets: NonNullable<UniversalFileItem['excelData']>
    ) => NonNullable<UniversalFileItem['excelData']>
  ) => void;
  onShowToast: (msg: string) => void;
}

export const SheetEngineView: React.FC<SheetEngineProps> = ({
  file,
  theme,
  isEditing,
  isCompact,
  isMobile,
  activeSheetIdx,
  onChangeSheetIdx,
  onUpdateExcel,
  onShowToast,
}) => {
  const [selectedCellCoord, setSelectedCellCoord] = useState('0-0');
  const [excelSearch, setExcelSearch] = useState('');

  if (!file.excelData) return null;

  const sheetIdx = Math.min(activeSheetIdx, file.excelData.length - 1);
  const sheet = file.excelData[sheetIdx] || file.excelData[0];
  const [rIdxStr, cIdxStr] = selectedCellCoord.split('-');
  const rIdx = parseInt(rIdxStr, 10) || 0;
  const cIdx = parseInt(cIdxStr, 10) || 0;
  const cellAddr = `${String.fromCharCode(65 + cIdx)}${rIdx + 2}`;
  const currentCellVal = String(sheet.rows?.[rIdx]?.[cIdx] ?? '');
  const currentFormulaOrVal =
    sheet.formulas?.[selectedCellCoord] || currentCellVal;

  const handleCellChange = (rowI: number, colI: number, newVal: string) => {
    const coordKey = `${rowI}-${colI}`;
    onUpdateExcel((sheets) =>
      sheets.map((s, sIdx) => {
        if (sIdx !== sheetIdx) return s;
        const nextRows = s.rows.map((r, rr) =>
          rr === rowI ? r.map((c, cc) => (cc === colI ? newVal : c)) : r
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

  const quickFormulas = [
    { label: 'SUM', expr: `=SUM(${String.fromCharCode(65 + cIdx)}2:${String.fromCharCode(65 + cIdx)}${sheet.rows.length})` },
    { label: 'AVG', expr: `=AVERAGE(${String.fromCharCode(65 + cIdx)}2:${String.fromCharCode(65 + cIdx)}${sheet.rows.length})` },
    { label: 'MAX', expr: `=MAX(${String.fromCharCode(65 + cIdx)}2:${String.fromCharCode(65 + cIdx)}${sheet.rows.length})` },
    { label: 'MIN', expr: `=MIN(${String.fromCharCode(65 + cIdx)}2:${String.fromCharCode(65 + cIdx)}${sheet.rows.length})` },
  ];

  return (
    <View style={viewerStyles.engineStack}>
      {/* KPI Metrics Grid */}
      {sheet.summaryMetrics && sheet.summaryMetrics.length > 0 && (
        <View style={sheetStyles.kpiGrid}>
          {sheet.summaryMetrics.map((m, i) => (
            <View
              key={i}
              style={[
                sheetStyles.kpiCard,
                {
                  flexBasis: isMobile ? '44%' : '22%',
                  minWidth: isCompact ? 130 : 152,
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              {isEditing ? (
                <View style={{ gap: 6 }}>
                  <TextInput
                    value={m.label}
                    onChangeText={(txt) =>
                      onUpdateExcel((sheets) =>
                        sheets.map((s, sIdx) =>
                          sIdx === sheetIdx && s.summaryMetrics
                            ? {
                                ...s,
                                summaryMetrics: s.summaryMetrics.map((sm, mI) =>
                                  mI === i ? { ...sm, label: txt } : sm
                                ),
                              }
                            : s
                        )
                      )
                    }
                    style={[
                      viewerStyles.inputSm,
                      { color: theme.muted, borderColor: theme.border },
                    ]}
                  />
                  <TextInput
                    value={m.value}
                    onChangeText={(txt) =>
                      onUpdateExcel((sheets) =>
                        sheets.map((s, sIdx) =>
                          sIdx === sheetIdx && s.summaryMetrics
                            ? {
                                ...s,
                                summaryMetrics: s.summaryMetrics.map((sm, mI) =>
                                  mI === i ? { ...sm, value: txt } : sm
                                ),
                              }
                            : s
                        )
                      )
                    }
                    style={[
                      viewerStyles.inputSm,
                      {
                        color: theme.text,
                        borderColor: theme.border,
                        ...fontWeightStyle('700'),
                      },
                    ]}
                  />
                </View>
              ) : (
                <>
                  <Text style={{ fontSize: 12, color: theme.muted }}>
                    {m.label}
                  </Text>
                  <Text
                    style={{
                      fontSize: 18,
                      ...fontWeightStyle('700'),
                      color: theme.text,
                      marginTop: 2,
                    }}
                  >
                    {m.value}
                  </Text>
                  {m.delta ? (
                    <Text
                      style={{
                        fontSize: 11.5,
                        ...fontWeightStyle('600'),
                        color: theme.accentText,
                        marginTop: 2,
                      }}
                    >
                      {m.delta}
                    </Text>
                  ) : null}
                </>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Formula Bar & Filter Controls */}
      <View
        style={[
          viewerStyles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={viewerStyles.rowCenterGap}>
          <View
            style={{
              paddingHorizontal: 9,
              paddingVertical: 6,
              borderRadius: RADIUS.sm,
              backgroundColor: theme.accentSoft,
            }}
          >
            <Text
              style={[viewerStyles.monoLabel, { color: theme.accentText }]}
            >
              {cellAddr} · fx
            </Text>
          </View>
          <TextInput
            value={currentFormulaOrVal}
            onChangeText={(txt) => handleCellChange(rIdx, cIdx, txt)}
            placeholder="Value or formula (=SUM(B2:B5))..."
            placeholderTextColor={theme.muted}
            style={[
              viewerStyles.inputSm,
              {
                flex: 1,
                fontFamily: MONO_FONT,
                color: theme.text,
                backgroundColor: theme.bg,
                borderColor: theme.border,
              },
            ]}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={viewerStyles.rowCenterGap}
        >
          {quickFormulas.map((fx) => (
            <TouchableOpacity
              key={fx.label}
              onPress={() => {
                handleCellChange(rIdx, cIdx, fx.expr);
                onShowToast(`Applied ${fx.label} to ${cellAddr}`);
              }}
              style={[
                viewerStyles.pillBtn,
                {
                  paddingVertical: 5,
                  backgroundColor: theme.cardAlt,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[viewerStyles.monoLabel, { color: theme.text }]}>
                ={fx.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={viewerStyles.rowWrap}>
          <View
            style={[
              viewerStyles.rowCenter,
              {
                flex: 1,
                minWidth: 160,
                backgroundColor: theme.bg,
                borderColor: theme.border,
                borderWidth: 1,
                borderRadius: RADIUS.sm,
                paddingHorizontal: 10,
                height: 36,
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
              style={{ flex: 1, color: theme.text, fontSize: 13 }}
            />
          </View>

          <TouchableOpacity
            onPress={() => {
              onUpdateExcel((sheets) =>
                sheets.map((s, sIdx) =>
                  sIdx === sheetIdx
                    ? {
                        ...s,
                        rows: [
                          ...s.rows,
                          s.columns.map((_, colI) =>
                            colI === 0 ? `Item ${s.rows.length + 1}` : '0'
                          ),
                        ],
                      }
                    : s
                )
              );
              setSelectedCellCoord(`${sheet.rows.length}-0`);
              onShowToast('Added row');
            }}
            style={[
              viewerStyles.pillBtn,
              { backgroundColor: theme.cardAlt, borderColor: theme.border },
            ]}
          >
            <Feather name="plus" size={12} color={theme.text} />
            <Text style={[viewerStyles.pillBtnText, { color: theme.text }]}>
              Row
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              onUpdateExcel((sheets) =>
                sheets.map((s, sIdx) =>
                  sIdx === sheetIdx
                    ? {
                        ...s,
                        columns: [...s.columns, `Col ${s.columns.length + 1}`],
                        rows: s.rows.map((r) => [...r, '—']),
                      }
                    : s
                )
              );
              onShowToast('Added column');
            }}
            style={[
              viewerStyles.pillBtn,
              { backgroundColor: theme.cardAlt, borderColor: theme.border },
            ]}
          >
            <Feather name="plus" size={12} color={theme.text} />
            <Text style={[viewerStyles.pillBtnText, { color: theme.text }]}>
              Column
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2D Spreadsheet Grid */}
      <View
        style={{
          borderWidth: 1,
          borderRadius: RADIUS.lg,
          overflow: 'hidden',
          backgroundColor: theme.card,
          borderColor: isEditing ? theme.accent : theme.border,
        }}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            <View
              style={[
                sheetStyles.headerRow,
                {
                  backgroundColor: theme.cardAlt,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <View
                style={[
                  sheetStyles.indexCell,
                  { borderRightColor: theme.border },
                ]}
              >
                <Text style={[sheetStyles.headerText, { color: theme.muted }]}>
                  #
                </Text>
              </View>
              {sheet.columns.map((col, colIndex) => (
                <View
                  key={colIndex}
                  style={[
                    sheetStyles.cell,
                    { borderRightColor: theme.border },
                  ]}
                >
                  {isEditing ? (
                    <TextInput
                      value={col}
                      onChangeText={(txt) =>
                        onUpdateExcel((sheets) =>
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
                        sheetStyles.headerText,
                        { color: theme.text, padding: 0 },
                      ]}
                    />
                  ) : (
                    <Text
                      numberOfLines={1}
                      style={[sheetStyles.headerText, { color: theme.text }]}
                    >
                      {String.fromCharCode(65 + colIndex)} · {col}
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
                    sheetStyles.dataRow,
                    {
                      borderTopColor: theme.border,
                      backgroundColor: isTotal ? theme.cardAlt : theme.card,
                    },
                  ]}
                >
                  <View
                    style={[
                      sheetStyles.indexCell,
                      { borderRightColor: theme.border },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: MONO_FONT,
                        fontSize: 11,
                        color: theme.muted,
                      }}
                    >
                      {rowIndex + 2}
                    </Text>
                  </View>
                  {row.map((val, colIndex) => {
                    const coord = `${rowIndex}-${colIndex}`;
                    const isSelected = selectedCellCoord === coord;
                    return (
                      <TouchableOpacity
                        key={colIndex}
                        activeOpacity={0.85}
                        onPress={() => setSelectedCellCoord(coord)}
                        style={[
                          sheetStyles.cell,
                          {
                            borderRightColor: theme.border,
                            backgroundColor: isSelected
                              ? theme.accentSoft
                              : 'transparent',
                          },
                        ]}
                      >
                        {isEditing ? (
                          <TextInput
                            value={String(val)}
                            onFocus={() => setSelectedCellCoord(coord)}
                            onChangeText={(txt) =>
                              handleCellChange(rowIndex, colIndex, txt)
                            }
                            style={{
                              color: theme.text,
                              fontSize: 13,
                              fontWeight: isTotal ? '700' : '400',
                              padding: 0,
                            }}
                          />
                        ) : (
                          <Text
                            numberOfLines={1}
                            style={{
                              color: isTotal ? theme.text : theme.subtext,
                              fontSize: 13,
                              fontWeight: isTotal ? '700' : '400',
                            }}
                          >
                            {String(val)}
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

      {/* Sheet Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={viewerStyles.stripScroll}
      >
        {file.excelData.map((s, idx) => {
          const active = sheetIdx === idx;
          return (
            <TouchableOpacity
              key={`${s.name}-${idx}`}
              onPress={() => {
                onChangeSheetIdx(idx);
                setSelectedCellCoord('0-0');
              }}
              style={[
                viewerStyles.pillBtn,
                {
                  backgroundColor: active ? theme.primaryBg : theme.card,
                  borderColor: active ? theme.primaryBg : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  viewerStyles.pillBtnText,
                  { color: active ? theme.primaryText : theme.subtext },
                ]}
              >
                {s.name}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => {
            const nextIdx = file.excelData!.length;
            onUpdateExcel((sheets) => [
              ...sheets,
              {
                name: `Sheet ${nextIdx + 1}`,
                columns: ['Item', 'Q1', 'Q2', 'Status'],
                rows: [
                  ['Revenue', '$120K', '$145K', 'Active'],
                  ['Margin', '28%', '32%', 'Verified'],
                ],
              },
            ]);
            onChangeSheetIdx(nextIdx);
            setSelectedCellCoord('0-0');
            onShowToast(`Added Sheet ${nextIdx + 1}`);
          }}
          style={[
            viewerStyles.pillBtn,
            { backgroundColor: theme.cardAlt, borderColor: theme.border },
          ]}
        >
          <Feather name="plus" size={12} color={theme.accent} />
          <Text style={[viewerStyles.pillBtnText, { color: theme.accentText }]}>
            New Sheet
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

/* ============================================================================
   2. POWERPOINT PRESENTATION ENGINE
============================================================================ */
interface PptxEngineProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  isEditing: boolean;
  isCompact: boolean;
  hasOriginal: boolean;
  activeSlideIdx: number;
  onChangeSlideIdx: (i: number) => void;
  onOpenOriginal: () => void;
  onUpdatePptx: (
    updater: (
      slides: NonNullable<UniversalFileItem['pptxData']>
    ) => NonNullable<UniversalFileItem['pptxData']>
  ) => void;
  onRequestEdit: () => void;
  onShowToast: (msg: string) => void;
}

export const PptxEngineView: React.FC<PptxEngineProps> = ({
  file,
  theme,
  isEditing,
  isCompact,
  hasOriginal,
  activeSlideIdx,
  onChangeSlideIdx,
  onOpenOriginal,
  onUpdatePptx,
  onRequestEdit,
  onShowToast,
}) => {
  const [showNotes, setShowNotes] = useState(true);
  if (!file.pptxData) return null;

  const slideIdx = Math.min(activeSlideIdx, file.pptxData.length - 1);
  const slide = file.pptxData[slideIdx] || file.pptxData[0];

  const updateSlide = (patch: Partial<typeof slide>) => {
    onUpdatePptx((slides) =>
      slides.map((s, i) => (i === slideIdx ? { ...s, ...patch } : s))
    );
  };

  return (
    <View style={viewerStyles.engineStack}>
      {!isEditing ? (
        <SlideDeck
          slides={file.pptxData}
          showNotes={showNotes}
          onActiveChange={onChangeSlideIdx}
          tools={
            <>
              <StageToggle
                icon="message-square"
                label="Notes"
                active={showNotes}
                onPress={() => setShowNotes((v) => !v)}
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
            viewerStyles.card,
            {
              backgroundColor: theme.card,
              borderColor: theme.accent,
              padding: isCompact ? 14 : 20,
              gap: 12,
            },
          ]}
        >
          <View style={viewerStyles.rowBetween}>
            <TextInput
              value={slide.kicker}
              onChangeText={(txt) => updateSlide({ kicker: txt })}
              placeholder="Slide kicker..."
              placeholderTextColor={theme.muted}
              style={[
                viewerStyles.inputSm,
                {
                  flex: 1,
                  color: theme.muted,
                  borderColor: theme.border,
                  backgroundColor: theme.cardAlt,
                },
              ]}
            />
            <Text style={[viewerStyles.monoLabel, { color: theme.muted }]}>
              {slide.slideNumber} / {file.pptxData.length}
            </Text>
          </View>

          <View>
            <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
              Slide Headline & Subtitle
            </Text>
            <TextInput
              value={slide.title}
              onChangeText={(txt) => updateSlide({ title: txt })}
              placeholder="Slide Title..."
              placeholderTextColor={theme.muted}
              style={[
                viewerStyles.input,
                {
                  color: theme.text,
                  borderColor: theme.border,
                  backgroundColor: theme.cardAlt,
                  ...fontWeightStyle('700'),
                  fontSize: 16,
                  marginBottom: 8,
                },
              ]}
            />
            <TextInput
              value={slide.subtitle}
              onChangeText={(txt) => updateSlide({ subtitle: txt })}
              placeholder="Subtitle..."
              placeholderTextColor={theme.muted}
              style={[
                viewerStyles.inputSm,
                {
                  color: theme.subtext,
                  borderColor: theme.border,
                  backgroundColor: theme.cardAlt,
                },
              ]}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
              Bullet Points
            </Text>
            {slide.bullets.map((b, bIdx) => (
              <View key={bIdx} style={viewerStyles.rowCenterGap}>
                <TextInput
                  value={b}
                  onChangeText={(txt) =>
                    updateSlide({
                      bullets: slide.bullets.map((item, i) =>
                        i === bIdx ? txt : item
                      ),
                    })
                  }
                  style={[
                    viewerStyles.inputSm,
                    {
                      flex: 1,
                      color: theme.text,
                      borderColor: theme.border,
                      backgroundColor: theme.cardAlt,
                    },
                  ]}
                />
                {slide.bullets.length > 1 && (
                  <TouchableOpacity
                    onPress={() =>
                      updateSlide({
                        bullets: slide.bullets.filter((_, i) => i !== bIdx),
                      })
                    }
                    style={viewerStyles.deleteIconBtn}
                  >
                    <Feather name="trash-2" size={14} color={theme.danger} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
            <TouchableOpacity
              onPress={() =>
                updateSlide({ bullets: [...slide.bullets, 'New key point'] })
              }
              style={[
                viewerStyles.addInlineBtn,
                { borderColor: theme.border, backgroundColor: theme.cardAlt },
              ]}
            >
              <Feather name="plus" size={13} color={theme.accent} />
              <Text
                style={[
                  viewerStyles.addInlineBtnText,
                  { color: theme.accentText },
                ]}
              >
                Add Bullet Point
              </Text>
            </TouchableOpacity>
          </View>

          <View>
            <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
              Metric Badge & Speaker Notes
            </Text>
            <TextInput
              value={slide.metricBadge}
              onChangeText={(txt) => updateSlide({ metricBadge: txt })}
              placeholder="KPI badge label..."
              placeholderTextColor={theme.muted}
              style={[
                viewerStyles.inputSm,
                {
                  color: theme.text,
                  borderColor: theme.border,
                  backgroundColor: theme.cardAlt,
                  marginBottom: 8,
                },
              ]}
            />
            <TextInput
              multiline
              value={slide.speakerNotes}
              onChangeText={(txt) => updateSlide({ speakerNotes: txt })}
              placeholder="Presenter notes..."
              placeholderTextColor={theme.muted}
              style={[
                viewerStyles.inputMultiline,
                {
                  color: theme.subtext,
                  borderColor: theme.border,
                  backgroundColor: theme.cardAlt,
                },
              ]}
            />
          </View>
        </View>
      )}

      {/* Slide Thumbnails Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={viewerStyles.stripScroll}
      >
        {file.pptxData.map((s, idx) => {
          const active = slideIdx === idx;
          return (
            <TouchableOpacity
              key={`${s.slideNumber}-${idx}`}
              onPress={() => onChangeSlideIdx(idx)}
              style={[
                viewerStyles.thumbCard,
                {
                  backgroundColor: active ? theme.accentSoft : theme.card,
                  borderColor: active ? theme.accent : theme.border,
                },
              ]}
            >
              <View style={viewerStyles.rowBetween}>
                <Text
                  style={{
                    color: active ? theme.accentText : theme.muted,
                    fontSize: 12,
                    ...fontWeightStyle('700'),
                  }}
                >
                  Slide {idx + 1}
                </Text>
                {isEditing && file.pptxData!.length > 1 && (
                  <TouchableOpacity
                    onPress={() => {
                      onUpdatePptx((slides) =>
                        slides
                          .filter((_, i) => i !== idx)
                          .map((sl, i) => ({ ...sl, slideNumber: i + 1 }))
                      );
                      onChangeSlideIdx(Math.max(0, idx - 1));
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
                {s.title}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => {
            const nextNum = file.pptxData!.length + 1;
            onUpdatePptx((slides) => [
              ...slides,
              {
                slideNumber: nextNum,
                layout: 'metrics',
                kicker: `SLIDE 0${nextNum}`,
                title: `New Slide ${nextNum}`,
                subtitle: 'Key highlights and action items',
                bullets: ['Key milestone verified', 'Updated metrics included'],
                metricBadge: 'NEW SLIDE',
                speakerNotes: 'Add presenter notes...',
                accentGradient: '',
              },
            ]);
            onChangeSlideIdx(nextNum - 1);
            onRequestEdit();
            onShowToast(`Added Slide ${nextNum}`);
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
            New Slide
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

/* ============================================================================
   3. DESIGN ARTBOARD ENGINE
============================================================================ */
interface CanvaEngineProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  isEditing: boolean;
  onUpdateCanva: (
    updater: (
      c: NonNullable<UniversalFileItem['canvaData']>
    ) => NonNullable<UniversalFileItem['canvaData']>
  ) => void;
  onShowToast: (msg: string) => void;
}

export const CanvaEngineView: React.FC<CanvaEngineProps> = ({
  file,
  theme,
  isEditing,
  onUpdateCanva,
  onShowToast,
}) => {
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});
  if (!file.canvaData) return null;

  return (
    <View style={viewerStyles.engineStack}>
      {!isEditing ? (
        <ArtboardView design={file.canvaData} hiddenLayers={hiddenLayers} />
      ) : (
        <View
          style={[
            viewerStyles.card,
            { backgroundColor: theme.card, borderColor: theme.accent, gap: 10 },
          ]}
        >
          <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
            Artboard Copy & Dimensions
          </Text>
          <TextInput
            value={file.canvaData.dimensions}
            onChangeText={(txt) =>
              onUpdateCanva((c) => ({ ...c, dimensions: txt }))
            }
            placeholder="1080 × 1350"
            style={[
              viewerStyles.inputSm,
              {
                color: theme.subtext,
                borderColor: theme.border,
                backgroundColor: theme.cardAlt,
              },
            ]}
          />
          <TextInput
            value={file.canvaData.headline}
            onChangeText={(txt) =>
              onUpdateCanva((c) => ({ ...c, headline: txt }))
            }
            placeholder="Headline..."
            style={[
              viewerStyles.input,
              {
                color: theme.text,
                borderColor: theme.border,
                backgroundColor: theme.cardAlt,
                ...fontWeightStyle('700'),
              },
            ]}
          />
          <TextInput
            multiline
            value={file.canvaData.subheadline}
            onChangeText={(txt) =>
              onUpdateCanva((c) => ({ ...c, subheadline: txt }))
            }
            placeholder="Subheadline..."
            style={[
              viewerStyles.inputMultiline,
              {
                color: theme.subtext,
                borderColor: theme.border,
                backgroundColor: theme.cardAlt,
              },
            ]}
          />
          <TextInput
            value={file.canvaData.ctaText}
            onChangeText={(txt) =>
              onUpdateCanva((c) => ({ ...c, ctaText: txt }))
            }
            placeholder="CTA Label..."
            style={[
              viewerStyles.inputSm,
              {
                color: theme.text,
                borderColor: theme.border,
                backgroundColor: theme.cardAlt,
              },
            ]}
          />
        </View>
      )}

      {/* Brand Swatches */}
      <View
        style={[
          viewerStyles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
          Color Palette
        </Text>
        <View style={viewerStyles.rowWrap}>
          {file.canvaData.brandColors.map((hex, i) => (
            <TouchableOpacity
              key={`${hex}-${i}`}
              onPress={() => onShowToast(`Color token ${hex}`)}
              style={[
                viewerStyles.pillBtn,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: hex,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              />
              <Text style={[viewerStyles.monoLabel, { color: theme.text }]}>
                {hex}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Layers Inspector */}
      <View
        style={[
          viewerStyles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={viewerStyles.rowBetween}>
          <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
            Layers ({file.canvaData.layers.length})
          </Text>
          <Text style={{ fontSize: 12, color: theme.subtext }}>
            {isEditing ? 'Edit specs' : 'Tap to toggle'}
          </Text>
        </View>
        {file.canvaData.layers.map((layer, lIdx) => {
          const isHidden = Boolean(hiddenLayers[layer.id]);
          return (
            <View
              key={layer.id}
              style={{
                borderWidth: 1,
                borderColor: theme.border,
                backgroundColor: theme.cardAlt,
                borderRadius: RADIUS.sm,
                paddingHorizontal: 11,
                paddingVertical: 8,
                opacity: isHidden ? 0.5 : 1,
              }}
            >
              {isEditing ? (
                <View style={viewerStyles.rowCenterGap}>
                  <TextInput
                    value={layer.name}
                    onChangeText={(txt) =>
                      onUpdateCanva((c) => ({
                        ...c,
                        layers: c.layers.map((l, i) =>
                          i === lIdx ? { ...l, name: txt } : l
                        ),
                      }))
                    }
                    style={[
                      viewerStyles.inputSm,
                      { flex: 1, color: theme.text, borderColor: theme.border },
                    ]}
                  />
                  <TextInput
                    value={layer.detail}
                    onChangeText={(txt) =>
                      onUpdateCanva((c) => ({
                        ...c,
                        layers: c.layers.map((l, i) =>
                          i === lIdx ? { ...l, detail: txt } : l
                        ),
                      }))
                    }
                    style={[
                      viewerStyles.inputSm,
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
                        onUpdateCanva((c) => ({
                          ...c,
                          layers: c.layers.filter((_, i) => i !== lIdx),
                        }))
                      }
                      style={viewerStyles.deleteIconBtn}
                    >
                      <Feather name="trash-2" size={14} color={theme.danger} />
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() =>
                    setHiddenLayers((prev) => ({
                      ...prev,
                      [layer.id]: !prev[layer.id],
                    }))
                  }
                  style={viewerStyles.rowBetween}
                >
                  <View style={[viewerStyles.rowCenterGap, { flex: 1 }]}>
                    <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: layer.colorHex,
                      }}
                    />
                    <Text
                      numberOfLines={1}
                      style={{
                        flex: 1,
                        fontSize: 13.5,
                        ...fontWeightStyle('600'),
                        color: theme.text,
                      }}
                    >
                      {layer.name}
                    </Text>
                  </View>
                  <Feather
                    name={isHidden ? 'eye-off' : 'eye'}
                    size={15}
                    color={theme.subtext}
                  />
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

/* ============================================================================
   4. CODE / ARCHIVE / BINARY ENGINE
============================================================================ */
interface CodeBinaryProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  isEditing: boolean;
  selectedArchivePath: string | null;
  onSelectArchivePath: (path: string | null) => void;
  onUpdateCode: (text: string) => void;
  onUpdateBinary: (hexRows: NonNullable<UniversalFileItem['mediaBinaryData']>['hexRows']) => void;
}

export const CodeBinaryEngineView: React.FC<CodeBinaryProps> = ({
  file,
  theme,
  isEditing,
  selectedArchivePath,
  onSelectArchivePath,
  onUpdateCode,
  onUpdateBinary,
}) => {
  if ((file.category === 'archive' || file.category === 'code') && file.codeData) {
    const activeEntry = file.codeData.archiveEntries?.find(
      (e) => e.path === selectedArchivePath
    );
    const activeText = activeEntry
      ? activeEntry.previewText
      : file.codeData.content;

    return (
      <View style={viewerStyles.engineStack}>
        {file.codeData.archiveEntries &&
          file.codeData.archiveEntries.length > 0 && (
            <View
              style={[
                viewerStyles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
                Archive Entries ({file.codeData.archiveEntries.length})
              </Text>
              {file.codeData.archiveEntries.map((entry) => {
                const selected = selectedArchivePath === entry.path;
                return (
                  <TouchableOpacity
                    key={entry.path}
                    onPress={() =>
                      onSelectArchivePath(selected ? null : entry.path)
                    }
                    style={[
                      viewerStyles.rowBetween,
                      {
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        borderRadius: RADIUS.sm,
                        borderWidth: 1,
                        backgroundColor: selected ? theme.accentSoft : theme.cardAlt,
                        borderColor: selected ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <View style={[viewerStyles.rowCenterGap, { flex: 1 }]}>
                      <Feather
                        name="file-text"
                        size={13}
                        color={selected ? theme.accentText : theme.subtext}
                      />
                      <Text
                        numberOfLines={1}
                        style={{
                          flex: 1,
                          fontFamily: MONO_FONT,
                          fontSize: 12.5,
                          color: theme.text,
                        }}
                      >
                        {entry.path}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontFamily: MONO_FONT,
                        fontSize: 11.5,
                        color: theme.muted,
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
            viewerStyles.card,
            {
              backgroundColor: theme.card,
              borderColor: isEditing ? theme.accent : theme.border,
            },
          ]}
        >
          <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
            {selectedArchivePath || `${file.extension} Source`}
          </Text>
          {isEditing ? (
            <TextInput
              multiline
              value={activeText}
              onChangeText={onUpdateCode}
              style={[
                viewerStyles.inputMultiline,
                {
                  fontFamily: MONO_FONT,
                  fontSize: 12.5,
                  color: theme.text,
                  borderColor: theme.border,
                  backgroundColor: theme.bg,
                  minHeight: 240,
                },
              ]}
            />
          ) : (
            <Text
              selectable
              style={{
                fontFamily: MONO_FONT,
                fontSize: 12.5,
                lineHeight: 19,
                color: theme.text,
              }}
            >
              {activeText}
            </Text>
          )}
        </View>
      </View>
    );
  }

  if ((file.category === 'binary' || file.category === 'media') && file.mediaBinaryData) {
    return (
      <View
        style={[
          viewerStyles.card,
          {
            backgroundColor: theme.card,
            borderColor: isEditing ? theme.accent : theme.border,
          },
        ]}
      >
        <View style={viewerStyles.rowBetween}>
          <Text style={[viewerStyles.fieldLabel, { color: theme.muted }]}>
            Binary Hex Inspector
          </Text>
          <Text style={[viewerStyles.monoLabel, { color: theme.subtext }]}>
            MAGIC: {file.mediaBinaryData.magicBytesHex}
          </Text>
        </View>
        {file.mediaBinaryData.hexRows.map((row, rIdx) =>
          isEditing ? (
            <View key={row.offset} style={viewerStyles.rowCenterGap}>
              <Text
                style={{
                  fontFamily: MONO_FONT,
                  fontSize: 12,
                  color: theme.muted,
                  width: 68,
                }}
              >
                {row.offset}
              </Text>
              <TextInput
                value={row.hex}
                onChangeText={(txt) =>
                  onUpdateBinary(
                    file.mediaBinaryData!.hexRows.map((r, i) =>
                      i === rIdx ? { ...r, hex: txt } : r
                    )
                  )
                }
                style={[
                  viewerStyles.inputSm,
                  {
                    flex: 1,
                    fontFamily: MONO_FONT,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
              />
              <TextInput
                value={row.ascii}
                onChangeText={(txt) =>
                  onUpdateBinary(
                    file.mediaBinaryData!.hexRows.map((r, i) =>
                      i === rIdx ? { ...r, ascii: txt } : r
                    )
                  )
                }
                style={[
                  viewerStyles.inputSm,
                  {
                    width: 100,
                    fontFamily: MONO_FONT,
                    color: theme.subtext,
                    borderColor: theme.border,
                  },
                ]}
              />
            </View>
          ) : (
            <Text
              key={row.offset}
              style={{
                fontFamily: MONO_FONT,
                fontSize: 12.5,
                lineHeight: 19,
                color: theme.text,
              }}
            >
              {row.offset}  {row.hex}  {row.ascii}
            </Text>
          )
        )}
      </View>
    );
  }

  return null;
};

const sheetStyles = StyleSheet.create({
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  headerRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  dataRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  indexCell: {
    width: 40,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRightWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cell: {
    width: 145,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRightWidth: 1,
    justifyContent: 'center',
  },
  headerText: {
    fontSize: 12,
    ...fontWeightStyle('700'),
  },
});
