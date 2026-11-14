import React from 'react';
import { Image, Text, View } from 'react-native';
import { PdfDocumentData } from '../../core/file-types';
import { MONO_FONT } from '../../theme/theme';
import { FitBox } from './Paginator';
import { PAPER, PageStage } from './PageStage';

export interface ScanPaperStyle {
  label: string;
  paperBg: string;
  titleColor: string;
  bodyColor: string;
  mutedColor: string;
  accentColor: string;
  highlightBg: string;
}

const M = { top: 54, bottom: 58, side: 54 };
const CONTENT_W = PAPER.A4.width - M.side * 2;
const CONTENT_H = PAPER.A4.height - M.top - M.bottom;

interface PdfPagesProps {
  pdf: PdfDocumentData;
  paper: ScanPaperStyle;
  highlights: boolean;
  onActiveChange?: (i: number) => void;
  tools?: React.ReactNode;
}

export const PdfPages: React.FC<PdfPagesProps> = ({ pdf, paper, highlights, onActiveChange, tools }) => {
  const total = pdf.pages.length;

  const renderPage = (i: number) => {
    const page = pdf.pages[i];
    const isLast = i === total - 1;
    return (
      <View style={{ flex: 1, backgroundColor: paper.paperBg }}>
        {/* Watermark */}
        {pdf.watermark ? (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text
              style={{
                fontSize: 64,
                fontWeight: '900',
                letterSpacing: 6,
                color: paper.accentColor,
                opacity: 0.09,
                transform: [{ rotate: '-35deg' }],
              }}
            >
              {pdf.watermark}
            </Text>
          </View>
        ) : null}

        <View style={{ position: 'absolute', top: M.top, left: M.side }}>
          <FitBox width={CONTENT_W} height={CONTENT_H}>
            {/* Running header */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingBottom: 8,
                marginBottom: 14,
                borderBottomWidth: 0.75,
                borderBottomColor: paper.mutedColor + '55',
              }}
            >
              <Text style={{ fontFamily: MONO_FONT, fontSize: 7.5, color: paper.mutedColor }}>{pdf.docId}</Text>
              <Text style={{ fontSize: 7.5, fontWeight: '700', color: paper.accentColor }}>
                PAGE {i + 1} / {total}
              </Text>
            </View>

            {page.title ? (
              <Text style={{ fontSize: 15, lineHeight: 20, fontWeight: '800', color: paper.titleColor, marginBottom: 12 }}>
                {page.title}
              </Text>
            ) : null}

            {page.scanImageUri ? (
              <Image
                source={{ uri: page.scanImageUri }}
                resizeMode="contain"
                style={{ width: CONTENT_W, height: 380, marginBottom: 14, backgroundColor: paper.mutedColor + '14' }}
              />
            ) : null}

            {page.keyTerms && page.keyTerms.length ? (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  borderWidth: 0.75,
                  borderColor: paper.mutedColor + '55',
                  padding: 10,
                  rowGap: 8,
                  marginBottom: 14,
                }}
              >
                {page.keyTerms.map((kt, k) => (
                  <View key={k} style={{ width: '50%', paddingRight: 8 }}>
                    <Text style={{ fontSize: 6.5, fontWeight: '700', letterSpacing: 0.6, color: paper.mutedColor }}>
                      {kt.label.toUpperCase()}
                    </Text>
                    <Text style={{ fontSize: 9.5, fontWeight: '600', color: paper.titleColor, marginTop: 2 }}>
                      {kt.value}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {page.clauses.map((c, ci) => (
              <View key={ci} style={{ marginBottom: 10 }}>
                {c.heading ? (
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: paper.titleColor, marginBottom: 3 }}>
                    {c.heading}
                  </Text>
                ) : null}
                <Text style={{ fontSize: 9.5, lineHeight: 14.5, color: paper.bodyColor }}>
                  {c.text}
                  {c.highlighted ? (
                    <Text
                      style={{
                        backgroundColor: highlights ? paper.highlightBg : 'transparent',
                        fontWeight: '600',
                        color: paper.titleColor,
                      }}
                    >
                      {c.highlighted}
                    </Text>
                  ) : null}
                </Text>
              </View>
            ))}

            {isLast && pdf.isSigned ? (
              <View style={{ marginTop: 18, alignSelf: 'flex-end', width: 200 }}>
                <Text style={{ fontSize: 18, fontStyle: 'italic', color: paper.titleColor, fontWeight: '500' }}>
                  {pdf.signerName || 'Signed'}
                </Text>
                <View style={{ height: 0.75, backgroundColor: paper.titleColor, marginVertical: 4 }} />
                <Text style={{ fontSize: 7, color: paper.mutedColor }}>Digitally signed</Text>
                {pdf.signatureHash ? (
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 6.5, color: paper.mutedColor, marginTop: 1 }}>
                    {pdf.signatureHash}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </FitBox>
        </View>

        {/* Footer page number */}
        <View style={{ position: 'absolute', bottom: 26, left: 0, right: 0, alignItems: 'center' }}>
          <Text style={{ fontSize: 8, color: paper.mutedColor }}>{i + 1}</Text>
        </View>
      </View>
    );
  };

  return (
    <PageStage
      pageWidth={PAPER.A4.width}
      pageHeight={PAPER.A4.height}
      pageCount={total}
      paperColor={paper.paperBg}
      caption={`A4 · ${paper.label}`}
      renderPage={renderPage}
      onActiveChange={onActiveChange}
      tools={tools}
    />
  );
};
