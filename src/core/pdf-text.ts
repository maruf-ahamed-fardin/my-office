import pako from 'pako';
import { latin1Decode } from './bytes';
import { formatByteSize, PdfDocumentData } from './file-types';

/*
 * Text for the editable PDF view.
 *  - `estimatePdfText` is a quick on-device pass over the raw bytes (used at import)
 *  - `pdfDataFromRenderer` turns the exact per-page text pdf.js extracts while the
 *    original is displayed into the editable model, replacing the estimate.
 */

/** A paragraph of text with the font size it was set in (pt), when known. */
export interface PdfPara {
  text: string;
  size?: number;
}

const CP1252_HIGH = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009DžŸ';
const winAnsi = (bytes: number[]) =>
  bytes.map((b) => (b >= 0x80 && b <= 0x9f ? CP1252_HIGH[b - 0x80] : String.fromCharCode(b))).join('');

/** Decodes a PDF literal string body (without the outer parentheses) to bytes. */
function literalBytes(s: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '\\') {
      out.push(c.charCodeAt(0) & 0xff);
      continue;
    }
    const n = s[++i];
    if (n === undefined) break;
    if (/[0-7]/.test(n)) {
      let oct = n;
      while (oct.length < 3 && /[0-7]/.test(s[i + 1] || '')) oct += s[++i];
      out.push(parseInt(oct, 8) & 0xff);
    } else if (n === 'n') out.push(10);
    else if (n === 'r') out.push(13);
    else if (n === 't') out.push(9);
    else if (n === 'b' || n === 'f') out.push(32);
    else if (n === '\r' || n === '\n') {
      /* line continuation */
    } else out.push(n.charCodeAt(0) & 0xff);
  }
  return out;
}

