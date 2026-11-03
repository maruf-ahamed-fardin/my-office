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
  formulas?: Record<string, string>; // e.g., "C6": "=SUM(C1:C5)"
  summaryMetrics?: { label: string; value: string; delta: string; positive: boolean }[];
}

export interface PdfDocumentData {
  objectUrl?: string; // If loaded from a real user PDF file
  docId: string;
  pageCount: number;
  isSigned: boolean;
  signerName?: string;
  signatureHash?: string;
  pages: {
    pageNumber: number;
    title: string;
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
  updatedAt: string;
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
}

export interface FormatStyleMeta {
  label: string;
  shortBadge: string;
  primaryHex: string;
  bgTintClass: string;
  textClass: string;
  borderClass: string;
  solidBgClass: string;
}

export const FORMAT_META: Record<FileCategory, FormatStyleMeta> = {
  word: {
    label: 'MS Word',
    shortBadge: 'DOCX',
    primaryHex: '#2B579A',
    bgTintClass: 'bg-[#2B579A]/15',
    textClass: 'text-[#60A5FA]',
    borderClass: 'border-[#2B579A]/40',
    solidBgClass: 'bg-[#2B579A]',
  },
  excel: {
    label: 'MS Excel',
    shortBadge: 'XLSX',
    primaryHex: '#217346',
    bgTintClass: 'bg-[#217346]/15',
    textClass: 'text-[#34D399]',
    borderClass: 'border-[#217346]/40',
    solidBgClass: 'bg-[#217346]',
  },
  pdf: {
    label: 'Adobe PDF',
    shortBadge: 'PDF',
    primaryHex: '#E5252A',
    bgTintClass: 'bg-[#E5252A]/15',
    textClass: 'text-[#FB7185]',
    borderClass: 'border-[#E5252A]/40',
    solidBgClass: 'bg-[#E5252A]',
  },
  pptx: {
    label: 'PowerPoint',
    shortBadge: 'PPTX',
    primaryHex: '#D24726',
    bgTintClass: 'bg-[#D24726]/15',
    textClass: 'text-[#FB923C]',
    borderClass: 'border-[#D24726]/40',
    solidBgClass: 'bg-[#D24726]',
  },
  canva: {
    label: 'Canva Design',
    shortBadge: 'CANVA',
    primaryHex: '#00C4CC',
    bgTintClass: 'bg-cyan-500/15',
    textClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/40',
    solidBgClass: 'bg-gradient-to-br from-[#00C4CC] to-[#7D2AE8]',
  },
  code: {
    label: 'Code & Spec',
    shortBadge: 'CODE',
    primaryHex: '#7C3AED',
    bgTintClass: 'bg-purple-500/15',
    textClass: 'text-purple-300',
    borderClass: 'border-purple-500/40',
    solidBgClass: 'bg-purple-600',
  },
  archive: {
    label: 'Archive Pack',
    shortBadge: 'ZIP',
    primaryHex: '#D97706',
    bgTintClass: 'bg-amber-500/15',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-500/40',
    solidBgClass: 'bg-amber-600',
  },
  media: {
    label: 'Studio Media',
    shortBadge: 'MEDIA',
    primaryHex: '#EC4899',
    bgTintClass: 'bg-pink-500/15',
    textClass: 'text-pink-300',
    borderClass: 'border-pink-500/40',
    solidBgClass: 'bg-pink-600',
  },
  binary: {
    label: 'Universal Binary',
    shortBadge: 'HEX',
    primaryHex: '#64748B',
    bgTintClass: 'bg-slate-500/15',
    textClass: 'text-slate-300',
    borderClass: 'border-slate-500/40',
    solidBgClass: 'bg-slate-600',
  },
};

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

