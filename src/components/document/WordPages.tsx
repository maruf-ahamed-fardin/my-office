import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { WordDocumentData } from '../../core/file-types';
import { FlowBlock, Paginator, splitText } from './Paginator';
import { PAPER, PageStage } from './PageStage';

/* Word "Print Layout": A4 pages with generous margins, clear typographic scale,
   clean tables, and crisp headers/footers like Word Online / Google Docs in a browser. */

const M = { top: 68, bottom: 68, side: 62 };
const CONTENT_W = PAPER.A4.width - M.side * 2;
const CONTENT_H = PAPER.A4.height - M.top - M.bottom;

const INK = '#111827';
const BODY = '#1F2937';
const MUTED = '#6B7280';
const HEADING = '#1E3A8A';
const ACCENT = '#2563EB';

const s = {
  body: { fontSize: 12, lineHeight: 18.5, color: BODY } as const,
  h1: { fontSize: 16.5, lineHeight: 22, fontWeight: '700', color: HEADING } as const,
  h2: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: HEADING } as const,
  h3: { fontSize: 12.5, lineHeight: 17.5, fontWeight: '700', color: INK } as const,
};

function buildBlocks(doc: WordDocumentData): FlowBlock[] {
  const blocks: FlowBlock[] = [];

  blocks.push({
    key: 'title',
    node: (
      <View style={{ paddingBottom: 16 }}>
        {doc.confidentiality ? (
          <Text style={{ fontSize: 9, fontWeight: '700', letterSpacing: 1, color: ACCENT, marginBottom: 8 }}>
            {doc.confidentiality.toUpperCase()}
          </Text>
        ) : null}
        <Text style={{ fontSize: 23, lineHeight: 29, fontWeight: '800', color: INK, letterSpacing: -0.4 }}>
          {doc.title}
        </Text>
        {doc.author ? (
          <Text style={{ fontSize: 11, lineHeight: 15, color: MUTED, marginTop: 6 }}>{doc.author}</Text>
        ) : null}
        <View style={{ height: 1.5, backgroundColor: '#E5E7EB', marginTop: 14 }} />
      </View>
    ),
  });

  doc.sections.forEach((sec) => {
    if (sec.heading) {
      const style = sec.level === 3 ? s.h3 : sec.level === 2 ? s.h2 : s.h1;
      blocks.push({
        key: `${sec.id}-h`,
        keepWithNext: true,
        node: (
          <View style={{ paddingTop: sec.level === 1 || !sec.level ? 14 : 10, paddingBottom: 6 }}>
            <Text style={style}>{sec.heading}</Text>
          </View>
        ),
      });
    }

    sec.paragraphs.forEach((p, pi) => {
      splitText(p).forEach((chunk, ci) => {
        blocks.push({
          key: `${sec.id}-p${pi}-${ci}`,
          node: (
            <View style={{ paddingBottom: 8 }}>
              <Text style={s.body}>{chunk}</Text>
            </View>
          ),
        });
      });
    });

    if (sec.callout) {
      blocks.push({
        key: `${sec.id}-callout`,
        node: (
          <View style={{ paddingVertical: 8 }}>
            <View
              style={{
                borderLeftWidth: 3,
                borderLeftColor: ACCENT,
                backgroundColor: '#F3F6FC',
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderRadius: 4,
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: HEADING, marginBottom: 3 }}>
                {sec.callout.title}
              </Text>
              <Text style={{ fontSize: 11, lineHeight: 16, color: BODY }}>{sec.callout.body}</Text>
            </View>
          </View>
        ),
      });
    }

    if (sec.table && sec.table.headers.length) {
      const { headers, rows } = sec.table;
      const CHUNK = 10;
      const chunks = rows.length ? Math.ceil(rows.length / CHUNK) : 1;
      for (let c = 0; c < chunks; c++) {
        const slice = rows.slice(c * CHUNK, (c + 1) * CHUNK);
        blocks.push({
          key: `${sec.id}-t${c}`,
          node: (
            <View style={{ paddingVertical: 8 }}>
              <View style={{ borderWidth: 0.75, borderColor: '#CBD5E1', borderRadius: 2, overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row', backgroundColor: '#F1F5F9' }}>
                  {headers.map((h, hi) => (
                    <Text
                      key={hi}
                      style={{
                        flex: 1,
                        fontSize: 9.5,
                        fontWeight: '700',
                        color: INK,
                        paddingVertical: 6,
                        paddingHorizontal: 7,
                      }}
                    >
                      {h}
                    </Text>
                  ))}
                </View>
                {slice.map((row, ri) => (
                  <View
                    key={ri}
                    style={{
                      flexDirection: 'row',
                      backgroundColor: ri % 2 ? '#FAFAFA' : '#FFFFFF',
                      borderTopWidth: 0.75,
                      borderTopColor: '#E2E8F0',
                    }}
                  >
                    {headers.map((_, ci) => (
                      <Text
                        key={ci}
                        style={{ flex: 1, fontSize: 9.5, lineHeight: 13.5, color: BODY, paddingVertical: 5, paddingHorizontal: 7 }}
                      >
                        {row[ci] ?? ''}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            </View>
          ),
        });
      }
    }
  });

  return blocks;
}

interface WordPagesProps {
  doc: WordDocumentData;
  fileName: string;
  tools?: React.ReactNode;
}

export const WordPages: React.FC<WordPagesProps> = ({ doc, fileName, tools }) => {
  const blocks = useMemo(() => buildBlocks(doc), [doc]);
  const layoutKey = useMemo(() => JSON.stringify(doc).length + ':' + blocks.map((b) => b.key).join('|'), [doc, blocks]);
  const runningTitle = doc.title || fileName;

  return (
    <Paginator blocks={blocks} contentWidth={CONTENT_W} contentHeight={CONTENT_H} layoutKey={layoutKey}>
      {(pages) => (
        <PageStage
          pageWidth={PAPER.A4.width}
          pageHeight={PAPER.A4.height}
          pageCount={pages.length}
          caption="A4 · Print layout"
          tools={tools}
          renderPage={(i) => (
            <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
              {/* Running header */}
              <View
                style={{
                  position: 'absolute',
                  top: 30,
                  left: M.side,
                  right: M.side,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <Text numberOfLines={1} style={{ flex: 1, fontSize: 8.5, color: '#9CA3AF' }}>
                  {i > 0 ? runningTitle : ''}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 8.5, color: '#9CA3AF' }}>
                  {doc.confidentiality || ''}
                </Text>
              </View>

              {/* Body */}
              <View style={{ position: 'absolute', top: M.top, left: M.side, width: CONTENT_W, height: CONTENT_H }}>
                {pages[i].map((b) => (
                  <View key={b.key}>{b.node}</View>
                ))}
              </View>

              {/* Footer */}
              <View style={{ position: 'absolute', bottom: 28, left: 0, right: 0, alignItems: 'center' }}>
                <Text style={{ fontSize: 8.5, color: '#9CA3AF' }}>
                  Page {i + 1} of {pages.length}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </Paginator>
  );
};