/** Hex strings are only readable when they're single-byte text (CID fonts need their CMap). */
function hexText(h: string): string {
  const clean = h.replace(/\s+/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 2) bytes.push(parseInt(clean.substr(i, 2).padEnd(2, '0'), 16));
  if (!bytes.every((b) => b >= 0x20 || b === 9)) return '';
  const text = winAnsi(bytes);
  // Two-byte glyph ids can look printable by accident ("]JQ²K"); keep only text that reads like words
  const wordy = text.replace(/[^A-Za-z0-9 .,'-]/g, '').length;
  return wordy >= text.length * 0.85 ? text : '';
}

const TOKEN =
  /\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\)|<[0-9A-Fa-f\s]*>|\[|\]|-?\d*\.?\d+|[A-Za-z'"*]+/g;

/** Reads the text-showing operators of one content stream into lines. */
function contentLines(content: string): string[] {
  const lines: string[] = [];
  let line = '';
  let operands: string[] = [];
  let array: string[] | null = null;
  let lastY: number | null = null;
  const breakLine = () => {
    if (line.trim()) lines.push(line.replace(/\s+/g, ' ').trim());
    line = '';
  };
  const show = (tok: string) => {
    if (tok.startsWith('(')) line += winAnsi(literalBytes(tok.slice(1, -1)));
    else if (tok.startsWith('<')) line += hexText(tok.slice(1, -1));
  };
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(content)) !== null) {
    const tok = m[0];
    if (tok === '[') {
      array = [];
      continue;
    }
    if (tok === ']') {
      operands.push('__array__');
      continue;
    }
    if (array && tok !== 'TJ') {
      array.push(tok);
      continue;
    }
    if (/^[(<-]|^\d|^\./.test(tok)) {
      operands.push(tok);
      continue;
    }
    switch (tok) {
      case 'Tj':
        show(operands[operands.length - 1] || '');
        break;
      case "'":
      case '"':
        breakLine();
        show(operands[operands.length - 1] || '');
        break;
      case 'TJ':
        for (const part of array || []) {
          if (/^[(<]/.test(part)) show(part);
          else if (parseFloat(part) < -180) line += ' '; // a wide kern is a word gap
        }
        array = null;
        break;
      case 'Td':
      case 'TD': {
        const ty = parseFloat(operands[operands.length - 1] || '0');
        const tx = parseFloat(operands[operands.length - 2] || '0');
        if (Math.abs(ty) > 0.01) breakLine();
        else if (tx > 0 && line && !line.endsWith(' ')) line += ' ';
        if (lastY !== null) lastY += ty;
        break;
      }
      case 'Tm': {
        // Many writers re-position for every run on the same line; only a new baseline breaks it
        const y = parseFloat(operands[operands.length - 1] || '0');
        if (lastY !== null && Math.abs(y - lastY) > 1) breakLine();
        lastY = y;
        break;
      }
      case 'T*':
        breakLine();
        break;
    }
    operands = [];
  }
  breakLine();
  return lines;
}

/** Joins wrapped lines into paragraphs: a short line ending a sentence closes the paragraph. */
function linesToParagraphs(lines: string[]): string[] {
  const widest = Math.max(1, ...lines.map((l) => l.length));
  const paras: string[] = [];
  let cur = '';
  for (const l of lines) {
    cur = !cur ? l : cur.endsWith('-') ? cur.slice(0, -1) + l : `${cur} ${l}`;
    // The last line of a wrapped paragraph (or a heading) is shorter than a full line
    if (l.length < widest * 0.7) {
      paras.push(cur);
      cur = '';
    }
  }
  if (cur) paras.push(cur);
  // Drop fragments that are only punctuation, bullets or stray symbols
  return paras.filter((p) => p.replace(/[\s\d.,;:!?'"()[\]{}<>/\\|_=+~`^%$#@&*•·–—-]/g, '').length >= 2);
}

/** Quick pass over the raw file: text from every (deflated) content stream, spread over the page count. */
export function estimatePdfText(bytes: Uint8Array, pageCount: number): PdfPara[][] {
  const work = bytes.subarray(0, Math.min(bytes.length, 6_000_000));
  const raw = latin1Decode(work);
  const lines: string[] = [];
  const streamRe = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = streamRe.exec(raw)) !== null && lines.length < 4000) {
    const start = m.index + m[0].length;
    const end = raw.indexOf('endstream', start);
    if (end < 0) break;
    const dict = raw.slice(Math.max(0, m.index - 400), m.index);
    // Skip images, fonts and other binary payloads
    if (/\/Subtype\s*\/(Image|Type1C|CIDFontType0C|OpenType)|\/Length1|\/Length2|\/XRef|\/ObjStm|\/Metadata/.test(dict.slice(dict.lastIndexOf('<<')))) {
      streamRe.lastIndex = end + 9; // past 'endstream' (its tail also matches 'stream')
      continue;
    }
    let content = '';
    try {
      content = latin1Decode(pako.inflate(work.subarray(start, end)));
    } catch {
      content = raw.slice(start, end);
    }
    if (/\bBT\b/.test(content) && /T[jJ]\b/.test(content)) lines.push(...contentLines(content));
    streamRe.lastIndex = end + 9;
  }
  const paras = linesToParagraphs(lines).map((text) => ({ text }));
  // Streams aren't mapped to pages here, so spread evenly without leaving blank pages
  const pages = Math.max(1, Math.min(pageCount, paras.length));
  const per = Math.max(1, Math.ceil(paras.length / pages));
  return Array.from({ length: pages }, (_, i) => paras.slice(i * per, (i + 1) * per));
}

/** Builds the editable model. Headings are paragraphs set noticeably larger than body text. */
export function buildPdfData(
  filename: string,
  pages: PdfPara[][],
  base: Partial<PdfDocumentData> & { textSource: NonNullable<PdfDocumentData['textSource']> }
): PdfDocumentData {
  const fallbackTitle = filename.replace(/\.pdf$/i, '').replace(/_/g, ' ');
  const sizes = pages.flat().map((p) => p.size).filter((s): s is number => !!s).sort((a, b) => a - b);
  const body = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0;
  const isHeading = (p: PdfPara) => !!body && !!p.size && p.size >= body * 1.15 && p.text.length <= 120;

  let title = '';
  const out: PdfDocumentData['pages'] = pages.map((paras, pi) => {
    const list = [...paras];
    let pageTitle = '';
    if (pi === 0 && list.length && list[0].text.length <= 120 && (isHeading(list[0]) || !body)) {
      pageTitle = title = list.shift()!.text;
    }
    const clauses: PdfDocumentData['pages'][number]['clauses'] = [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const next = list[i + 1];
      if (isHeading(p) && next && !isHeading(next)) {
        clauses.push({ heading: p.text, text: next.text });
        i++;
      } else if (isHeading(p)) clauses.push({ heading: p.text, text: '' });
      else clauses.push({ heading: '', text: p.text });
    }
    if (!clauses.length) clauses.push({ heading: '', text: pi === 0 && !pageTitle ? 'No selectable text on this page.' : '' });
    return { pageNumber: pi + 1, title: pageTitle, clauses };
  });

  return {
    docId: (title || fallbackTitle).slice(0, 40),
    isSigned: false,
    ...base,
    pageCount: out.length,
    pages: out,
  };
}

/** Converts pdf.js output (from the original-file renderer) into the editable model. */
export function pdfDataFromRenderer(
  filename: string,
  rendered: { pages: { paras: PdfPara[] }[]; numPages: number },
  previous?: PdfDocumentData
): PdfDocumentData {
  const data = buildPdfData(
    filename,
    rendered.pages.map((p) => p.paras),
    { textSource: 'renderer', objectUrl: previous?.objectUrl, watermark: previous?.watermark }
  );
  return { ...data, pageCount: Math.max(data.pageCount, rendered.numPages) };
}

/** Import-time model from the raw bytes. */
export function pdfDataFromBytes(filename: string, bytes: Uint8Array, uri: string): PdfDocumentData {
  const raw = latin1Decode(bytes.subarray(0, Math.min(bytes.length, 2_000_000)));
  const count =
    raw.match(/\/Type\s*\/Pages[\s\S]{0,200}?\/Count\s+(\d+)/)?.[1] ||
    raw.match(/\/Count\s+(\d+)[\s\S]{0,200}?\/Type\s*\/Pages/)?.[1];
  const pageCount = count ? parseInt(count, 10) : (raw.match(/\/Type\s*\/Page\b(?!s)/g) || []).length || 1;
  const version = raw.match(/%PDF-(\d+\.\d+)/)?.[1];
  const shown = Math.min(pageCount, 200);
  const data = buildPdfData(filename, estimatePdfText(bytes, shown), { textSource: 'estimate', objectUrl: uri });
  data.pages[0].keyTerms = [
    { label: 'Pages', value: String(pageCount) },
    { label: 'File', value: `${version ? `PDF ${version} · ` : ''}${formatByteSize(bytes.length)}` },
  ];
  return { ...data, pageCount };
}
