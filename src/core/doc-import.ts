import JSZip from 'jszip';
import { utf8Decode } from './bytes';
import { WordDocumentData, WordSection } from './file-types';

/*
 * Turns real word-processor files into the editor's document model:
 *   DOCX  (OpenXML)        — styles, heading levels, tables, author
 *   DOC   (Word 97–2003)   — OLE compound file + piece table
 *   RTF                    — control-word parser, outline levels, tables
 *   ODT   (OpenDocument)   — content.xml headings, paragraphs, tables
 * Every format is first reduced to a flat list of blocks, then grouped into sections.
 */

export type DocBlock =
  | { kind: 'title'; text: string }
  | { kind: 'h'; level: 1 | 2 | 3; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'table'; rows: string[][] };

const clampLevel = (n: number): 1 | 2 | 3 => (n <= 1 ? 1 : n === 2 ? 2 : 3);
/** Control characters out, any run of whitespace (incl. line breaks, NBSP) → one space. */
const tidy = (s: string) => s.replace(/[\u0000-\u001F]/g, ' ').replace(/\s+/g, ' ').trim();

/* ------------------------------------------------------------------ */
/* Blocks → WordDocumentData                                           */
/* ------------------------------------------------------------------ */

/** For formats without style info: short, unpunctuated lines that introduce longer text read as headings. */
function inferStructure(blocks: DocBlock[]): DocBlock[] {
  const hasTitle = blocks.some((b) => b.kind === 'title');
  const hasHeadings = blocks.some((b) => b.kind === 'h');
  // Starts like a heading: not a lowercase letter, bullet or punctuation (caseless scripts like Bangla pass)
  const headingStart = (c: string) => c === c.toUpperCase() && !/[\s\-–—•*·.,;:!?'"“”‘’()[\]{}]/.test(c);
  const isShort = (t: string) =>
    t.length <= 80 && t.split(/\s+/).length <= 10 && !/[.,;:!?…।)"”]$/.test(t) && headingStart(t[0]);
  return blocks.map((b, i) => {
    if (b.kind !== 'p') return b;
    if (i === 0 && !hasTitle && b.text.length <= 120 && !/[.;:]$/.test(b.text)) return { kind: 'title', text: b.text };
    if (hasHeadings) return b;
    const next = blocks[i + 1];
    const introducesText = !!next && (next.kind === 'table' || (next.kind === 'p' && next.text.length > b.text.length));
    if (isShort(b.text) && introducesText) return { kind: 'h', level: 1, text: b.text };
    return b;
  });
}

export function blocksToWordData(
  rawBlocks: DocBlock[],
  fallbackTitle: string,
  author = '',
  opts: { inferHeadings?: boolean } = {}
): WordDocumentData {
  const blocks = opts.inferHeadings ? inferStructure(rawBlocks) : rawBlocks;
  const sections: WordSection[] = [];
  let cur: WordSection | null = null;
  let title = '';
  let words = 0;
  const count = (t: string) => (words += t.split(/\s+/).filter(Boolean).length);
  const open = (heading?: string, level?: 1 | 2 | 3) => {
    cur = { id: `sec-${sections.length + 1}`, heading, level, paragraphs: [] };
    sections.push(cur);
    return cur;
  };

  for (const b of blocks) {
    if (b.kind === 'title') {
      count(b.text);
      if (!title) title = b.text;
      else open(b.text, 1);
    } else if (b.kind === 'h') {
      count(b.text);
      open(b.text, b.level);
    } else if (b.kind === 'p') {
      count(b.text);
      const target: WordSection = cur && !(cur as WordSection).table ? cur : open();
      target.paragraphs.push(b.text);
    } else {
      const rows = b.rows.map((r) => r.map(tidy)).filter((r) => r.some(Boolean));
      if (!rows.length) continue;
      rows.forEach((r) => r.forEach(count));
      const width = Math.max(...rows.map((r) => r.length));
      const pad = (r: string[]) => [...r, ...Array(width - r.length).fill('')];
      const target: WordSection = cur && !(cur as WordSection).table ? cur : open();
      target.table = { headers: pad(rows[0]), rows: rows.slice(1).map(pad) };
    }
  }

  if (!sections.length) open().paragraphs.push('This document has no text.');

  return {
    title: title || fallbackTitle,
    author,
    wordCount: words,
    pageCount: Math.max(1, Math.ceil(words / 350)),
    sections,
  };
}

/* ------------------------------------------------------------------ */
/* Tiny XML tokenizer (enough for OpenXML / OpenDocument bodies)       */
/* ------------------------------------------------------------------ */

type XmlToken =
  | { t: 'open'; name: string; attrs: string; selfClosing: boolean }
  | { t: 'close'; name: string }
  | { t: 'text'; text: string };

function* xmlTokens(xml: string): Generator<XmlToken> {
  const re = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s[^>]*?)?)(\/?)>|([^<]+)|<[^>]*>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    if (m[5] !== undefined) yield { t: 'text', text: m[5] };
    else if (m[2] === undefined) continue; // <?xml?>, comments, doctype
    else if (m[1]) yield { t: 'close', name: m[2] };
    else yield { t: 'open', name: m[2], attrs: m[3] || '', selfClosing: m[4] === '/' };
  }
}

