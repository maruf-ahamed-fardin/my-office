import { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import {
  ScanFilterPreset,
  ScanPageLayout,
  ScanQualityPreset,
  touchFile,
  UniversalFileItem,
} from '../core/file-types';
import { SAMPLE_WORKSPACE_FILES } from '../core/sample-files';
import { parsePickedMobileAsset } from '../core/native-parser';
import {
  ConvertibleTargetFormat,
  convertUniversalFile,
  exportAndShareConvertedFile,
  mergeUniversalFilesToPdf,
  splitPdfSinglePage,
} from '../core/format-converter';
import {
  loadPersistedWorkspace,
  resetPersistedWorkspace,
  savePersistedWorkspace,
} from '../core/persistence';
import { DocumentTemplateSpec } from '../core/templates';
import { haptic } from '../core/haptics';
import {
  deleteImportedFile,
  persistBase64Image,
  persistImportedFile,
} from '../core/original-file';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

type Notify = (msg: string, tone?: 'success' | 'info' | 'error', action?: ToastAction) => void;

/** Splits "Report.final.docx" into ["Report.final", ".docx"] */
function splitExt(name: string): [string, string] {
  const m = name.match(/^(.*?)(\.[^.\s]{1,8})$/);
  return m && m[1] ? [m[1], m[2]] : [name, ''];
}

interface WorkspaceOptions {
  notify: Notify;
  /** Called whenever a file should be shown in the editor */
  onOpen: (file: UniversalFileItem) => void;
}

function buildBlankFile(format: ConvertibleTargetFormat): UniversalFileItem {
  const stamp = Math.floor(100 + Math.random() * 900);
  const now = Date.now();

  if (format === 'word') {
    return {
      id: `new-word-${now}`,
      name: `Untitled Document ${stamp}.docx`,
      extension: 'DOCX',
      category: 'word',
      sizeFormatted: '24.0 KB',
      sizeBytes: 24576,
      updatedAt: 'Created just now',
      source: 'Local Storage',
      starred: false,
      openLatencyMs: 12,
      subtitle: '1 page · Document',
      wordData: {
        title: 'Untitled Document',
        author: 'Folio Editor',
        wordCount: 42,
        pageCount: 1,
        confidentiality: 'DRAFT',
        sections: [
          {
            id: `sec-${now}-1`,
            heading: '1. Summary',
            level: 1,
            paragraphs: [
              'Tap Edit to change this text, add paragraphs and tables, or convert the document to PDF, slides or a spreadsheet.',
            ],
            table: {
              headers: ['Deliverable', 'Owner', 'Status'],
              rows: [
                ['Core Architecture', 'Engineering', 'In Progress'],
                ['Release Milestone', 'Product', 'Scheduled'],
              ],
            },
          },
        ],
      },
    };
  }

  if (format === 'pdf') {
    return {
      id: `new-pdf-${now}`,
      name: `Untitled PDF ${stamp}.pdf`,
      extension: 'PDF',
      category: 'pdf',
      sizeFormatted: '48.0 KB',
      sizeBytes: 49152,
      updatedAt: 'Created just now',
      source: 'Local Storage',
      starred: false,
      openLatencyMs: 14,
      subtitle: '1 page · PDF',
      pdfData: {
        docId: `DOC-${stamp}`,
        pageCount: 1,
        isSigned: false,
        signerName: '',
        signatureHash: '8a41f09c...e27b4410',
        pages: [
          {
            pageNumber: 1,
            title: 'Untitled PDF',
            keyTerms: [
              { label: 'Effective Date', value: 'November 2026' },
              { label: 'Status', value: 'Draft' },
            ],
            clauses: [
              {
                heading: '1. Scope & Terms',
                text: 'Tap Edit to change this page, add terms and clauses, add pages, or sign the document.',
              },
            ],
          },
        ],
      },
    };
  }

  if (format === 'pptx') {
    return {
      id: `new-pptx-${now}`,
      name: `Untitled Presentation ${stamp}.pptx`,
      extension: 'PPTX',
      category: 'pptx',
      sizeFormatted: '64.0 KB',
      sizeBytes: 65536,
      updatedAt: 'Created just now',
      source: 'Local Storage',
      starred: false,
      openLatencyMs: 15,
      subtitle: '1 slide · Presentation',
      pptxData: [
        {
          slideNumber: 1,
          layout: 'title',
          kicker: 'SLIDE 01',
          title: 'Presentation Title',
          subtitle: 'Tap Edit to customize titles, bullets and speaker notes',
          bullets: ['Key objective and milestone overview', 'Convert to PDF or Word at any time'],
          metricBadge: '16:9',
          speakerNotes: 'Speaker notes for slide 1.',
          accentGradient: '',
        },
      ],
    };
  }

  return {
    id: `new-xlsx-${now}`,
    name: `Untitled Spreadsheet ${stamp}.xlsx`,
    extension: 'XLSX',
    category: 'excel',
    sizeFormatted: '32.0 KB',
    sizeBytes: 32768,
    updatedAt: 'Created just now',
    source: 'Local Storage',
    starred: false,
    openLatencyMs: 12,
    subtitle: '1 sheet · Spreadsheet',
    excelData: [
      {
        name: 'Sheet 1',
        columns: ['Item', 'Q1', 'Q2', 'Status'],
        rows: [
          ['Revenue', '$125,000', '$160,000', 'Verified'],
          ['Expenses', '$45,000', '$52,000', 'Audited'],
          ['Total Net', '$80,000', '$108,000', 'Active'],
        ],
        formulas: { '2-1': '=B2-B3', '2-2': '=C2-C3' },
        summaryMetrics: [
          { label: 'Net Output', value: '$108,000', delta: '+35% QoQ', positive: true },
          { label: 'Status', value: 'Live', delta: 'Ready', positive: true },
        ],
      },
    ],
  };
}

const FORMAT_NOUN: Record<ConvertibleTargetFormat, string> = {
  word: 'document',
  pdf: 'PDF',
  pptx: 'presentation',
  excel: 'spreadsheet',
};

export function useWorkspace({ notify, onOpen }: WorkspaceOptions) {
  const [files, setFiles] = useState<UniversalFileItem[]>(SAMPLE_WORKSPACE_FILES);
  const [hydrated, setHydrated] = useState(false);
  const [activeFile, setActiveFile] = useState<UniversalFileItem>(SAMPLE_WORKSPACE_FILES[0]);

  useEffect(() => {
    let mounted = true;
    loadPersistedWorkspace(SAMPLE_WORKSPACE_FILES).then((loaded) => {
      if (!mounted) return;
      if (loaded && loaded.length > 0) {
        setFiles(loaded);
        setActiveFile(loaded[0]);
      }
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    savePersistedWorkspace(files);
  }, [files, hydrated]);

  // Keeps "recent" order honest: whatever was opened or changed last comes first
  const moveToFront = (list: UniversalFileItem[], id: string, replacement?: UniversalFileItem) => {
    const i = list.findIndex((f) => f.id === id);
    if (i < 0) return list;
    const item = replacement || list[i];
    if (i === 0 && !replacement) return list;
    return [item, ...list.slice(0, i), ...list.slice(i + 1)];
  };

  const open = (item: UniversalFileItem) => {
    setActiveFile(item);
    setFiles((prev) => moveToFront(prev, item.id));
    onOpen(item);
  };

  const addAndOpen = (raw: UniversalFileItem, msg: string) => {
    const verb = raw.updatedAt.replace(/\s*just now$/i, '').trim() || 'Added';
    const item = touchFile(raw, verb);
    setFiles((prev) => [item, ...prev]);
    open(item);
    haptic('success');
    notify(msg);
  };

  const updateFile = (edited: UniversalFileItem) => {
    const updated = touchFile(edited, 'Edited');
    setActiveFile(updated);
    setFiles((prev) => moveToFront(prev, updated.id, updated));
  };

  /** Replaces parsed data (e.g. text recovered by the renderer) without counting as an edit. */
  const enrichFile = (id: string, patch: Partial<UniversalFileItem>) => {
    const apply = (f: UniversalFileItem) => (f.id === id ? { ...f, ...patch } : f);
    setFiles((prev) => prev.map(apply));
    setActiveFile((prev) => apply(prev));
  };

  const createNew = (format: ConvertibleTargetFormat) => {
    addAndOpen(buildBlankFile(format), `New ${FORMAT_NOUN[format]} created`);
  };

  const pickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets || result.assets.length === 0) return;
      const asset = result.assets[0];
      const parsed = await parsePickedMobileAsset({
        name: asset.name,
        size: asset.size,
        uri: asset.uri,
        mimeType: asset.mimeType,
      });
      addAndOpen(parsed, `Opened ${parsed.name}`);
    } catch {
      notify('Could not open that file', 'error');
    }
  };

  const scanImage = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets || result.assets.length === 0) return;

      const asset = result.assets[0];
      const stamp = Math.floor(100 + Math.random() * 900);
      const baseName = (asset.name || `Scan_${stamp}`).replace(/\.[^/.]+$/, '');
      const sizeBytes = asset.size || 184320;
      const sizeFormatted =
        sizeBytes > 1048576
          ? `${(sizeBytes / 1048576).toFixed(2)} MB`
          : `${(sizeBytes / 1024).toFixed(1)} KB`;

      const scanned: UniversalFileItem = {
        id: `scan-pdf-${Date.now()}`,
        name: `${baseName} Scan.pdf`,
        extension: 'PDF',
        category: 'pdf',
        sizeFormatted,
        sizeBytes,
        updatedAt: 'Scanned just now',
        source: 'Device Upload',
        starred: false,
        openLatencyMs: 18,
        subtitle: '1 page · Scanned PDF',
        pdfData: {
          docId: `SCAN-${stamp}`,
          pageCount: 1,
          isSigned: false,
          signerName: '',
          signatureHash: '7f92c10e...39a81d44',
          pages: [
            {
              pageNumber: 1,
              title: baseName,
              scanImageUri: asset.uri,
              keyTerms: [
                { label: 'Source image', value: asset.name || 'Camera' },
                { label: 'Enhancement', value: 'Magic Color' },
              ],
              clauses: [
                {
                  heading: 'Scanned page',
                  text: 'Tap Edit to add a transcription or notes before exporting to PDF or Word.',
                },
              ],
            },
          ],
        },
      };
      addAndOpen(scanned, 'Scan saved as PDF');
    } catch {
      notify('Could not read that image', 'error');
    }
  };

  const createScannedPdf = async (opts: {
    title: string;
    pages: {
      id: string;
      uri: string;
      rawUri?: string;
      name: string;
      rotation: number;
      filter: ScanFilterPreset;
      ocrText?: string;
      signatureUri?: string | null;
      sizeBytes?: number;
    }[];
    layout: ScanPageLayout;
    quality?: ScanQualityPreset;
    exportImmediately?: boolean;
  }) => {
    if (!opts.pages.length) return;
    const now = Date.now();
    const stamp = Math.floor(100 + Math.random() * 900);
    const baseTitle = (opts.title || `Scan ${stamp}`).replace(/\.pdf$/i, '').trim() || `Scan ${stamp}`;
    const fileName = `${baseTitle}.pdf`;
    const id = `scan-pdf-${now}`;

    let computedTotalBytes = 0;

    const persistedPages = await Promise.all(
      opts.pages.map(async (pg, idx) => {
        let safeUri = pg.uri;
        let pageBytes = pg.sizeBytes || 184320;
        try {
          if (pg.uri.startsWith('data:')) {
            const saved = await persistBase64Image(
              pg.uri,
              pg.name || `scan-page-${idx + 1}.jpg`,
              `${id}-p${idx + 1}`,
              'image/jpeg'
            );
            safeUri = saved.uri;
            pageBytes = saved.sizeBytes;
          } else {
            safeUri = await persistImportedFile(
              pg.uri,
              pg.name || `scan-page-${idx + 1}.jpg`,
              `${id}-p${idx + 1}`
            );
          }
        } catch {
          safeUri = pg.uri;
        }

        let safeOriginalUri: string | undefined;
        if (pg.rawUri) {
          try {
            safeOriginalUri = pg.rawUri.startsWith('data:')
              ? (await persistBase64Image(pg.rawUri, `raw-${idx + 1}.jpg`, `${id}-raw${idx + 1}`)).uri
              : await persistImportedFile(pg.rawUri, `raw-${idx + 1}.jpg`, `${id}-raw${idx + 1}`);
          } catch {
            safeOriginalUri = pg.rawUri;
          }
        } else if (pg.uri.startsWith('data:')) {
          // Mark as pixel-baked so PDF exporter doesn't double-apply CSS filters
          safeOriginalUri = safeUri;
        }

        computedTotalBytes += pageBytes;
        const cleanOcr = pg.ocrText?.trim();

        return {
          pageNumber: idx + 1,
          title:
            opts.pages.length === 1
              ? baseTitle
              : `${baseTitle} — Page ${idx + 1}`,
          scanImageUri: safeUri,
          scanOriginalUri: safeOriginalUri,
          scanRotation: pg.rotation,
          scanFilter: pg.filter,
          ocrText: cleanOcr || undefined,
          signatureImageUri: pg.signatureUri ? 'baked' : undefined,
          keyTerms: [
            { label: 'Source', value: pg.name || `Page ${idx + 1}` },
            { label: 'Filter', value: pg.filter },
            ...(opts.quality ? [{ label: 'Quality', value: opts.quality.toUpperCase() }] : []),
          ],
          clauses: cleanOcr
            ? [
                {
                  heading: `Recognized Text (Page ${idx + 1})`,
                  text: cleanOcr,
                },
              ]
            : [
                {
                  heading: `Page ${idx + 1}`,
                  text: 'Tap Edit to add a transcription or notes before exporting to PDF or Word.',
                },
              ],
        };
      })
    );

    const totalBytes = Math.max(1024, computedTotalBytes);
    const sizeFormatted =
      totalBytes > 1048576
        ? `${(totalBytes / 1048576).toFixed(2)} MB`
        : `${Math.max(1, totalBytes / 1024).toFixed(1)} KB`;

    const hasSignedPage = opts.pages.some((p) => Boolean(p.signatureUri));

    const scanned: UniversalFileItem = {
      id,
      name: fileName,
      extension: 'PDF',
      category: 'pdf',
      sizeFormatted,
      sizeBytes: totalBytes,
      updatedAt: 'Scanned just now',
      source: 'Device Upload',
      starred: false,
      openLatencyMs: 16,
      subtitle: `${persistedPages.length} ${persistedPages.length === 1 ? 'page' : 'pages'} · Scanned PDF`,
      pdfData: {
        docId: `SCAN-${stamp}`,
        pageCount: persistedPages.length,
        isSigned: hasSignedPage,
        signerName: hasSignedPage ? 'Hand-signed on scan' : '',
        signatureHash: '7f92c10e...39a81d44',
        scanLayout: opts.layout,
        scanQuality: opts.quality || 'hd',
        pages: persistedPages,
      },
    };

    addAndOpen(
      scanned,
      `Created ${fileName} (${persistedPages.length} ${persistedPages.length === 1 ? 'page' : 'pages'})`
    );

    if (opts.exportImmediately) {
      const res = await exportAndShareConvertedFile(scanned, 'pdf');
      notify(res.message, res.success ? 'success' : 'error');
    }
  };

  const fromTemplate = (tpl: DocumentTemplateSpec) => {
    addAndOpen(tpl.buildFile(), `${tpl.title} created`);
  };

  const mergeToPdf = (ids: string[]) => {
    const selected = files.filter((f) => ids.includes(f.id));
    if (selected.length < 2) {
      notify('Select at least 2 files to merge', 'info');
      return;
    }
    const merged = mergeUniversalFilesToPdf(selected);
    addAndOpen(merged, `Merged ${selected.length} files into one PDF`);
  };

  const splitPage = (source: UniversalFileItem, pageIndex: number) => {
    addAndOpen(splitPdfSinglePage(source, pageIndex), `Page ${pageIndex + 1} extracted`);
  };

  const toggleStar = (id: string) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, starred: !f.starred } : f)));
    setActiveFile((prev) => (prev.id === id ? { ...prev, starred: !prev.starred } : prev));
  };

  const deleteFile = (id: string) => {
    if (files.length <= 1) {
      notify('Keep at least one file in your workspace', 'info');
      return;
    }
    const index = files.findIndex((f) => f.id === id);
    if (index < 0) return;
    const target = files[index];
    const remaining = files.filter((f) => f.id !== id);
    setFiles(remaining);
    if (activeFile.id === id) setActiveFile(remaining[0]);
    haptic('warning');
    notify(`Deleted ${target.name}`, 'info', {
      label: 'Undo',
      onPress: () => {
        setFiles((prev) => {
          if (prev.some((f) => f.id === target.id)) return prev;
          const next = [...prev];
          next.splice(Math.min(index, next.length), 0, target);
          return next;
        });
        haptic('success');
        notify(`Restored ${target.name}`);
      },
    });
  };

  const renameFile = (id: string, rawName: string) => {
    const typed = rawName.trim();
    const current = files.find((f) => f.id === id);
    if (!typed || !current) return false;
    const [, oldExt] = splitExt(current.name);
    const [, typedExt] = splitExt(typed);
    const name = typedExt ? typed : `${typed}${oldExt}`;
    if (name === current.name) return true;
    const apply = (f: UniversalFileItem) =>
      f.id === id ? touchFile({ ...f, name }, 'Renamed') : f;
    setFiles((prev) => prev.map(apply));
    setActiveFile((prev) => apply(prev));
    notify(`Renamed to ${name}`);
    return true;
  };

  const duplicateFile = (id: string) => {
    const index = files.findIndex((f) => f.id === id);
    if (index < 0) return;
    const src = files[index];
    const [base, ext] = splitExt(src.name);
    let name = `${base} copy${ext}`;
    let n = 2;
    while (files.some((f) => f.name === name)) name = `${base} copy ${n++}${ext}`;
    const copy: UniversalFileItem = touchFile(
      {
        ...src,
        id: `${src.id.split('~')[0]}~copy-${Date.now()}`,
        name,
        starred: false,
      },
      'Duplicated'
    );
    setFiles((prev) => {
      const i = prev.findIndex((f) => f.id === id);
      const next = [...prev];
      next.splice(i < 0 ? 0 : i + 1, 0, copy);
      return next;
    });
    haptic('success');
    notify(`Created ${name}`);
  };


  const resetWorkspace = async () => {
    // Imported originals would otherwise stay on disk with nothing pointing at them
    const stored = new Set(files.map((f) => f.rawUri).filter((u): u is string => !!u));
    stored.forEach((u) => deleteImportedFile(u));
    await resetPersistedWorkspace(SAMPLE_WORKSPACE_FILES);
    setFiles(SAMPLE_WORKSPACE_FILES);
    setActiveFile(SAMPLE_WORKSPACE_FILES[0]);
    notify('Workspace restored to sample files');
  };

  const convert = (source: UniversalFileItem, target: ConvertibleTargetFormat) => {
    const converted = convertUniversalFile(source, target);
    addAndOpen(converted, `Converted to ${converted.extension}`);
  };

  const convertAndExport = async (source: UniversalFileItem, target: ConvertibleTargetFormat) => {
    notify(`Preparing ${target.toUpperCase()}…`, 'info');
    const converted = touchFile(convertUniversalFile(source, target), 'Created');
    setFiles((prev) => [converted, ...prev]);
    const res = await exportAndShareConvertedFile(converted, target);
    notify(res.message);
  };

  const importDesignUrl = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    const clean = trimmed.replace(/^https?:\/\//i, '').slice(0, 22);
    const design: UniversalFileItem = {
      id: `canva-${Date.now()}`,
      name: `Design ${clean.replace(/[^a-zA-Z0-9]/g, '_')}.canva`,
      extension: 'SVG',
      category: 'canva',
      sizeFormatted: '9.20 MB',
      sizeBytes: 9646899,
      updatedAt: 'Just now',
      source: 'Canva Connect',
      starred: false,
      openLatencyMs: 38,
      subtitle: '4 layers · Design',
      canvaData: {
        artboardTitle: `Design (${clean})`,
        dimensions: '1080 × 1350 px',
        canvaUrl: trimmed,
        brandColors: ['#18181B', '#6E5CF6', '#10B981', '#F59E0B', '#EF4444'],
        headline: 'Imported Design',
        subheadline: `Source: ${trimmed}`,
        ctaText: 'Export PDF',
        layers: [
          { id: 'layer-1', name: 'Headline', type: 'text', detail: 'Bold · 64pt', colorHex: '#FAFAFA', visible: true },
          { id: 'layer-2', name: 'Subheadline', type: 'text', detail: 'Regular · 24pt', colorHex: '#A1A1AA', visible: true },
          { id: 'layer-3', name: 'Background grid', type: 'vector', detail: 'SVG path group', colorHex: '#6E5CF6', visible: true },
          { id: 'layer-4', name: 'Call to action', type: 'shape', detail: 'Auto-layout frame', colorHex: '#10B981', visible: true },
        ],
      },
    };
    addAndOpen(design, 'Design imported');
  };

  return {
    files,
    activeFile,
    open,
    updateFile,
    enrichFile,
    createNew,
    pickFile,
    scanImage,
    createScannedPdf,
    fromTemplate,
    mergeToPdf,
    splitPage,
    toggleStar,
    deleteFile,
    renameFile,
    duplicateFile,
    resetWorkspace,
    convert,
    convertAndExport,
    importDesignUrl,
  };
}

export type Workspace = ReturnType<typeof useWorkspace>;
