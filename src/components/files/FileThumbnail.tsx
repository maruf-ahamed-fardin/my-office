import React from 'react';
import { Image, Text, View } from 'react-native';
import { UniversalFileItem } from '../../core/file-types';
import { MONO_FONT, NATIVE_FORMAT_PALETTE } from '../../theme/theme';
import { FormatEmblem } from '../icons/FormatEmblem';
import { SlideCanvas } from '../document/SlideDeck';

/*
 * A real miniature of the file's first page/slide/sheet, drawn at true
 * document size and scaled down — like the thumbnails in Files or Drive.
 */

const PAGE_W = 595;

function WordFirst({ f }: { f: UniversalFileItem }) {
  const d = f.wordData!;
  const sec = d.sections[0];
  return (
    <View style={{ padding: 56 }}>
      {d.confidentiality ? (
        <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1, color: '#2B6CF6' }} numberOfLines={1}>
          {d.confidentiality.toUpperCase()}
        </Text>
      ) : null}
      <Text style={{ fontSize: 30, lineHeight: 36, fontWeight: '800', color: '#1F2328', marginTop: 10 }} numberOfLines={3}>
        {d.title}
      </Text>
      <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 8 }} numberOfLines={1}>
        {d.author}
      </Text>
      <View style={{ height: 2, width: 64, backgroundColor: '#2B6CF6', marginTop: 16, marginBottom: 18 }} />
      {sec?.heading ? (
        <Text style={{ fontSize: 18, fontWeight: '700', color: '#1F3A68', marginBottom: 8 }} numberOfLines={1}>
          {sec.heading}
        </Text>
      ) : null}
      <Text style={{ fontSize: 13.5, lineHeight: 21, color: '#30353D' }} numberOfLines={14}>
        {(sec?.paragraphs || []).join(' ')}
      </Text>
    </View>
  );
}