function attr(attrs: string, name: string): string | undefined {
  const m = attrs.match(new RegExp(`${name.replace(/[.:]/g, (c) => `\\${c}`)}\\s*=\\s*"([^"]*)"`));
  return m ? decodeXml(m[1]) : undefined;
}

export function decodeXml(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/* ------------------------------------------------------------------ */
/* DOCX                                                                */
/* ------------------------------------------------------------------ */

function headingFromStyle(styleId: string, styleName: string): DocBlock['kind'] | number | null {
  const id = `${styleId} ${styleName}`.toLowerCase();
  if (/\btitle\b/.test(id) && !/subtitle/.test(id)) return 'title';
  const m = id.match(/heading\s*(\d)/) || id.match(/(?:berschrift|titre|t[ií]tulo|kop|rubrik)\s*(\d)/);
  return m ? parseInt(m[1], 10) : null;
}

export async function parseDocx(buffer: ArrayBuffer, fallbackTitle: string): Promise<WordDocumentData> {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) throw new Error('Not a Word document');
  const xml = await docFile.async('text');

  // Map style ids → names so localized / custom heading styles still resolve
  const styleNames: Record<string, string> = {};
  const stylesXml = await zip.file('word/styles.xml')?.async('text');
  if (stylesXml) {
    const re = /<w:style\b[^>]*w:styleId="([^"]+)"[^>]*>[\s\S]*?<w:name w:val="([^"]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(stylesXml)) !== null) styleNames[m[1]] = m[2];
  }
  let author = '';
  let metaTitle = '';
  const coreXml = await zip.file('docProps/core.xml')?.async('text');
  if (coreXml) {
    author = decodeXml(coreXml.match(/<dc:creator>([^<]*)<\/dc:creator>/)?.[1] || '').trim();
    metaTitle = decodeXml(coreXml.match(/<dc:title>([^<]*)<\/dc:title>/)?.[1] || '').trim();
  }

  const blocks: DocBlock[] = [];
  let inText = false; // inside <w:t>
  let para: { text: string; style: string; outline: number | null } | null = null;
  let tableDepth = 0;
  let rows: string[][] = [];
  let row: string[] | null = null;
  let cell: string[] | null = null;

  for (const tok of xmlTokens(xml)) {
    if (tok.t === 'open') {
      switch (tok.name) {
        case 'w:p':
          if (!tok.selfClosing) para = { text: '', style: '', outline: null };
          else if (cell) cell.push('');
          break;
        case 'w:pStyle':
          if (para) para.style = attr(tok.attrs, 'w:val') || '';
          break;
        case 'w:outlineLvl':
          if (para) para.outline = parseInt(attr(tok.attrs, 'w:val') || '9', 10);
          break;
        case 'w:t':
          if (!tok.selfClosing) inText = true;
          break;
        case 'w:tab':
        case 'w:br':
        case 'w:cr':
          if (para && tok.selfClosing) para.text += ' ';
          break;
        case 'w:noBreakHyphen':
          if (para) para.text += '-';
          break;
        case 'w:tbl':
          tableDepth++;
          if (tableDepth === 1) rows = [];
          break;
        case 'w:tr':
          if (tableDepth === 1) row = [];
          break;
        case 'w:tc':
          if (tableDepth === 1) cell = [];
          break;
      }
    } else if (tok.t === 'close') {
      switch (tok.name) {
        case 'w:t':
          inText = false;
          break;
        case 'w:p': {
          if (!para) break;
          const text = tidy(para.text);
          if (tableDepth > 0) {
            if (cell) cell.push(text);
          } else if (text) {
            const h = headingFromStyle(para.style, styleNames[para.style] || '');
            if (h === 'title') blocks.push({ kind: 'title', text });
            else if (typeof h === 'number') blocks.push({ kind: 'h', level: clampLevel(h), text });
            else if (para.outline !== null && para.outline < 9) blocks.push({ kind: 'h', level: clampLevel(para.outline + 1), text });
            else blocks.push({ kind: 'p', text });
          }
          para = null;
          break;
        }
        case 'w:tc':
          if (tableDepth === 1 && row && cell) row.push(cell.filter(Boolean).join(' '));
          if (tableDepth === 1) cell = null;
          break;
        case 'w:tr':
          if (tableDepth === 1 && row) rows.push(row);
          if (tableDepth === 1) row = null;
          break;
        case 'w:tbl':
          if (tableDepth === 1) blocks.push({ kind: 'table', rows });
          tableDepth = Math.max(0, tableDepth - 1);
          break;
      }
    } else if (inText && para) {
      para.text += decodeXml(tok.text);
    }
  }

  const data = blocksToWordData(blocks, fallbackTitle, author);
  if (!blocks.some((b) => b.kind === 'title') && metaTitle) data.title = metaTitle;
  return data;
}

