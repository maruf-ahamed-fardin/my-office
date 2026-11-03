import JSZip from 'jszip';
import {
  ArchiveEntryItem,
  CanvaArtboardLayer,
  CanvaDesignData,
  ExcelSheetData,
  PptxSlideData,
  UniversalFileItem,
  WordSection,
  detectFileCategory,
  formatByteSize,
} from './file-types';

export interface PickedDocumentAsset {
  name: string;
  size?: number;
  uri: string;
  mimeType?: string;
}

/**
 * Pure TypeScript XML helpers that run natively inside React Native Hermes (iOS/Android) AND Web
 * without needing browser-only DOMParser.
 */
function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function matchAllTagContents(xml: string, tagName: string): string[] {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  const results: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    results.push(match[1]);
  }
  return results;
}

/**
 * Parses any picked file from expo-document-picker on iOS, Android, or Web
 * into a UniversalFileItem in milliseconds.
 */
export async function parsePickedMobileAsset(
  asset: PickedDocumentAsset
): Promise<UniversalFileItem> {
  const startMs = Date.now();
  const { category, extension } = detectFileCategory(asset.name, asset.mimeType || '');
  const id = `mobile-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const res = await fetch(asset.uri);
  const arrayBuffer = await res.arrayBuffer();
  const byteLength = asset.size || arrayBuffer.byteLength;

  const item: UniversalFileItem = {
    id,
    name: asset.name,
    extension,
    category,
    sizeFormatted: formatByteSize(byteLength),
    sizeBytes: byteLength,
    updatedAt: 'Just now',
    source: 'Device Upload',
    starred: true,
    openLatencyMs: 38,
    subtitle: `${extension} • Local Mobile Stream`,
  };

  try {
    if (category === 'word' && extension === 'DOCX') {
      const wordData = await parseDocxBuffer(asset.name, arrayBuffer);
      item.wordData = wordData;
      item.subtitle = `${wordData.pageCount} pages • ${wordData.wordCount.toLocaleString()} words`;
    } else if (category === 'word') {
      const text = new TextDecoder('utf-8').decode(arrayBuffer);
      const paras = text
        .split(/\r?\n\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 100);
      const words = text.split(/\s+/).filter(Boolean).length;
      item.wordData = {
        title: asset.name,
        author: 'Local Mobile Document',
        wordCount: words,
        pageCount: Math.max(1, Math.ceil(words / 300)),
        confidentiality: 'ON-DEVICE DOCUMENT STREAM',
        sections: [
          {
            id: 'sec-1',
            heading: asset.name,
            level: 1,
            paragraphs: paras.length ? paras : ['(Document loaded cleanly)'],
          },
        ],
      };
      item.subtitle = `${item.wordData.pageCount} pages • ${words} words`;
    } else if (category === 'excel') {
      if (extension === 'CSV' || extension === 'TSV') {
        const text = new TextDecoder('utf-8').decode(arrayBuffer);
        const sheets = parseCsvString(asset.name, text, extension === 'TSV' ? '\t' : ',');
        item.excelData = sheets;
        item.subtitle = `1 sheet • ${sheets[0]?.rows.length || 0} rows`;
      } else {
        const sheets = await parseXlsxBuffer(arrayBuffer);
        item.excelData = sheets;
        const totalRows = sheets.reduce((acc, s) => acc + s.rows.length, 0);
        item.subtitle = `${sheets.length} sheets • ${totalRows.toLocaleString()} rows`;
      }
    } else if (category === 'pdf') {
      item.pdfData = {
        objectUrl: asset.uri,
        docId: `MOB-${Math.floor(1000 + Math.random() * 9000)}`,
        pageCount: Math.max(1, Math.round(byteLength / 60000)),
        isSigned: false,
        pages: [
          {
            pageNumber: 1,
            title: asset.name,
            keyTerms: [
              { label: 'Document Name', value: asset.name },
              { label: 'File Size', value: formatByteSize(byteLength) },
              { label: 'Security Engine', value: 'On-Device PDF Stream + SHA-256 e-Sign' },
            ],
            clauses: [
              {
                heading: '1. Mobile PDF Stream Hydrated',
                text: `Loaded ${asset.name} (${formatByteSize(byteLength)}) from local device storage. `,
                highlighted:
                  'Tap "e-Sign PDF" in the toolbar above to stamp a cryptographic signature onto this document.',
              },
            ],
          },
        ],
      };
      item.subtitle = `${item.pdfData.pageCount} pages • Mobile PDF Stream`;
    } else if (category === 'pptx') {
      const slides = await parsePptxBuffer(asset.name, arrayBuffer);
      item.pptxData = slides;
      item.subtitle = `${slides.length} slides • 16:9 Widescreen`;
    } else if (category === 'canva') {
      const canvaData = parseCanvaOrSvgBuffer(asset.name, arrayBuffer, asset.uri);
      item.canvaData = canvaData;
      item.subtitle = `${canvaData.layers.length} Vector Layers • Artboard Ready`;
    } else if (category === 'archive') {
      const archiveData = await parseZipBuffer(asset.name, arrayBuffer);
      item.codeData = archiveData;
      item.subtitle = `${archiveData.archiveEntries?.length || 0} archived files indexed`;
    } else if (category === 'code') {
      const text = new TextDecoder('utf-8').decode(arrayBuffer.slice(0, 60000));
      const lines = text.split(/\r?\n/);
      item.codeData = {
        language: extension.toLowerCase(),
        content: text,
        lineCount: lines.length,
      };
      item.subtitle = `${lines.length.toLocaleString()} lines • ${extension} Source`;
    } else {
      const hexPreview = buildBufferHexPreview(arrayBuffer);
      item.category = 'binary';
      item.mediaBinaryData = {
        mimeType: asset.mimeType || 'application/octet-stream',
        objectUrl: asset.uri,
        ...hexPreview,
      };
      item.subtitle = `Binary Stream • Magic ${hexPreview.magicBytesHex}`;
    }
  } catch {
    const hexPreview = buildBufferHexPreview(arrayBuffer);
    item.category = 'binary';
    item.mediaBinaryData = {
      mimeType: asset.mimeType || 'application/octet-stream',
      objectUrl: asset.uri,
      ...hexPreview,
    };
    item.subtitle = `Universal Byte Stream • Magic ${hexPreview.magicBytesHex}`;
  }

  item.openLatencyMs = Math.max(14, Date.now() - startMs);
  return item;
}

async function parseDocxBuffer(filename: string, buffer: ArrayBuffer) {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) throw new Error('Invalid DOCX');
  const xml = await docFile.async('text');

  const pBlocks = matchAllTagContents(xml, 'w:p');
  const sections: WordSection[] = [];
  let currentSection: WordSection = {
    id: 'sec-1',
    heading: filename.replace(/\.docx$/i, ''),
    level: 1,
    paragraphs: [],
  };
  let totalWords = 0;

  for (const pXml of pBlocks) {
    const tRuns = matchAllTagContents(pXml, 'w:t').map(decodeXmlEntities);
    const paraText = tRuns.join('').trim();
    if (!paraText) continue;

    totalWords += paraText.split(/\s+/).length;
    const isHeading = /w:pStyle\s+w:val="(?:Heading1|Heading2|Title)"/i.test(pXml);

    if (isHeading) {
      if (currentSection.paragraphs.length > 0) {
        sections.push(currentSection);
      }
      currentSection = {
        id: `sec-${sections.length + 1}`,
        heading: paraText,
        level: 1,
        paragraphs: [],
      };
    } else {
      currentSection.paragraphs.push(paraText);
    }
  }

  if (currentSection.paragraphs.length > 0 || sections.length === 0) {
    if (currentSection.paragraphs.length === 0) {
      currentSection.paragraphs.push('(OpenXML document loaded)');
    }
    sections.push(currentSection);
  }

  return {
    title: filename.replace(/\.docx$/i, ''),
    author: 'OpenXML Mobile Stream',
    wordCount: totalWords,
    pageCount: Math.max(1, Math.ceil(totalWords / 300)),
    confidentiality: 'ON-DEVICE OPENXML ENGINE',
    sections,
  };
}

function parseCsvString(filename: string, text: string, delimiter: string): ExcelSheetData[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 300);

  if (lines.length === 0) {
    return [{ name: 'Sheet1', columns: ['A', 'B', 'C'], rows: [['Empty CSV', '', '']] }];
  }

  const splitLine = (l: string) =>
    l.split(delimiter).map((c) => c.replace(/^"|"$/g, '').trim());

  const columns = splitLine(lines[0]);
  const rows = lines.slice(1).map(splitLine);

  return [
    {
      name: filename.slice(0, 16),
      columns: columns.length ? columns : ['Col A'],
      rows: rows.length ? rows : [columns],
    },
  ];
}

async function parseXlsxBuffer(buffer: ArrayBuffer): Promise<ExcelSheetData[]> {
  const zip = await JSZip.loadAsync(buffer);
  const sharedStrings: string[] = [];

  const sharedFile = zip.file('xl/sharedStrings.xml');
  if (sharedFile) {
    const sharedXml = await sharedFile.async('text');
    const siBlocks = matchAllTagContents(sharedXml, 'si');
    for (const si of siBlocks) {
      const tRuns = matchAllTagContents(si, 't').map(decodeXmlEntities);
      sharedStrings.push(tRuns.join(''));
    }
  }

  const sheetPaths = Object.keys(zip.files)
    .filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(p))
    .sort();

  const sheets: ExcelSheetData[] = [];

  for (let i = 0; i < Math.min(sheetPaths.length, 5); i++) {
    const xml = await zip.file(sheetPaths[i])!.async('text');
    const rowBlocks = matchAllTagContents(xml, 'row').slice(0, 120);
    const parsedRows: string[][] = [];
    const formulas: Record<string, string> = {};

    rowBlocks.forEach((rXml, rIdx) => {
      const cellMatches = rXml.match(/<c(?:\s[^>]*)?>[\s\S]*?<\/c>/gi) || [];
      const rowVals: string[] = [];

      cellMatches.forEach((cXml, cIdx) => {
        const isShared = /\bt="s"/i.test(cXml);
        const vMatch = matchAllTagContents(cXml, 'v')[0] || '';
        const fMatch = matchAllTagContents(cXml, 'f')[0];
        if (fMatch) {
          formulas[`${Math.max(0, rIdx - 1)}-${cIdx}`] = `=${decodeXmlEntities(fMatch)}`;
        }
        let val = decodeXmlEntities(vMatch);
        if (isShared) {
          const idx = parseInt(val, 10);
          val = sharedStrings[idx] ?? val;
        }
        rowVals.push(val);
      });

      if (rowVals.some((v) => v !== '')) {
        parsedRows.push(rowVals);
      }
    });

    const columns =
      parsedRows.length > 0
        ? parsedRows[0].map((c, idx) => c || `Col ${String.fromCharCode(65 + idx)}`)
        : ['A', 'B', 'C'];
    const rows = parsedRows.length > 1 ? parsedRows.slice(1) : parsedRows;

    sheets.push({
      name: `Sheet ${i + 1}`,
      columns,
      rows: rows.length ? rows : [['(Empty Sheet)', '', '']],
      formulas,
    });
  }

  return sheets.length
    ? sheets
    : [{ name: 'Sheet 1', columns: ['A', 'B', 'C'], rows: [['Workbook ready', '', '']] }];
}

async function parsePptxBuffer(filename: string, buffer: ArrayBuffer): Promise<PptxSlideData[]> {
  const zip = await JSZip.loadAsync(buffer);
  const slidePaths = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      return na - nb;
    });

  const slides: PptxSlideData[] = [];

  for (let i = 0; i < slidePaths.length; i++) {
    const xml = await zip.file(slidePaths[i])!.async('text');
    const pBlocks = matchAllTagContents(xml, 'a:p');
    const lines: string[] = [];

    for (const p of pBlocks) {
      const text = matchAllTagContents(p, 'a:t')
        .map(decodeXmlEntities)
        .join('')
        .trim();
      if (text) lines.push(text);
    }

    slides.push({
      slideNumber: i + 1,
      layout: i === 0 ? 'title' : 'metrics',
      kicker: `SLIDE ${i + 1} OF ${slidePaths.length}`,
      title: lines[0] || `Slide ${i + 1}`,
      subtitle: lines[1] || filename,
      bullets: lines.slice(2, 7).length
        ? lines.slice(2, 7)
        : ['Hydrated via OpenXML Presentation Engine'],
      metricBadge: '16:9 Widescreen',
      speakerNotes: `Extracted ${lines.length} text runs from ${slidePaths[i]}.`,
      accentGradient: 'from-orange-500/30 via-slate-900 to-slate-950',
    });
  }

  return slides.length
    ? slides
    : [
        {
          slideNumber: 1,
          layout: 'title',
          kicker: 'PRESENTATION STREAM',
          title: filename,
          subtitle: 'Loaded from device storage',
          bullets: ['Ready for mobile presentation'],
          metricBadge: 'PPTX Ready',
          speakerNotes: 'Slide 1 active.',
          accentGradient: 'from-orange-500/30 via-slate-900 to-slate-950',
        },
      ];
}

function parseCanvaOrSvgBuffer(
  filename: string,
  buffer: ArrayBuffer,
  uri: string
): CanvaDesignData {
  const isSvg = filename.toLowerCase().endsWith('.svg');
  const layers: CanvaArtboardLayer[] = [];

  if (isSvg) {
    const svgText = new TextDecoder('utf-8').decode(buffer);
    const tagMatches = svgText.match(/<(path|rect|circle|text|g|polygon)\b[^>]*>/gi) || [];
    tagMatches.slice(0, 10).forEach((tagStr, idx) => {
      const tagName = tagStr.match(/^<([a-z]+)/i)?.[1]?.toUpperCase() || 'VECTOR';
      const fillMatch = tagStr.match(/fill="([^"]+)"/i)?.[1] || '#00C4CC';
      layers.push({
        id: `svg-layer-${idx}`,
        name: `${tagName} Vector Node #${idx + 1}`,
        type: tagName === 'TEXT' ? 'text' : 'vector',
        detail: `SVG Element • Fill ${fillMatch}`,
        colorHex: fillMatch.startsWith('#') ? fillMatch : '#00C4CC',
        visible: true,
      });
    });
  }

  return {
    artboardTitle: filename,
    dimensions: '1080 × 1350 px (Mobile Vector Artboard)',
    previewImageUrl: uri,
    brandColors: ['#00C4CC', '#7D2AE8', '#2563EB', '#10B981', '#F43F5E'],
    headline: filename.replace(/\.[^.]+$/, ''),
    subheadline: `Hydrated ${layers.length || 3} interactive artboard layers`,
    ctaText: 'Export High-DPI PNG / PDF',
    layers: layers.length
      ? layers
      : [
          {
            id: 'layer-1',
            name: 'Primary Artboard Typography',
            type: 'text',
            detail: 'Display Bold • #FFFFFF',
            colorHex: '#00C4CC',
            visible: true,
          },
          {
            id: 'layer-2',
            name: 'Vector Composite Backdrop',
            type: 'vector',
            detail: 'Hardware Accelerated Path',
            colorHex: '#7D2AE8',
            visible: true,
          },
        ],
  };
}

