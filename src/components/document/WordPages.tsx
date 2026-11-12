import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { WordDocumentData } from '../../core/file-types';
import { FlowBlock, Paginator, splitText } from './Paginator';
import { PAPER, PageStage } from './PageStage';

/* Word "Print Layout": A4 pages, 1-inch-ish margins, running header/footer. */

const M = { top: 72, bottom: 72, side: 66 };
const CONTENT_W = PAPER.A4.width - M.side * 2;
const CONTENT_H = PAPER.A4.height - M.top - M.bottom;

const INK = '#1F2328';
const MUTED = '#6B7280';
const HEADING = '#1F3A68';
const ACCENT = '#2B6CF6';

const s = {
  body: { fontSize: 10.5, lineHeight: 16, color: INK } as const,
  h1: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: HEADING } as const,
  h2: { fontSize: 12, lineHeight: 17, fontWeight: '700', color: HEADING } as const,
  h3: { fontSize: 11, lineHeight: 16, fontWeight: '700', color: INK } as const,
};

function buildBlocks(doc: WordDocumentData): FlowBlock[] {
  const blocks: FlowBlock[] = [];

  blocks.push({
    key: 'title',
    node: (
      <View style={{ paddingBottom: 14 }}>
        {doc.confidentiality ? (
          <Text style={{ fontSize: 8, fontWeight: '700', letterSpacing: 1, color: ACCENT, marginBottom: 8 }}>
            {doc.confidentiality.toUpperCase()}
          </Text>
        ) : null}
        <Text style={{ fontSize: 22, lineHeight: 27, fontWeight: '800', color: INK, letterSpacing: -0.4 }}>
          {doc.title}
        </Text>
        {doc.author ? (
          <Text style={{ fontSize: 10, lineHeight: 14, color: MUTED, marginTop: 6 }}>{doc.author}</Text>
        ) : null}
        <View style={{ height: 1.5, backgroundColor: ACCENT, width: 48, marginTop: 12 }} />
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
          <View style={{ paddingTop: sec.level === 1 || !sec.level ? 14 : 10, paddingBottom: 5 }}>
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
            <View style={{ paddingBottom: 7 }}>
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
          <View style={{ paddingVertical: 6 }}>
            <View
              style={{
                borderLeftWidth: 3,
                borderLeftColor: ACCENT,
                backgroundColor: '#F2F6FE',
                paddingVertical: 8,
                paddingHorizontal: 10,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '700', color: HEADING, marginBottom: 3 }}>
                {sec.callout.title}
              </Text>
              <Text style={{ fontSize: 9.5, lineHeight: 14, color: INK }}>{sec.callout.body}</Text>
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
            <View style={{ paddingVertical: 6 }}>
              <View style={{ borderWidth: 0.75, borderColor: '#C7CFDD' }}>
                <View style={{ flexDirection: 'row', backgroundColor: HEADING }}>
                  {headers.map((h, hi) => (
                    <Text
                      key={hi}
                      style={{
                        flex: 1,
                        fontSize: 8.5,
                        fontWeight: '700',
                        color: '#FFFFFF',
                        paddingVertical: 5,
                        paddingHorizontal: 6,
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
                      backgroundColor: ri % 2 ? '#F6F8FB' : '#FFFFFF',
                      borderTopWidth: 0.75,
                      borderTopColor: '#DCE2EC',
                    }}
                  >
                    {headers.map((_, ci) => (
                      <Text
                        key={ci}
                        style={{ flex: 1, fontSize: 8.5, lineHeight: 12, color: INK, paddingVertical: 4, paddingHorizontal: 6 }}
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
}

export const WordPages: React.FC<WordPagesProps> = ({ doc, fileName }) => {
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
          renderPage={(i) => (
            <View style={{ flex: 1 }}>
              {/* Running header */}
              <View
                style={{
                  position: 'absolute',
                  top: 32,
                  left: M.side,
                  right: M.side,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <Text numberOfLines={1} style={{ flex: 1, fontSize: 7.5, color: '#9AA1AE' }}>
                  {i > 0 ? runningTitle : ''}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 7.5, color: '#9AA1AE' }}>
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
              <View style={{ position: 'absolute', bottom: 30, left: 0, right: 0, alignItems: 'center' }}>
                <Text style={{ fontSize: 8, color: '#9AA1AE' }}>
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