/* ------------------------------------------------------------------ */
/* ODT                                                                 */
/* ------------------------------------------------------------------ */

export async function parseOdt(buffer: ArrayBuffer, fallbackTitle: string): Promise<WordDocumentData> {
  const zip = await JSZip.loadAsync(buffer);
  const content = await zip.file('content.xml')?.async('text');
  if (!content) throw new Error('Not an OpenDocument text file');
  const meta = await zip.file('meta.xml')?.async('text');
  const author = decodeXml(meta?.match(/<(?:meta:initial-creator|dc:creator)>([^<]*)</)?.[1] || '').trim();

  // Automatic styles (P1, P2…) point at the named style they're based on (Title, Heading_20_1…)
  const parentOf: Record<string, string> = {};
  const styleRe = /<style:style\b([^>]*)>/g;
  let sm: RegExpExecArray | null;
  while ((sm = styleRe.exec(content)) !== null) {
    const name = attr(sm[1], 'style:name');
    const parent = attr(sm[1], 'style:parent-style-name');
    if (name && parent) parentOf[name] = parent;
  }
  // ODF escapes characters in style names as _XX_ (e.g. "Heading_20_1" = "Heading 1")
  const baseStyle = (name: string) =>
    (parentOf[name] || name).replace(/_([0-9a-fA-F]{2})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

  const body = content.slice(Math.max(0, content.indexOf('<office:text')));
  const blocks: DocBlock[] = [];
  // Paragraphs can nest (e.g. inside frames); keep a stack of open text blocks
  const stack: { kind: 'h' | 'p'; level: number; style: string; text: string }[] = [];
  let tableDepth = 0;
  let rows: string[][] = [];
  let row: string[] | null = null;
  let cell: string[] | null = null;

  for (const tok of xmlTokens(body)) {
    const top = stack[stack.length - 1];
    if (tok.t === 'open') {
      if (tok.name === 'text:p' || tok.name === 'text:h') {
        if (tok.selfClosing) continue;
        stack.push({
          kind: tok.name === 'text:h' ? 'h' : 'p',
          level: parseInt(attr(tok.attrs, 'text:outline-level') || '1', 10),
          style: attr(tok.attrs, 'text:style-name') || '',
          text: '',
        });
      } else if (top && tok.name === 'text:s') top.text += ' '.repeat(parseInt(attr(tok.attrs, 'text:c') || '1', 10));
      else if (top && (tok.name === 'text:tab' || tok.name === 'text:line-break')) top.text += ' ';
      else if (tok.name === 'table:table') {
        tableDepth++;
        if (tableDepth === 1) rows = [];
      } else if (tok.name === 'table:table-row' && tableDepth === 1) row = [];
      else if (tok.name === 'table:table-cell' && tableDepth === 1) {
        cell = [];
        if (tok.selfClosing && row) {
          row.push('');
          cell = null;
        }
      }
    } else if (tok.t === 'close') {
      if ((tok.name === 'text:p' || tok.name === 'text:h') && stack.length) {
        const b = stack.pop()!;
        const text = tidy(b.text);
        if (stack.length) stack[stack.length - 1].text += ` ${b.text}`;
        else if (tableDepth > 0) cell?.push(text);
        else if (text) {
          const style = baseStyle(b.style);
          const headingStyle = style.match(/^heading\s*(\d)/i);
          if (/^title$/i.test(style)) blocks.push({ kind: 'title', text });
          else if (b.kind === 'h') blocks.push({ kind: 'h', level: clampLevel(b.level), text });
          else if (headingStyle) blocks.push({ kind: 'h', level: clampLevel(parseInt(headingStyle[1], 10)), text });
          else blocks.push({ kind: 'p', text });
        }
      } else if (tok.name === 'table:table-cell' && tableDepth === 1) {
        if (row && cell) row.push(cell.filter(Boolean).join(' '));
        cell = null;
      } else if (tok.name === 'table:table-row' && tableDepth === 1) {
        if (row) rows.push(row);
        row = null;
      } else if (tok.name === 'table:table') {
        if (tableDepth === 1) blocks.push({ kind: 'table', rows });
        tableDepth = Math.max(0, tableDepth - 1);
      }
    } else if (top) {
      top.text += decodeXml(tok.text);
    }
  }
  return blocksToWordData(blocks, fallbackTitle, author);
}

/* ------------------------------------------------------------------ */
/* RTF                                                                 */
/* ------------------------------------------------------------------ */

const CP1252_HIGH =
  '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009DžŸ';

function cp1252Char(byte: number): string {
  return byte >= 0x80 && byte <= 0x9f ? CP1252_HIGH[byte - 0x80] : String.fromCharCode(byte);
}

const RTF_SKIP_DESTINATIONS = new Set([
  'fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'object', 'header', 'headerl', 'headerr', 'headerf',
  'footer', 'footerl', 'footerr', 'footerf', 'listtable', 'listoverridetable', 'rsidtbl', 'generator',
  'xmlnstbl', 'themedata', 'colorschememapping', 'datastore', 'latentstyles', 'pgdsctbl', 'fldinst',
  'filetbl', 'revtbl', 'mmathPr', 'wgrffmtfilter', 'background', 'shpinst', 'nonshppict', 'footnote',
  'annotation', 'atnid', 'atnauthor', 'bkmkstart', 'bkmkend', 'protusertbl', 'xe', 'tc', 'listtext',
  'pntext', 'template', 'docvar', 'defchp', 'defpap', 'mmath',
]);

export function parseRtf(rtf: string, fallbackTitle: string): WordDocumentData {
  const blocks: DocBlock[] = [];
  type State = { skip: boolean; uc: number };
  const stack: State[] = [];
  let st: State = { skip: false, uc: 1 };
  let text = '';
  let outline: number | null = null;
  let inTable = false;
  let rowCells: string[] = [];
  let rows: string[][] = [];
  let pendingSkip = 0; // fallback chars to drop after \uN
  let author = '';
  let titleMeta = '';
  let infoField: 'author' | 'title' | null = null;

  const emit = (c: string) => {
    if (pendingSkip > 0) {
      pendingSkip--;
      return;
    }
    if (infoField === 'author') author += c;
    else if (infoField === 'title') titleMeta += c;
    else if (!st.skip) text += c;
  };
  const flushTable = () => {
    if (rows.length) blocks.push({ kind: 'table', rows });
    rows = [];
  };
  const endParagraph = () => {
    if (inTable) {
      text += ' '; // paragraph break inside a cell; the cell is collected at \cell
      return;
    }
    const t = tidy(text);
    text = '';
    flushTable();
    if (!t) return;
    if (outline !== null && outline < 9) blocks.push({ kind: 'h', level: clampLevel(outline + 1), text: t });
    else blocks.push({ kind: 'p', text: t });
  };

  for (let i = 0; i < rtf.length; i++) {
    const ch = rtf[i];
    if (ch === '{') {
      stack.push(st);
      st = { ...st };
      continue;
    }
    if (ch === '}') {
      st = stack.pop() || { skip: false, uc: 1 };
      infoField = null; // {\author …} / {\title …} end with their group
      continue;
    }
    if (ch === '\r' || ch === '\n') continue;
    if (ch !== '\\') {
      emit(ch);
      continue;
    }
    // Control symbol or word
    const next = rtf[i + 1];
    if (next === undefined) break;
    if (next === "'") {
      const byte = parseInt(rtf.substr(i + 2, 2), 16);
      i += 3;
      if (!Number.isNaN(byte)) emit(cp1252Char(byte));
      continue;
    }
    if (!/[a-zA-Z]/.test(next)) {
      i += 1;
      if (next === '*') st.skip = true;
      else if (next === '~') emit(' ');
      else if (next === '_') emit('-');
      else if (next === '-') {
        /* optional hyphen */
      } else if (next === '\\' || next === '{' || next === '}') emit(next);
      else if (next === '\n' || next === '\r') endParagraph();
      continue;
    }
    let j = i + 1;
    while (j < rtf.length && /[a-zA-Z]/.test(rtf[j])) j++;
    const word = rtf.slice(i + 1, j);
    let k = j;
    if (rtf[k] === '-' || /\d/.test(rtf[k] || '')) {
      k++;
      while (k < rtf.length && /\d/.test(rtf[k])) k++;
    }
    const param = k > j ? parseInt(rtf.slice(j, k), 10) : null;
    if (rtf[k] === ' ') k++;
    i = k - 1;

    if (RTF_SKIP_DESTINATIONS.has(word)) {
      st.skip = true;
      continue;
    }
    switch (word) {
      case 'author':
        infoField = 'author';
        st.skip = false;
        break;
      case 'title':
        infoField = 'title';
        st.skip = false;
        break;
      case 'par':
        endParagraph();
        break;
      case 'pard':
        outline = null;
        inTable = false;
        break;
      case 'outlinelevel':
        outline = param;
        break;
      case 'intbl':
        inTable = true;
        break;
      case 'cell':
        rowCells.push(tidy(text));
        text = '';
        break;
      case 'row':
        if (rowCells.length) rows.push(rowCells);
        rowCells = [];
        text = '';
        break;
      case 'line':
      case 'tab':
        emit(' ');
        break;
      case 'emdash':
        emit('—');
        break;
      case 'endash':
        emit('–');
        break;
      case 'bullet':
        emit('•');
        break;
      case 'lquote':
        emit('‘');
        break;
      case 'rquote':
        emit('’');
        break;
      case 'ldblquote':
        emit('“');
        break;
      case 'rdblquote':
        emit('”');
        break;
      case 'uc':
        st.uc = param ?? 1;
        break;
      case 'u':
        if (param !== null) {
          emit(String.fromCharCode(param < 0 ? param + 65536 : param));
          pendingSkip = st.uc;
        }
        break;
    }
  }
  endParagraph();
  flushTable();
  const data = blocksToWordData(blocks, fallbackTitle, tidy(author), { inferHeadings: true });
  if (titleMeta.trim() && !blocks.some((b) => b.kind === 'title')) data.title = tidy(titleMeta);
  return data;
}

/* ------------------------------------------------------------------ */
/* DOC (Word 97–2003 binary)                                           */
/* ------------------------------------------------------------------ */

/** Minimal reader for OLE2 / Compound File Binary containers. */
function readCompoundFile(bytes: Uint8Array): Map<string, Uint8Array> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  if (!sig.every((b, i) => bytes[i] === b)) throw new Error('Not an OLE compound file');
  const u16 = (o: number) => dv.getUint16(o, true);
  const u32 = (o: number) => dv.getUint32(o, true);
  const secSize = 1 << u16(0x1e);
  const miniSize = 1 << u16(0x20);
  const numFat = u32(0x2c);
  const dirStart = u32(0x30);
  const miniCutoff = u32(0x38);
  const miniFatStart = u32(0x3c);
  let difStart = u32(0x44);
  const secOff = (n: number) => (n + 1) * secSize;
  const END = 0xfffffffe;

  const fatSectors: number[] = [];
  for (let i = 0; i < 109 && fatSectors.length < numFat; i++) fatSectors.push(u32(0x4c + i * 4));
  let guard = 0;
  while (fatSectors.length < numFat && difStart < END && guard++ < 10000) {
    const base = secOff(difStart);
    const per = secSize / 4 - 1;
    for (let i = 0; i < per && fatSectors.length < numFat; i++) fatSectors.push(u32(base + i * 4));
    difStart = u32(base + per * 4);
  }
  const fat: number[] = [];
  for (const s of fatSectors) {
    const base = secOff(s);
    for (let i = 0; i < secSize / 4; i++) fat.push(u32(base + i * 4));
  }
  const chain = (start: number, table: number[]) => {
    const out: number[] = [];
    let s = start;
    let g = 0;
    while (s < END && s < table.length && g++ < 1_000_000) {
      out.push(s);
      s = table[s];
    }
    return out;
  };
  const readChain = (start: number, size?: number) => {
    const secs = chain(start, fat);
    const out = new Uint8Array(secs.length * secSize);
    secs.forEach((s, i) => out.set(bytes.subarray(secOff(s), secOff(s) + secSize), i * secSize));
    return size !== undefined ? out.subarray(0, size) : out;
  };

  const dir = readChain(dirStart);
  const ddv = new DataView(dir.buffer, dir.byteOffset, dir.byteLength);
  const entries: { name: string; type: number; start: number; size: number }[] = [];
  for (let o = 0; o + 128 <= dir.length; o += 128) {
    const nameLen = ddv.getUint16(o + 0x40, true);
    let name = '';
    for (let c = 0; c + 2 < nameLen; c += 2) name += String.fromCharCode(ddv.getUint16(o + c, true));
    entries.push({ name, type: dir[o + 0x42], start: ddv.getUint32(o + 0x74, true), size: ddv.getUint32(o + 0x78, true) });
  }
  const root = entries[0];
  const miniStream = root ? readChain(root.start, root.size) : new Uint8Array(0);
  const miniFat: number[] = [];
  if (miniFatStart < END) {
    const mf = readChain(miniFatStart);
    const mdv = new DataView(mf.buffer, mf.byteOffset, mf.byteLength);
    for (let i = 0; i + 4 <= mf.length; i += 4) miniFat.push(mdv.getUint32(i, true));
  }

  const streams = new Map<string, Uint8Array>();
  for (const e of entries) {
    if (e.type !== 2) continue;
    if (e.size < miniCutoff) {
      const secs = chain(e.start, miniFat);
      const out = new Uint8Array(secs.length * miniSize);
      secs.forEach((s, i) => out.set(miniStream.subarray(s * miniSize, (s + 1) * miniSize), i * miniSize));
      streams.set(e.name, out.subarray(0, e.size));
    } else {
      streams.set(e.name, readChain(e.start, e.size));
    }
  }
  return streams;
}