async function parseZipBuffer(filename: string, buffer: ArrayBuffer) {
  const zip = await JSZip.loadAsync(buffer);
  const entries: ArchiveEntryItem[] = [];
  const paths = Object.keys(zip.files).slice(0, 50);

  for (const p of paths) {
    const f = zip.files[p];
    let previewText: string | undefined;
    if (!f.dir && /\.(json|md|txt|xml|yaml|yml|csv|js|ts|html|css|py|sql)$/i.test(p)) {
      try {
        previewText = (await f.async('text')).slice(0, 1800);
      } catch {
        previewText = undefined;
      }
    }
    entries.push({
      path: p,
      sizeBytes: (f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize || 0,
      isDirectory: f.dir,
      previewText,
    });
  }

  return {
    language: 'json',
    lineCount: entries.length,
    content: JSON.stringify(
      {
        archive: filename,
        totalFiles: Object.keys(zip.files).length,
        indexedEntries: entries.map((e) => e.path),
      },
      null,
      2
    ),
    archiveEntries: entries,
  };
}

function buildBufferHexPreview(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer.slice(0, 192));
  const magicBytesHex = Array.from(bytes.slice(0, 4))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');

  const hexRows: { offset: string; hex: string; ascii: string }[] = [];
  for (let offset = 0; offset < bytes.length; offset += 16) {
    const chunk = bytes.slice(offset, offset + 16);
    const hex = Array.from(chunk)
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(' ');
    const ascii = Array.from(chunk)
      .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
      .join('');
    hexRows.push({
      offset: offset.toString(16).padStart(4, '0').toUpperCase(),
      hex,
      ascii,
    });
  }

  return {
    magicBytesHex: magicBytesHex || '00 00 00 00',
    hexRows,
  };
}