function PdfFirst({ f }: { f: UniversalFileItem }) {
  const p = f.pdfData!.pages[0];
  if (p?.scanImageUri) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <Image
          source={{ uri: p.scanImageUri }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      </View>
    );
  }
  return (
    <View style={{ padding: 52 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#DDD', paddingBottom: 10, marginBottom: 18 }}>
        <Text style={{ fontSize: 11, color: '#888' }}>{f.pdfData!.docId}</Text>
        <Text style={{ fontSize: 11, fontWeight: '800', color: '#E11D48' }}>PAGE 1</Text>
      </View>
      <Text style={{ fontSize: 24, lineHeight: 30, fontWeight: '900', color: '#111' }} numberOfLines={3}>
        {p?.title}
      </Text>
      {p?.keyTerms?.length ? (
        <View style={{ borderWidth: 1, borderColor: '#DDD', padding: 14, marginTop: 18, flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
          {p.keyTerms.slice(0, 4).map((k, i) => (
            <View key={i} style={{ width: '50%' }}>
              <Text style={{ fontSize: 9, fontWeight: '800', color: '#999' }}>{k.label.toUpperCase()}</Text>
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#222' }} numberOfLines={1}>{k.value}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {(p?.clauses || []).slice(0, 3).map((c, i) => (
        <View key={i} style={{ marginTop: 16 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#111' }} numberOfLines={1}>{c.heading}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: '#333', marginTop: 4 }} numberOfLines={4}>{c.text}</Text>
        </View>
      ))}
    </View>
  );
}

function SheetFirst({ f }: { f: UniversalFileItem }) {
  const s = f.excelData![0];
  const cols = s.columns.slice(0, 5);
  const rows = s.rows.slice(0, 18);
  const cw = (PAGE_W - 40) / cols.length;
  return (
    <View style={{ padding: 20 }}>
      <View style={{ flexDirection: 'row', backgroundColor: '#E8F5EE' }}>
        {cols.map((c, i) => (
          <Text key={i} numberOfLines={1} style={{ width: cw, fontSize: 13, fontWeight: '800', color: '#0B6B45', padding: 8, borderWidth: 0.5, borderColor: '#C9D8CF' }}>
            {c}
          </Text>
        ))}
      </View>
      {rows.map((r, ri) => (
        <View key={ri} style={{ flexDirection: 'row' }}>
          {cols.map((_, ci) => (
            <Text key={ci} numberOfLines={1} style={{ width: cw, fontSize: 12.5, color: '#2A2F36', padding: 8, borderWidth: 0.5, borderColor: '#E1E4E8' }}>
              {String(r[ci] ?? '')}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function DesignFirst({ f }: { f: UniversalFileItem }) {
  const d = f.canvaData!;
  const bg = d.brandColors[0] || '#18181B';
  const accent = d.brandColors[1] || '#2563EB';
  return (
    <View style={{ flex: 1, backgroundColor: bg, padding: 48, justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', width: 420, height: 420, borderRadius: 210, right: -120, top: -100, backgroundColor: accent + '66' }} />
      <Text style={{ fontSize: 54, lineHeight: 58, fontWeight: '900', color: '#FFFFFF' }} numberOfLines={3}>
        {d.headline}
      </Text>
      <View style={{ alignSelf: 'flex-start', marginTop: 24, marginBottom: 80, paddingHorizontal: 26, paddingVertical: 12, borderRadius: 99, backgroundColor: accent }}>
        <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>{d.ctaText}</Text>
      </View>
    </View>
  );
}

function CodeFirst({ f }: { f: UniversalFileItem }) {
  const entries = f.codeData?.archiveEntries || [];
  const lines = (f.codeData?.content || '').split(/\r?\n/).slice(0, 34);
  // Archives list their entries; anything else (even a one-line file) shows its source
  const showEntries = f.category === 'archive' && entries.length > 0;
  return (
    <View style={{ flex: 1, backgroundColor: '#15171C', padding: 28 }}>
      {!showEntries ? (
        lines.map((l, i) => (
          <Text key={i} numberOfLines={1} style={{ fontFamily: MONO_FONT, fontSize: 13, lineHeight: 20, color: i % 5 === 0 ? '#C2A6FF' : '#C9CED8' }}>
            {l || ' '}
          </Text>
        ))
      ) : (
        <>
          {entries.slice(0, 18).map((e, i) => (
            <Text key={i} numberOfLines={1} style={{ fontFamily: MONO_FONT, fontSize: 13, lineHeight: 22, color: e.isDirectory ? '#FCCB52' : '#C9CED8' }}>
              {e.isDirectory ? '▸ ' : '  '}
              {e.path}
            </Text>
          ))}
        </>
      )}
    </View>
  );
}

interface FileThumbnailProps {
  file: UniversalFileItem;
  width: number;
  height: number;
}

// Memoized: each thumbnail draws a full page of text, so only redraw when the file changes
export const FileThumbnail = React.memo(function FileThumbnail({ file, width, height }: FileThumbnailProps) {
  const palette = NATIVE_FORMAT_PALETTE[file.category] || NATIVE_FORMAT_PALETTE.binary;

  // Slides: show the real first slide, letterboxed in the card
  if (file.category === 'pptx' && file.pptxData?.length) {
    const sw = width - 24;
    const scale = sw / 960;
    return (
      <View style={{ width, height, backgroundColor: palette.tintBg, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: sw, height: 540 * scale, overflow: 'hidden', borderRadius: 4, boxShadow: '0px 4px 12px rgba(0,0,0,0.22)' }}>
          <View style={{ width: 960, height: 540, transform: [{ scale }], transformOrigin: 'top left' }}>
            <SlideCanvas slide={file.pptxData[0]} />
          </View>
        </View>
      </View>
    );
  }

  let page: React.ReactNode = null;
  let paper = '#FFFFFF';
  if (file.category === 'word' && file.wordData) page = <WordFirst f={file} />;
  else if (file.category === 'pdf' && file.pdfData?.pages.length) page = <PdfFirst f={file} />;
  else if (file.category === 'excel' && file.excelData?.length) page = <SheetFirst f={file} />;
  else if (file.category === 'canva' && file.canvaData) {
    page = <DesignFirst f={file} />;
    paper = file.canvaData.brandColors[0] || '#18181B';
  } else if ((file.category === 'code' || file.category === 'archive') && file.codeData) {
    page = <CodeFirst f={file} />;
    paper = '#15171C';
  }

  if (!page) {
    return (
      <View style={{ width, height, backgroundColor: palette.tintBg, alignItems: 'center', justifyContent: 'center' }}>
        <FormatEmblem category={file.category} extension={file.extension} size="xl" />
      </View>
    );
  }

  // Paper sheet: top portion of the first page, inset with a soft shadow
  const inset = 14;
  const pw = width - inset * 2;
  const scale = pw / PAGE_W;
  return (
    <View style={{ width, height, backgroundColor: palette.tintBg, overflow: 'hidden' }}>
      <View
        style={{
          position: 'absolute',
          left: inset,
          top: inset,
          width: pw,
          height: height,
          backgroundColor: paper,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
          overflow: 'hidden',
          boxShadow: '0px 4px 14px rgba(0,0,0,0.20)',
        }}
      >
        <View style={{ width: PAGE_W, height: (height / scale) + 40, transform: [{ scale }], transformOrigin: 'top left' }}>
          {page}
        </View>
      </View>
    </View>
  );
});