/** Reads the main-document text of a Word 97+ file via its piece table. */
function wordBinaryText(bytes: Uint8Array): string {
  const streams = readCompoundFile(bytes);
  const wd = streams.get('WordDocument');
  if (!wd) throw new Error('No WordDocument stream');
  const dv = new DataView(wd.buffer, wd.byteOffset, wd.byteLength);
  if (dv.getUint16(0, true) !== 0xa5ec) throw new Error('Unsupported Word version');
  const flags = dv.getUint16(0x0a, true);
  if (flags & 0x0100) throw new Error('This document is password-protected');
  const table = streams.get(flags & 0x0200 ? '1Table' : '0Table');
  if (!table) throw new Error('Missing table stream');

  let pos = 32;
  const csw = dv.getUint16(pos, true);
  pos += 2 + csw * 2;
  const cslw = dv.getUint16(pos, true);
  const lwBase = pos + 2;
  const ccpText = dv.getUint32(lwBase + 3 * 4, true);
  pos += 2 + cslw * 4;
  pos += 2; // cbRgFcLcb
  const fcClx = dv.getUint32(pos + 33 * 8, true);
  const lcbClx = dv.getUint32(pos + 33 * 8 + 4, true);

  const clx = table.subarray(fcClx, fcClx + lcbClx);
  const cdv = new DataView(clx.buffer, clx.byteOffset, clx.byteLength);
  let i = 0;
  while (i < clx.length && clx[i] === 0x01) i += 3 + cdv.getUint16(i + 1, true);
  if (clx[i] !== 0x02) throw new Error('Bad piece table');
  const lcb = cdv.getUint32(i + 1, true);
  const plc = i + 5;
  const n = Math.floor((lcb - 4) / 12);

  let out = '';
  for (let p = 0; p < n && out.length < ccpText; p++) {
    const cpStart = cdv.getUint32(plc + p * 4, true);
    const cpEnd = cdv.getUint32(plc + (p + 1) * 4, true);
    const fcRaw = cdv.getUint32(plc + (n + 1) * 4 + p * 8 + 2, true);
    const len = Math.min(cpEnd - cpStart, ccpText - out.length);
    if (fcRaw & 0x40000000) {
      const off = (fcRaw & 0x3fffffff) / 2;
      for (let c = 0; c < len && off + c < wd.length; c++) out += cp1252Char(wd[off + c]);
    } else {
      for (let c = 0; c < len && fcRaw + c * 2 + 1 < wd.length; c++) out += String.fromCharCode(dv.getUint16(fcRaw + c * 2, true));
    }
  }
  return out;
}

