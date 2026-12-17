import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { UniversalFileItem } from '../../core/file-types';
import { AppThemeColors, RADIUS, SPACE } from '../../theme/theme';
import { StageToggle } from '../document/PageStage';
import { WordPages } from '../document/WordPages';
import { viewerStyles } from './viewerShared';

import { fontWeightStyle } from '../../theme/theme';
const INK = '#0F172A';
const BODY = '#1E293B';
const MUTED = '#64748B';
const PAPER_BORDER = '#E2E8F0';
const SOFT_SURFACE = '#F8FAFC';
const WORD_BLUE = '#2563EB';
const WORD_BLUE_SOFT = '#EFF6FF';

interface WordEngineViewProps {
  file: UniversalFileItem;
  theme: AppThemeColors;
  isEditing: boolean;
  isCompact: boolean;
  hasOriginal: boolean;
  onOpenOriginal: () => void;
  onUpdateWord: (
    updater: (
      w: NonNullable<UniversalFileItem['wordData']>
    ) => NonNullable<UniversalFileItem['wordData']>
  ) => void;
  onShowToast: (msg: string) => void;
}

export const WordEngineView: React.FC<WordEngineViewProps> = ({
  file,
  theme,
  isEditing,
  isCompact,
  hasOriginal,
  onOpenOriginal,
  onUpdateWord,
}) => {
  const { width } = useWindowDimensions();
  const isWide = width >= 700;
  // On phones default to legible browser-style Reader paper; on tablet/desktop show A4 Pages first
  const [viewMode, setViewMode] = useState<'reader' | 'pages'>(
    isWide ? 'pages' : 'reader'
  );
  const [fontScale, setFontScale] = useState(1);
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    setViewMode(width >= 700 ? 'pages' : 'reader');
    setShowComments(false);
  }, [file.id]);

  const word = file.wordData;
  if (!word) return null;

  const commentCount = word.comments?.length || 0;
  const fs = (base: number) => Math.round(base * fontScale);

  return (
    <View style={viewerStyles.engineStack}>
      {/* Compact Word Ribbon */}
      <View
        style={[
          viewerStyles.card,
          viewerStyles.rowBetween,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
            flexWrap: 'wrap',
            gap: 8,
          },
        ]}
      >
        {/* View Mode Segmented Pills */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: theme.cardAlt,
            borderColor: theme.border,
            borderWidth: 1,
            borderRadius: RADIUS.sm,
            padding: 3,
            gap: 3,
          }}
        >
          {(
            [
              { id: 'reader', label: 'Reader', icon: 'book-open' },
              { id: 'pages', label: 'A4 Pages', icon: 'file-text' },
            ] as const
          ).map((opt) => {
            const active = viewMode === opt.id && !isEditing;
            return (
              <TouchableOpacity
                key={opt.id}
                activeOpacity={0.78}
                onPress={() => setViewMode(opt.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 5.5,
                  borderRadius: RADIUS.xs,
                  backgroundColor: active ? theme.primaryBg : 'transparent',
                }}
              >
                <Feather
                  name={opt.icon}
                  size={12}
                  color={active ? theme.primaryText : theme.subtext}
                />
                <Text
                  style={{
                    fontSize: 12,
                    ...fontWeightStyle('600'),
                    color: active ? theme.primaryText : theme.subtext,
                  }}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Font Zoom & Comments */}
        <View style={viewerStyles.rowCenterGap}>
          {(viewMode === 'reader' || isEditing) && (
            <>
              <TouchableOpacity
                onPress={() =>
                  setFontScale((s) => Math.max(0.85, +(s - 0.1).toFixed(2)))
                }
                style={[
                  viewerStyles.pillBtn,
                  {
                    paddingVertical: 5,
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[viewerStyles.pillBtnText, { color: theme.text }]}>
                  A-
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  setFontScale((s) => Math.min(1.35, +(s + 0.1).toFixed(2)))
                }
                style={[
                  viewerStyles.pillBtn,
                  {
                    paddingVertical: 5,
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[viewerStyles.pillBtnText, { color: theme.text }]}>
                  A+
                </Text>
              </TouchableOpacity>
            </>
          )}

          {commentCount > 0 && (
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => setShowComments((v) => !v)}
              style={[
                viewerStyles.pillBtn,
                {
                  paddingVertical: 5,
                  backgroundColor: showComments
                    ? theme.accentSoft
                    : theme.cardAlt,
                  borderColor: showComments ? theme.accent : theme.border,
                },
              ]}
            >
              <Feather
                name="message-square"
                size={12}
                color={showComments ? theme.accentText : theme.text}
              />
              <Text
                style={[
                  viewerStyles.pillBtnText,
                  { color: showComments ? theme.accentText : theme.text },
                ]}
              >
                {commentCount}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Print Layout (True A4 Pagination) */}
      {!isEditing && viewMode === 'pages' ? (
        <WordPages
          doc={word}
          fileName={file.name}
          tools={
            hasOriginal ? (
              <StageToggle
                icon="monitor"
                label="Original"
                onPress={onOpenOriginal}
              />
            ) : undefined
          }
        />
      ) : (
        /* PC Browser Reader Sheet & Clean Editorial Paper Editor */
        <View
          style={[
            viewerStyles.paperStageWrap,
            { backgroundColor: theme.sunken, borderColor: theme.border },
          ]}
        >
          <View
            style={[
              viewerStyles.paperSheet,
              {
                backgroundColor: '#FFFFFF',
                borderColor: PAPER_BORDER,
                paddingHorizontal: isCompact ? 18 : isWide ? 44 : 24,
                paddingVertical: isCompact ? 20 : isWide ? 40 : 26,
                gap: 16,
              },
            ]}
          >
            {/* Confidentiality Tag + Document Title + Author */}
            <View
              style={{
                borderBottomWidth: 1,
                borderBottomColor: PAPER_BORDER,
                paddingBottom: 16,
                gap: 8,
              }}
            >
              {isEditing ? (
                <>
                  <TextInput
                    value={word.confidentiality || ''}
                    onChangeText={(txt) =>
                      onUpdateWord((w) => ({ ...w, confidentiality: txt }))
                    }
                    placeholder="Document classification badge (optional)..."
                    placeholderTextColor={MUTED}
                    style={[
                      viewerStyles.inputSm,
                      {
                        color: WORD_BLUE,
                        borderColor: PAPER_BORDER,
                        backgroundColor: SOFT_SURFACE,
                        ...fontWeightStyle('700'),
                      },
                    ]}
                  />
                  <TextInput
                    multiline
                    value={word.title}
                    onChangeText={(txt) =>
                      onUpdateWord((w) => ({ ...w, title: txt }))
                    }
                    placeholder="Document title..."
                    placeholderTextColor={MUTED}
                    style={[
                      viewerStyles.input,
                      {
                        color: INK,
                        borderColor: PAPER_BORDER,
                        backgroundColor: SOFT_SURFACE,
                        fontSize: fs(20),
                        ...fontWeightStyle('700'),
                      },
                    ]}
                  />
                  <TextInput
                    value={word.author}
                    onChangeText={(txt) =>
                      onUpdateWord((w) => ({ ...w, author: txt }))
                    }
                    placeholder="Author & department..."
                    placeholderTextColor={MUTED}
                    style={[
                      viewerStyles.inputSm,
                      {
                        color: MUTED,
                        borderColor: PAPER_BORDER,
                        backgroundColor: SOFT_SURFACE,
                      },
                    ]}
                  />
                </>
              ) : (
                <>
                  {word.confidentiality ? (
                    <Text
                      style={{
                        fontSize: 10.5,
                        ...fontWeightStyle('700'),
                        letterSpacing: 1,
                        color: WORD_BLUE,
                      }}
                    >
                      {word.confidentiality.toUpperCase()}
                    </Text>
                  ) : null}
                  <Text
                    style={{
                      fontSize: fs(23),
                      lineHeight: fs(30),
                      ...fontWeightStyle('700'),
                      color: INK,
                      letterSpacing: -0.4,
                    }}
                  >
                    {word.title}
                  </Text>
                  {word.author ? (
                    <Text style={{ fontSize: fs(12.5), color: MUTED }}>
                      {word.author} · {word.wordCount} words ·{' '}
                      {word.pageCount} {word.pageCount === 1 ? 'page' : 'pages'}
                    </Text>
                  ) : null}
                </>
              )}
            </View>

            {/* Sections */}
            {word.sections.map((section, sIdx) => (
              <View key={section.id} style={{ gap: 10 }}>
                {isEditing ? (
                  <View
                    style={[
                      viewerStyles.editSectionBox,
                      {
                        borderColor: PAPER_BORDER,
                        backgroundColor: SOFT_SURFACE,
                      },
                    ]}
                  >
                    <View style={viewerStyles.rowBetween}>
                      <Text
                        style={[
                          viewerStyles.fieldLabel,
                          { color: MUTED, marginBottom: 0 },
                        ]}
                      >
                        Section {sIdx + 1}
                      </Text>
                      {word.sections.length > 1 && (
                        <TouchableOpacity
                          onPress={() =>
                            onUpdateWord((w) => ({
                              ...w,
                              sections: w.sections.filter((_, i) => i !== sIdx),
                            }))
                          }
                        >
                          <Feather
                            name="trash-2"
                            size={14}
                            color={theme.danger}
                          />
                        </TouchableOpacity>
                      )}
                    </View>

                    <TextInput
                      value={section.heading || ''}
                      onChangeText={(txt) =>
                        onUpdateWord((w) => ({
                          ...w,
                          sections: w.sections.map((s, i) =>
                            i === sIdx ? { ...s, heading: txt } : s
                          ),
                        }))
                      }
                      placeholder="Section heading (optional)..."
                      placeholderTextColor={MUTED}
                      style={[
                        viewerStyles.inputSm,
                        {
                          color: '#1E3A8A',
                          borderColor: PAPER_BORDER,
                          backgroundColor: '#FFFFFF',
                          ...fontWeightStyle('700'),
                          fontSize: fs(14.5),
                        },
                      ]}
                    />

                    {section.paragraphs.map((para, pIdx) => (
                      <View key={pIdx} style={viewerStyles.rowCenterGap}>
                        <TextInput
                          multiline
                          value={para}
                          onChangeText={(txt) =>
                            onUpdateWord((w) => ({
                              ...w,
                              sections: w.sections.map((s, i) =>
                                i === sIdx
                                  ? {
                                      ...s,
                                      paragraphs: s.paragraphs.map((pr, pi) =>
                                        pi === pIdx ? txt : pr
                                      ),
                                    }
                                  : s
                              ),
                            }))
                          }
                          placeholder="Paragraph text..."
                          placeholderTextColor={MUTED}
                          style={[
                            viewerStyles.inputMultiline,
                            {
                              flex: 1,
                              color: BODY,
                              borderColor: PAPER_BORDER,
                              backgroundColor: '#FFFFFF',
                              fontSize: fs(13.5),
                            },
                          ]}
                        />
                        {section.paragraphs.length > 1 && (
                          <TouchableOpacity
                            onPress={() =>
                              onUpdateWord((w) => ({
                                ...w,
                                sections: w.sections.map((s, i) =>
                                  i === sIdx
                                    ? {
                                        ...s,
                                        paragraphs: s.paragraphs.filter(
                                          (_, pi) => pi !== pIdx
                                        ),
                                      }
                                    : s
                                ),
                              }))
                            }
                            style={viewerStyles.deleteIconBtn}
                          >
                            <Feather
                              name="trash-2"
                              size={14}
                              color={theme.danger}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}

                    <TouchableOpacity
                      onPress={() =>
                        onUpdateWord((w) => ({
                          ...w,
                          sections: w.sections.map((s, i) =>
                            i === sIdx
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
                        viewerStyles.addInlineBtn,
                        { borderColor: PAPER_BORDER, backgroundColor: '#FFFFFF' },
                      ]}
                    >
                      <Feather name="plus" size={13} color={WORD_BLUE} />
                      <Text
                        style={[
                          viewerStyles.addInlineBtnText,
                          { color: WORD_BLUE },
                        ]}
                      >
                        Add Paragraph
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    {section.heading ? (
                      <Text
                        style={{
                          fontSize:
                            section.level === 1
                              ? fs(18)
                              : section.level === 2
                              ? fs(16)
                              : fs(14.5),
                          lineHeight: fs(23),
                          ...fontWeightStyle('700'),
                          color: '#1E3A8A',
                          marginTop: 4,
                        }}
                      >
                        {section.heading}
                      </Text>
                    ) : null}
                    {section.paragraphs.map((para, pIdx) => (
                      <Text
                        key={pIdx}
                        selectable
                        style={{
                          fontSize: fs(15),
                          lineHeight: fs(24),
                          color: BODY,
                        }}
                      >
                        {para}
                      </Text>
                    ))}
                  </>
                )}

                {/* Callout */}
                {section.callout && (
                  <View
                    style={{
                      backgroundColor: WORD_BLUE_SOFT,
                      borderLeftWidth: 3.5,
                      borderLeftColor: WORD_BLUE,
                      borderRadius: RADIUS.sm,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      gap: 6,
                    }}
                  >
                    {isEditing ? (
                      <>
                        <TextInput
                          value={section.callout.title}
                          onChangeText={(txt) =>
                            onUpdateWord((w) => ({
                              ...w,
                              sections: w.sections.map((s, i) =>
                                i === sIdx && s.callout
                                  ? { ...s, callout: { ...s.callout, title: txt } }
                                  : s
                              ),
                            }))
                          }
                          style={[
                            viewerStyles.inputSm,
                            {
                              color: '#1E3A8A',
                              borderColor: '#BFDBFE',
                              backgroundColor: '#FFFFFF',
                              ...fontWeightStyle('700'),
                            },
                          ]}
                        />
                        <TextInput
                          multiline
                          value={section.callout.body}
                          onChangeText={(txt) =>
                            onUpdateWord((w) => ({
                              ...w,
                              sections: w.sections.map((s, i) =>
                                i === sIdx && s.callout
                                  ? { ...s, callout: { ...s.callout, body: txt } }
                                  : s
                              ),
                            }))
                          }
                          style={[
                            viewerStyles.inputMultiline,
                            {
                              color: BODY,
                              borderColor: '#BFDBFE',
                              backgroundColor: '#FFFFFF',
                            },
                          ]}
                        />
                      </>
                    ) : (
                      <>
                        <Text
                          style={{
                            fontSize: fs(13.5),
                            ...fontWeightStyle('700'),
                            color: '#1E3A8A',
                          }}
                        >
                          {section.callout.title}
                        </Text>
                        <Text
                          style={{
                            fontSize: fs(14),
                            lineHeight: fs(21),
                            color: BODY,
                          }}
                        >
                          {section.callout.body}
                        </Text>
                      </>
                    )}
                  </View>
                )}

                {/* Structured Table */}
                {section.table && (
                  <View style={{ gap: 6 }}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator
                      style={{
                        borderWidth: 1,
                        borderColor: PAPER_BORDER,
                        borderRadius: RADIUS.sm,
                      }}
                    >
                      <View>
                        <View
                          style={{
                            flexDirection: 'row',
                            backgroundColor: SOFT_SURFACE,
                            borderBottomWidth: 1,
                            borderBottomColor: PAPER_BORDER,
                          }}
                        >
                          {section.table.headers.map((hdr, hIdx) => (
                            <View
                              key={hIdx}
                              style={{
                                width: 145,
                                paddingHorizontal: 10,
                                paddingVertical: 8,
                                borderRightWidth:
                                  hIdx < section.table!.headers.length - 1 ? 1 : 0,
                                borderRightColor: PAPER_BORDER,
                              }}
                            >
                              {isEditing ? (
                                <TextInput
                                  value={hdr}
                                  onChangeText={(txt) =>
                                    onUpdateWord((w) => ({
                                      ...w,
                                      sections: w.sections.map((s, i) =>
                                        i === sIdx && s.table
                                          ? {
                                              ...s,
                                              table: {
                                                ...s.table,
                                                headers: s.table.headers.map(
                                                  (h, hi) =>
                                                    hi === hIdx ? txt : h
                                                ),
                                              },
                                            }
                                          : s
                                      ),
                                    }))
                                  }
                                  style={{
                                    color: INK,
                                    ...fontWeightStyle('700'),
                                    fontSize: fs(12.5),
                                    padding: 0,
                                  }}
                                />
                              ) : (
                                <Text
                                  style={{
                                    color: INK,
                                    ...fontWeightStyle('700'),
                                    fontSize: fs(12.5),
                                  }}
                                >
                                  {hdr}
                                </Text>
                              )}
                            </View>
                          ))}
                        </View>

                        {section.table.rows.map((row, rIdx) => (
                          <View
                            key={rIdx}
                            style={{
                              flexDirection: 'row',
                              borderTopWidth: rIdx > 0 ? 1 : 0,
                              borderTopColor: PAPER_BORDER,
                            }}
                          >
                            {row.map((cell, cIdx) => (
                              <View
                                key={cIdx}
                                style={{
                                  width: 145,
                                  paddingHorizontal: 10,
                                  paddingVertical: 8,
                                  borderRightWidth:
                                    cIdx < row.length - 1 ? 1 : 0,
                                  borderRightColor: PAPER_BORDER,
                                }}
                              >
                                {isEditing ? (
                                  <TextInput
                                    value={cell}
                                    onChangeText={(txt) =>
                                      onUpdateWord((w) => ({
                                        ...w,
                                        sections: w.sections.map((s, i) =>
                                          i === sIdx && s.table
                                            ? {
                                                ...s,
                                                table: {
                                                  ...s.table,
                                                  rows: s.table.rows.map(
                                                    (rw, ri) =>
                                                      ri === rIdx
                                                        ? rw.map((cl, ci) =>
                                                            ci === cIdx
                                                              ? txt
                                                              : cl
                                                          )
                                                        : rw
                                                  ),
                                                },
                                              }
                                            : s
                                        ),
                                      }))
                                    }
                                    style={{
                                      color: BODY,
                                      fontSize: fs(12.5),
                                      padding: 0,
                                    }}
                                  />
                                ) : (
                                  <Text
                                    style={{
                                      color: BODY,
                                      fontSize: fs(12.5),
                                    }}
                                  >
                                    {cell}
                                  </Text>
                                )}
                              </View>
                            ))}
                          </View>
                        ))}
                      </View>
                    </ScrollView>

                    {isEditing && (
                      <TouchableOpacity
                        onPress={() =>
                          onUpdateWord((w) => ({
                            ...w,
                            sections: w.sections.map((s, i) =>
                              i === sIdx && s.table
                                ? {
                                    ...s,
                                    table: {
                                      ...s.table,
                                      rows: [
                                        ...s.table.rows,
                                        s.table.headers.map(() => 'New value'),
                                      ],
                                    },
                                  }
                                : s
                            ),
                          }))
                        }
                        style={[
                          viewerStyles.addInlineBtn,
                          { borderColor: PAPER_BORDER, backgroundColor: SOFT_SURFACE },
                        ]}
                      >
                        <Feather name="plus" size={13} color={WORD_BLUE} />
                        <Text
                          style={[
                            viewerStyles.addInlineBtnText,
                            { color: WORD_BLUE },
                          ]}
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
                  onUpdateWord((w) => ({
                    ...w,
                    sections: [
                      ...w.sections,
                      {
                        id: `sec-${Date.now()}`,
                        heading: `${w.sections.length + 1}. New Section`,
                        level: 2,
                        paragraphs: ['Enter section text here...'],
                      },
                    ],
                  }))
                }
                style={[
                  viewerStyles.addInlineBtn,
                  {
                    borderColor: WORD_BLUE,
                    backgroundColor: WORD_BLUE_SOFT,
                  },
                ]}
              >
                <Feather name="plus-circle" size={14} color={WORD_BLUE} />
                <Text
                  style={[viewerStyles.addInlineBtnText, { color: WORD_BLUE }]}
                >
                  Add Document Section
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Review Comments Drawer */}
      {showComments && word.comments && word.comments.length > 0 && (
        <View
          style={[
            viewerStyles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={viewerStyles.rowBetween}>
            <View style={viewerStyles.rowCenterGap}>
              <MaterialCommunityIcons
                name="comment-text-outline"
                size={15}
                color={theme.accent}
              />
              <Text style={[viewerStyles.sectionLabel, { color: theme.text }]}>
                Review Comments ({word.comments.length})
              </Text>
            </View>
            <TouchableOpacity onPress={() => setShowComments(false)}>
              <Feather name="x" size={15} color={theme.muted} />
            </TouchableOpacity>
          </View>
          {word.comments.map((cm, cIdx) => (
            <View
              key={`${cm.author}-${cIdx}`}
              style={{
                backgroundColor: theme.cardAlt,
                borderRadius: RADIUS.sm,
                padding: SPACE.sm,
                gap: 4,
              }}
            >
              <View style={viewerStyles.rowBetween}>
                <Text
                  style={{ fontSize: 12.5, ...fontWeightStyle('700'), color: theme.text }}
                >
                  {cm.author}
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.muted }}>
                  {cm.role ? `${cm.role} · ${cm.time}` : cm.time}
                </Text>
              </View>
              <Text
                style={{ fontSize: 13, lineHeight: 19, color: theme.subtext }}
              >
                {cm.text}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};
