export type FileCategory =
  | 'word'
  | 'excel'
  | 'pdf'
  | 'pptx'
  | 'canva'
  | 'code'
  | 'archive'
  | 'media'
  | 'binary';

export interface WordSection {
  id: string;
  heading?: string;
  level?: 1 | 2 | 3;
  paragraphs: string[];
  callout?: {
    title: string;
    body: string;
  };
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface WordDocumentData {
  title: string;
  author: string;
  wordCount: number;
  pageCount: number;
  confidentiality?: string;
  sections: WordSection[];
  comments?: { author: string; role: string; text: string; time: string }[];
}

export interface ExcelSheetData {
  name: string;
  columns: string[];
  rows: (string | number)[][];
  formulas?: Record<string, string>;
  summaryMetrics?: { label: string; value: string; delta: string; positive: boolean }[];
}

export type ScanFilterPreset = 'original' | 'magic' | 'bw' | 'lighten' | 'grayscale';
export type ScanPageLayout = 'a4' | 'full';
export type ScanQualityPreset = 'small' | 'medium' | 'hd';

export interface PdfDocumentData {
  objectUrl?: string;
  /** Where the editable text came from: a quick byte scan, the pdf.js renderer, or the user */
  textSource?: 'estimate' | 'renderer' | 'edited';
  docId: string;
  pageCount: number;
  isSigned: boolean;
  signerName?: string;
  signatureHash?: string;
  /** Optional hand-drawn ink signature PNG data URI or persisted file URI */
  signatureImageUri?: string;
  watermark?: string;
  scanLayout?: ScanPageLayout;
  scanQuality?: ScanQualityPreset;
  pages: {
    pageNumber: number;
    title: string;
    scanImageUri?: string;
    scanOriginalUri?: string;
    scanRotation?: number;
    scanFilter?: ScanFilterPreset;
    ocrText?: string;
    signatureImageUri?: string;
    clauses: { heading: string; text: string; highlighted?: string }[];
    keyTerms?: { label: string; value: string }[];
  }[];
}

export interface PptxSlideData {
  slideNumber: number;
  layout: 'title' | 'metrics' | 'architecture' | 'roadmap';
  kicker: string;
  title: string;
  subtitle: string;
  bullets: string[];
  metricBadge: string;
  speakerNotes: string;
  accentGradient: string;
}

export interface CanvaArtboardLayer {
  id: string;
  name: string;
  type: 'text' | 'vector' | 'image' | 'shape';
  detail: string;
  colorHex: string;
  visible: boolean;
}

export interface CanvaDesignData {
  artboardTitle: string;
  dimensions: string;
  canvaUrl?: string;
  previewImageUrl?: string;
  svgRaw?: string;
  brandColors: string[];
  layers: CanvaArtboardLayer[];
  headline: string;
  subheadline: string;
  ctaText: string;
}

export interface ArchiveEntryItem {
  path: string;
  sizeBytes: number;
  compressedSizeBytes?: number;
  isDirectory: boolean;
  previewText?: string;
}

export interface CodeOrArchiveData {
  language: string;
  content: string;
  lineCount: number;
  archiveEntries?: ArchiveEntryItem[];
}

export interface MediaOrBinaryData {
  mimeType: string;
  objectUrl?: string;
  mediaKind?: 'image' | 'video' | 'audio';
  magicBytesHex: string;
  hexRows: { offset: string; hex: string; ascii: string }[];
}

export interface UniversalFileItem {
  id: string;
  name: string;
  extension: string;
  category: FileCategory;
  sizeFormatted: string;
  sizeBytes: number;
  /** Static fallback label, e.g. "2 hours ago" (sample files, older saves) */
  updatedAt: string;
  /** When the file was last created/edited/renamed (epoch ms) — drives live labels */
  touchedAt?: number;
  /** What happened at touchedAt: "Edited", "Created", "Renamed"… */
  touchedVerb?: string;
  source: 'Local Storage' | 'Canva Connect' | 'OneDrive' | 'Google Drive' | 'Device Upload';
  starred?: boolean;
  openLatencyMs: number;
  subtitle: string;
  wordData?: WordDocumentData;
  excelData?: ExcelSheetData[];
  pdfData?: PdfDocumentData;
  pptxData?: PptxSlideData[];
  canvaData?: CanvaDesignData;
  codeData?: CodeOrArchiveData;
  mediaBinaryData?: MediaOrBinaryData;
  rawBuffer?: ArrayBuffer;
  rawUri?: string;
}

export function detectFileCategory(filename: string, mimeType = ''): {
  category: FileCategory;
  extension: string;
} {
  const parts = filename.toLowerCase().split('.');
  const ext = parts.length > 1 ? parts[parts.length - 1] : '';

  if (['docx', 'doc', 'rtf', 'odt'].includes(ext)) {
    return { category: 'word', extension: ext.toUpperCase() };
  }
  if (['xlsx', 'xls', 'csv', 'tsv', 'ods'].includes(ext)) {
    return { category: 'excel', extension: ext.toUpperCase() };
  }
  if (['pdf', 'epub'].includes(ext) || mimeType === 'application/pdf') {
    return { category: 'pdf', extension: (ext || 'pdf').toUpperCase() };
  }
  if (['pptx', 'ppt', 'key', 'odp'].includes(ext)) {
    return { category: 'pptx', extension: ext.toUpperCase() };
  }
  if (['canva', 'svg', 'fig', 'ai', 'psd'].includes(ext)) {
    return { category: 'canva', extension: ext.toUpperCase() };
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return { category: 'archive', extension: ext.toUpperCase() };
  }
  if (
    [
      'json',
      'md',
      'txt',
      'xml',
      'yaml',
      'yml',
      'js',
      'ts',
      'tsx',
      'jsx',
      'py',
      'sql',
      'html',
      'css',
      'sh',
      'log',
      'ini',
      'env',
    ].includes(ext)
  ) {
    return { category: 'code', extension: ext.toUpperCase() };
  }
  if (
    ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'mp4', 'webm', 'mov', 'mp3', 'wav', 'ogg'].includes(ext) ||
    mimeType.startsWith('image/') ||
    mimeType.startsWith('video/') ||
    mimeType.startsWith('audio/')
  ) {
    return { category: 'media', extension: (ext || 'media').toUpperCase() };
  }
  return { category: 'binary', extension: (ext || 'BIN').toUpperCase() };
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

/** "just now", "5 min ago", "3 h ago", "yesterday", "12 Nov" */
export function relativeTime(ts: number, now = Date.now()): string {
  const diff = Math.max(0, now - ts);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const then = new Date(ts);
  const today = new Date(now);
  const sameDay = then.toDateString() === today.toDateString();
  if (sameDay) return `${Math.floor(min / 60)} h ago`;
  const yesterday = new Date(now - 86400000);
  if (then.toDateString() === yesterday.toDateString()) return 'yesterday';
  return then.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(then.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
  });
}

/** Human label for when a file last changed, kept fresh from its timestamp. */
export function whenLabel(file: UniversalFileItem): string {
  if (!file.touchedAt) return file.updatedAt;
  return `${file.touchedVerb || 'Updated'} ${relativeTime(file.touchedAt)}`;
}

/** Marks a file as changed right now. */
export function touchFile<T extends UniversalFileItem>(file: T, verb: string): T {
  return { ...file, touchedAt: Date.now(), touchedVerb: verb, updatedAt: `${verb} just now` };
}