/** Splits Word's raw character stream into paragraphs and tables. */
function wordTextToBlocks(raw: string): DocBlock[] {
  // Drop field codes (keep the displayed result): \x13 code \x14 result \x15
  let text = '';
  let depth = 0;
  const hidingCode: boolean[] = [];
  for (const ch of raw) {
    if (ch === '\u0013') {
      depth++;
      hidingCode[depth] = true;
    } else if (ch === '\u0014') hidingCode[depth] = false;
    else if (ch === '\u0015') depth = Math.max(0, depth - 1);
    else if (!(depth > 0 && hidingCode[depth])) text += ch;
  }
  text = text.replace(/\u001E/g, '-').replace(/[\u001F\u0001\u0002\u0008]/g, '').replace(/[\u000B\u000C]/g, '\r');

  const blocks: DocBlock[] = [];
  let rows: string[][] = [];
  let row: string[] = [];
  let buf = '';
  let lastWasCellEnd = false;
  for (const ch of text) {
    if (ch === '\u0007') {
      if (lastWasCellEnd && !buf.trim()) {
        // second mark in a row = end of row
        if (row.length) rows.push(row);
        row = [];
        lastWasCellEnd = false;
      } else {
        row.push(tidy(buf.replace(/\r/g, ' ')));
        lastWasCellEnd = true;
      }
      buf = '';
    } else if (ch === '\r') {
      if (lastWasCellEnd || row.length) {
        buf += ' '; // paragraph break inside a cell
        continue;
      }
      if (rows.length) {
        blocks.push({ kind: 'table', rows });
        rows = [];
      }
      const t = tidy(buf);
      if (t) blocks.push({ kind: 'p', text: t });
      buf = '';
    } else {
      buf += ch;
      if (ch.trim()) lastWasCellEnd = false;
    }
  }
  if (row.length) rows.push(row);
  if (rows.length) blocks.push({ kind: 'table', rows });
  const t = tidy(buf);
  if (t) blocks.push({ kind: 'p', text: t });
  return blocks;
}

/** Last resort for odd .doc files: pull readable UTF-16 / ANSI runs out of the bytes. */
function scavengeText(bytes: Uint8Array): DocBlock[] {
  const runs: string[] = [];
  let cur = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = bytes[i] | (bytes[i + 1] << 8);
    const ok = code === 13 || (code >= 32 && code < 0xd800 && code !== 0xfffd);
    if (ok) cur += code === 13 ? '\n' : String.fromCharCode(code);
    else {
      if (cur.replace(/\s/g, '').length >= 20 && /[a-z]{3}/i.test(cur)) runs.push(cur);
      cur = '';
    }
  }
  return runs
    .join('\n')
    .split(/\n+/)
    .map(tidy)
    .filter((t) => t.length > 1)
    .map((t) => ({ kind: 'p' as const, text: t }));
}

/** Plain text or HTML (some ".doc" files are really web pages saved by Word). */
function parsePlainOrHtml(text: string, fallbackTitle: string): WordDocumentData {
  const blocks: DocBlock[] = [];
  if (/<html[\s>]|<body[\s>]|<p[\s>]/i.test(text)) {
    const body = text
      .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    // Leaf text blocks only — wrappers like <div> would swallow the whole page
    const re = /<(h[1-6]|p|li|td|th)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body)) !== null) {
      const t = tidy(decodeXml(m[2].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')));
      if (!t) continue;
      const tag = m[1].toLowerCase();
      if (tag[0] === 'h') blocks.push({ kind: 'h', level: clampLevel(parseInt(tag[1], 10)), text: t });
      else blocks.push({ kind: 'p', text: t });
    }
  } else {
    text
      .split(/\r?\n\s*\r?\n|\r(?!\n)/)
      .map(tidy)
      .filter(Boolean)
      .forEach((t) => blocks.push({ kind: 'p', text: t }));
  }
  return blocksToWordData(blocks, fallbackTitle, '', { inferHeadings: true });
}

/**
 * Opens any word-processor file by looking at its bytes, not its extension
 * (a ".doc" is often really RTF, HTML or DOCX).
 */
export async function parseWordFile(buffer: ArrayBuffer, filename: string): Promise<WordDocumentData> {
  const fallbackTitle = filename.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
  const head = new Uint8Array(buffer.slice(0, 8));
  if (head[0] === 0x50 && head[1] === 0x4b) {
    const zip = await JSZip.loadAsync(buffer);
    if (zip.file('word/document.xml')) return parseDocx(buffer, fallbackTitle);
    if (zip.file('content.xml')) return parseOdt(buffer, fallbackTitle);
    throw new Error('Unknown zipped document');
  }
  if (head[0] === 0xd0 && head[1] === 0xcf) return parseDoc(buffer, fallbackTitle);
  const text = utf8Decode(new Uint8Array(buffer));
  if (text.trimStart().startsWith('{\\rtf')) return parseRtf(text, fallbackTitle);
  return parsePlainOrHtml(text, fallbackTitle);
}

export function parseDoc(buffer: ArrayBuffer, fallbackTitle: string): WordDocumentData {
  const bytes = new Uint8Array(buffer);
  let blocks: DocBlock[];
  try {
    blocks = wordTextToBlocks(wordBinaryText(bytes));
  } catch (e) {
    if (e instanceof Error && /password/i.test(e.message)) throw e;
    blocks = scavengeText(bytes);
  }
  if (!blocks.length) throw new Error('No readable text in this document');
  return blocksToWordData(blocks, fallbackTitle, '', { inferHeadings: true });
}
