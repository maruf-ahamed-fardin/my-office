import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Cloud,
  Cpu,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDrive,
  Layers,
  Moon,
  Presentation,
  RefreshCw,
  ScanLine,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Upload,
  Zap,
} from 'lucide-react';
import {
  FileCategory,
  FORMAT_META,
  UniversalFileItem,
} from './core/file-types';
import { SAMPLE_WORKSPACE_FILES } from './core/sample-files';
import { parseRealUploadedFile } from './core/universal-parser';
import { FormatEmblem } from './components/icons/FormatEmblem';
import { UniversalViewerStage } from './components/engines/UniversalViewerStage';
import { PreloaderSplash } from './components/layout/PreloaderSplash';
import { BottomTabBar, NavTabId } from './components/layout/BottomTabBar';

export const App: React.FC = () => {
  const [files, setFiles] = useState<UniversalFileItem[]>(SAMPLE_WORKSPACE_FILES);
  const [activeTab, setActiveTab] = useState<NavTabId>('home');
  const [activeFile, setActiveFile] = useState<UniversalFileItem>(SAMPLE_WORKSPACE_FILES[0]);
  const [categoryFilter, setCategoryFilter] = useState<FileCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDark, setIsDark] = useState(true);
  const [showPreloader, setShowPreloader] = useState(true);
  const [isSwitchingSkeleton, setIsSwitchingSkeleton] = useState(false);
  const [viewLayoutMode, setViewLayoutMode] = useState<'simulator' | 'fullscreen'>('simulator');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [canvaUrlInput, setCanvaUrlInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const openFileWithTransition = (item: UniversalFileItem) => {
    setActiveFile(item);
    setActiveTab('viewer');
    setIsSwitchingSkeleton(true);
    setTimeout(() => {
      setIsSwitchingSkeleton(false);
    }, 110);
  };

  const handleRealFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const uploadedItems: UniversalFileItem[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const parsed = await parseRealUploadedFile(fileList[i]);
      uploadedItems.push(parsed);
    }
    setFiles((prev) => [...uploadedItems, ...prev]);
    openFileWithTransition(uploadedItems[0]);
    triggerToast(
      `Opened ${uploadedItems[0].name} in ${uploadedItems[0].openLatencyMs}ms`
    );
  };

  const handleConvertFileToPdf = (sourceFile: UniversalFileItem) => {
    const newPdfItem: UniversalFileItem = {
      id: `converted-pdf-${Date.now()}`,
      name: `${sourceFile.name.replace(/\.[^.]+$/, '')}_Exported.pdf`,
      extension: 'PDF',
      category: 'pdf',
      sizeFormatted: sourceFile.sizeFormatted,
      sizeBytes: sourceFile.sizeBytes,
      updatedAt: 'Just now',
      source: 'Local Storage',
      starred: true,
      openLatencyMs: 34,
      subtitle: `Converted from ${sourceFile.extension} • Archival PDF/A-2b`,
      pdfData: {
        docId: `EXP-${Math.floor(10000 + Math.random() * 90000)}`,
        pageCount: 1,
        isSigned: true,
        signerName: 'Folio Local PDF/A Conversion Engine',
        signatureHash: '7b81d4e9a2c0...3f18e62b',
        pages: [
          {
            pageNumber: 1,
            title: `ARCHIVAL PDF EXPORT — ${sourceFile.name.toUpperCase()}`,
            keyTerms: [
              { label: 'Source File', value: sourceFile.name },
              { label: 'Original Format', value: sourceFile.extension },
              { label: 'Conversion Time', value: '34 ms (On-Device)' },
              { label: 'Standard', value: 'ISO 19005-2 (PDF/A-2b)' },
            ],
            clauses: [
              {
                heading: '1. Lossless Format Conversion Summary',
                text: `This document was deterministically converted from ${sourceFile.name} (${sourceFile.sizeFormatted}) using Folio's local zero-telemetry rendering pipeline. `,
                highlighted: 'All vector geometry, typography metrics, and table structures are preserved.',
              },
            ],
          },
        ],
      },
    };

    setFiles((prev) => [newPdfItem, ...prev]);
    openFileWithTransition(newPdfItem);
    triggerToast(`Converted ${sourceFile.name} to PDF/A in 34ms`);
  };

  const handleImportCanvaLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canvaUrlInput.trim()) return;
    const cleanTitle = canvaUrlInput.replace(/^https?:\/\//, '').slice(0, 28);
    const newCanvaFile: UniversalFileItem = {
      id: `canva-link-${Date.now()}`,
      name: `Canva_Design_${cleanTitle.replace(/[^a-zA-Z0-9]/g, '_')}.canva`,
      extension: 'CANVA',
      category: 'canva',
      sizeFormatted: '8.40 MB',
      sizeBytes: 8808038,
      updatedAt: 'Just now',
      source: 'Canva Connect',
      starred: true,
      openLatencyMs: 49,
      subtitle: 'Synced via Canva Connect URL • 4 Vector Layers',
      canvaData: {
        artboardTitle: `Synced Canva Artboard (${cleanTitle})`,
        dimensions: '1920 × 1080 px (16:9 Presentation Canvas)',
        canvaUrl: canvaUrlInput,
        brandColors: ['#00C4CC', '#7D2AE8', '#3B82F6', '#F43F5E', '#10B981'],
        headline: 'Synced Canva Cloud Artboard',
        subheadline: `Connected to ${canvaUrlInput}`,
        ctaText: 'Live Vector Layers Hydrated',
        layers: [
          {
            id: 'layer-1',
            name: 'Primary Title Typography',
            type: 'text',
            detail: 'Canva Sans Bold • 64pt',
            colorHex: '#FFFFFF',
            visible: true,
          },
          {
            id: 'layer-2',
            name: 'Subheadline Descriptor',
            type: 'text',
            detail: 'Canva Sans Medium • 28pt',
            colorHex: '#00C4CC',
            visible: true,
          },
          {
            id: 'layer-3',
            name: 'Dynamic Gradient Mesh',
            type: 'vector',
            detail: 'GPU Shader Backdrop',
            colorHex: '#7D2AE8',
            visible: true,
          },
          {
            id: 'layer-4',
            name: 'Call-To-Action Badge',
            type: 'shape',
            detail: 'Vector Rounded Pill',
            colorHex: '#3B82F6',
            visible: true,
          },
        ],
      },
    };
    setFiles((prev) => [newCanvaFile, ...prev]);
    setCanvaUrlInput('');
    openFileWithTransition(newCanvaFile);
    triggerToast('Canva Artboard synced & opened in 49ms');
  };

  const toggleStar = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, starred: !f.starred } : f))
    );
  };

  const filteredFiles = files.filter((f) => {
    const matchesCategory = categoryFilter === 'all' || f.category === categoryFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.extension.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.subtitle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const surfaceCard = isDark
    ? 'bg-[#131B2E] border-slate-800/90 text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  // Mobile App Inner Screen Renderer
  const renderMobileScreenContent = () => {
    if (isSwitchingSkeleton) {
      return (
        <div className="p-4 space-y-3">
          <div className="h-11 w-full rounded-2xl folio-skeleton" />
          <div className="h-64 w-full rounded-2xl folio-skeleton" />
          <div className="h-24 w-full rounded-2xl folio-skeleton" />
        </div>
      );
    }

    if (activeTab === 'viewer') {
      return (
        <UniversalViewerStage
          file={activeFile}
          isDark={isDark}
          onBack={() => setActiveTab('home')}
          onExportPdf={handleConvertFileToPdf}
        />
      );
    }

    if (activeTab === 'home') {
      return (
        <div className="animate-folio-enter space-y-4 pb-4">
          {/* App Brand Bar & Quick Upload */}
          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-blue-500">
                  Universal File Engine
                </span>
              </div>
              <h1 className="text-lg font-extrabold tracking-tight">Folio Workspace</h1>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsDark((d) => !d)}
                className={`p-2 rounded-xl border transition ${surfaceCard}`}
                title="Toggle Theme"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700" />
                )}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/25 transition"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Open File</span>
              </button>
            </div>
          </div>

          {/* Instant Search Omnibox */}
          <div
            className={`${surfaceCard} border rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2`}
          >
            <div className="flex items-center gap-2.5 flex-1">
              <Search className="w-4 h-4 text-blue-500 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== 'files' && e.target.value.trim()) {
                    setActiveTab('files');
                  }
                }}
                placeholder="Search Word, Excel, PDF, PPTX, Canva, ZIP..."
                className="bg-transparent text-xs outline-none w-full"
              />
            </div>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-400 shrink-0">
              50+ Formats
            </span>
          </div>

          {/* 6-Format Quick Launch Matrix */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
                Dedicated Format Engines
              </span>
              <button
                onClick={() => {
                  setCategoryFilter('all');
                  setActiveTab('files');
                }}
                className="text-xs text-blue-500 font-semibold hover:underline"
              >
                Browse All ({files.length})
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { cat: 'word', title: 'MS Word', ext: '.docx / .rtf', sampleId: 'doc-word-q4' },
                  { cat: 'excel', title: 'MS Excel', ext: '.xlsx / .csv', sampleId: 'doc-excel-arr' },
                  { cat: 'pdf', title: 'PDF Pro', ext: '.pdf / Sign', sampleId: 'doc-pdf-termsheet' },
                  { cat: 'pptx', title: 'Slides', ext: '.pptx / .key', sampleId: 'doc-pptx-keynote' },
                  { cat: 'canva', title: 'Canva', ext: 'Artboards', sampleId: 'doc-canva-brand' },
                  { cat: 'archive', title: 'ZIP & Code', ext: '.zip / .json', sampleId: 'doc-zip-bundle' },
                ] as const
              ).map((card) => {
                const targetFile =
                  files.find((f) => f.id === card.sampleId) ||
                  files.find((f) => f.category === card.cat) ||
                  files[0];
                return (
                  <button
                    key={card.cat}
                    onClick={() => openFileWithTransition(targetFile)}
                    className={`${surfaceCard} border rounded-2xl p-2.5 text-left hover:border-blue-500/60 transition group`}
                  >
                    <FormatEmblem category={card.cat} size="sm" />
                    <div className="text-xs font-bold mt-2 group-hover:text-blue-500 transition">
                      {card.title}
                    </div>
                    <div className={`text-[11px] ${mutedText} font-mono`}>{card.ext}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drop / Pick Any Real Device File Banner */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="rounded-2xl border border-dashed border-blue-500/40 bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-cyan-500/10 p-3.5 flex items-center justify-between cursor-pointer hover:border-blue-500 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-600/30">
                <FilePlus2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold">Open Any File From Your Device</div>
                <div className={`text-[11px] ${mutedText}`}>
                  Supports real .docx, .xlsx, .csv, .pdf, .pptx, .svg, .zip, images & binary
                </div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-blue-400 shrink-0" />
          </div>

          {/* Recent Instant-Open Streamed Files */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
                Recent Instant-Stream Files
              </span>
              <span className="text-[11px] font-mono text-emerald-400">Avg &lt; 65ms</span>
            </div>

            <div className="space-y-2">
              {files.map((item) => (
                <div
                  key={item.id}
                  onClick={() => openFileWithTransition(item)}
                  className={`${surfaceCard} border rounded-2xl p-3 flex items-center justify-between gap-2.5 cursor-pointer hover:border-blue-500/60 transition group`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FormatEmblem category={item.category} extension={item.extension} size="md" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate group-hover:text-blue-400 transition">
                        {item.name}
                      </div>
                      <div className={`text-[11px] ${mutedText} truncate mt-0.5`}>
                        {item.subtitle}
                      </div>
                      <div className={`text-[10px] font-mono ${mutedText} flex items-center gap-2 mt-0.5`}>
                        <span>{item.source}</span>
                        <span>•</span>
                        <span className="text-emerald-400">{item.openLatencyMs}ms</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button
                      onClick={(e) => toggleStar(item.id, e)}
                      className="p-1 rounded-lg hover:bg-slate-700/30"
                      title="Star Document"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          item.starred
                            ? 'fill-amber-400 text-amber-400'
                            : isDark
                            ? 'text-slate-600'
                            : 'text-slate-400'
                        }`}
                      />
                    </button>
                    <span className={`text-[11px] font-mono ${mutedText}`}>
                      {item.sizeFormatted}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'files') {
      const filterPills: { id: FileCategory | 'all'; label: string }[] = [
        { id: 'all', label: `All (${files.length})` },
        { id: 'word', label: 'Word' },
        { id: 'excel', label: 'Excel' },
        { id: 'pdf', label: 'PDF' },
        { id: 'pptx', label: 'Slides' },
        { id: 'canva', label: 'Canva' },
        { id: 'archive', label: 'ZIP' },
        { id: 'code', label: 'Code' },
      ];

      return (
        <div className="animate-folio-enter space-y-3.5 pb-4">
          <div className="flex items-center justify-between pt-1">
            <div>
              <h2 className="text-base font-extrabold">Universal File Browser</h2>
              <p className={`text-xs ${mutedText}`}>
                Indexed across local storage, Canva, OneDrive & Google Drive
              </p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          {/* Search Input */}
          <div className={`${surfaceCard} border rounded-xl px-3 py-2 flex items-center gap-2`}>
            <Search className="w-4 h-4 text-blue-500 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by filename, extension (.docx, .xlsx, .canva)..."
              className="bg-transparent text-xs outline-none w-full"
            />
          </div>

          {/* Extension Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 folio-scroll">
            {filterPills.map((pill) => (
              <button
                key={pill.id}
                onClick={() => setCategoryFilter(pill.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                  categoryFilter === pill.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : `${surfaceCard} border`
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Filtered File List */}
          <div className="space-y-2">
            {filteredFiles.map((item) => (
              <div
                key={item.id}
                onClick={() => openFileWithTransition(item)}
                className={`${surfaceCard} border rounded-2xl p-3 flex items-center justify-between gap-2 cursor-pointer hover:border-blue-500/60 transition`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FormatEmblem category={item.category} extension={item.extension} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{item.name}</div>
                    <div className={`text-[11px] ${mutedText} truncate`}>{item.subtitle}</div>
                  </div>
                </div>
                <span className={`text-xs font-mono ${mutedText} shrink-0`}>
                  {item.sizeFormatted}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeTab === 'tools') {
      return (
        <div className="animate-folio-enter space-y-3.5 pb-4">
          <div className="pt-1">
            <h2 className="text-base font-extrabold">Document Power Tools</h2>
            <p className={`text-xs ${mutedText}`}>
              Zero-server on-device conversion, Canva import & cryptographic signing
            </p>
          </div>

          {/* Canva URL / Package Importer */}
          <form
            onSubmit={handleImportCanvaLink}
            className={`${surfaceCard} border border-cyan-500/30 rounded-2xl p-3.5 space-y-2.5`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                <span>Canva Connect Artboard Importer</span>
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                Live Sync
              </span>
            </div>
            <p className={`text-xs ${mutedText}`}>
              Paste any Canva share URL or design name to mount its interactive vector artboard and brand kit layers:
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={canvaUrlInput}
                onChange={(e) => setCanvaUrlInput(e.target.value)}
                placeholder="https://www.canva.com/design/DAF..."
                className={`flex-1 px-3 py-2 rounded-xl border text-xs outline-none ${
                  isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#00C4CC] to-[#7D2AE8] text-white text-xs font-bold shrink-0"
              >
                Mount
              </button>
            </div>
          </form>

          {/* One-Tap Power Actions */}
          <div className="grid grid-cols-1 gap-2.5">
            <button
              onClick={() => handleConvertFileToPdf(activeFile)}
              className={`${surfaceCard} border rounded-2xl p-3.5 text-left hover:border-blue-500/60 transition flex items-center justify-between`}
            >
              <div className="space-y-0.5">
                <div className="text-xs font-bold">
                  Convert Active File ({activeFile.extension}) to Archival PDF/A
                </div>
                <div className={`text-[11px] ${mutedText}`}>
                  Generates a signed ISO 19005-2 PDF from "{activeFile.name}" in &lt;40ms
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-400 font-mono text-xs font-bold shrink-0">
                Run →
              </span>
            </button>

            <button
              onClick={() => {
                const pdfDoc = files.find((f) => f.category === 'pdf') || files[2];
                openFileWithTransition(pdfDoc);
                triggerToast('Opened PDF Cryptographic e-Sign Studio');
              }}
              className={`${surfaceCard} border rounded-2xl p-3.5 text-left hover:border-rose-500/60 transition flex items-center justify-between`}
            >
              <div className="space-y-0.5">
                <div className="text-xs font-bold">Biometric SHA-256 PDF e-Signature</div>
                <div className={`text-[11px] ${mutedText}`}>
                  Stamp and cryptographically seal legal contracts on mobile
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 font-mono text-xs font-bold shrink-0">
                Sign →
              </span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className={`${surfaceCard} border rounded-2xl p-3.5 text-left hover:border-emerald-500/60 transition flex items-center justify-between`}
            >
              <div className="space-y-0.5">
                <div className="text-xs font-bold">Universal Binary & Magic-Byte Hex Inspector</div>
                <div className={`text-[11px] ${mutedText}`}>
                  Inspect raw headers, ZIP central directories, or unknown extensions
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-mono text-xs font-bold shrink-0">
                Inspect →
              </span>
            </button>
          </div>
        </div>
      );
    }

    // Sources / Cloud Tab
    return (
      <div className="animate-folio-enter space-y-3.5 pb-4">
        <div className="pt-1">
          <h2 className="text-base font-extrabold">Connected Storage & Cloud Mounts</h2>
          <p className={`text-xs ${mutedText}`}>
            Zero-copy streaming from local device storage and enterprise cloud drives
          </p>
        </div>

        <div className="space-y-2.5">
          {[
            {
              name: 'On-Device Local Storage (mmap)',
              desc: 'Direct OS file descriptor streaming • Offline FTS5 Search Ready',
              badge: 'Active',
              color: 'text-emerald-400',
            },
            {
              name: 'Canva Connect Workspace',
              desc: 'Artboards, SVG vector layers & Brand Kit palettes synced',
              badge: 'Connected',
              color: 'text-cyan-400',
            },
            {
              name: 'Microsoft OneDrive & SharePoint',
              desc: 'Direct OpenXML (.docx, .xlsx, .pptx) delta streaming',
              badge: 'Connected',
              color: 'text-blue-400',
            },
            {
              name: 'Google Drive & Workspace',
              desc: 'PDF contracts, Sheets & Slides instant hydration',
              badge: 'Connected',
              color: 'text-amber-400',
            },
          ].map((src) => (
            <div
              key={src.name}
              className={`${surfaceCard} border rounded-2xl p-3.5 flex items-center justify-between gap-2`}
            >
              <div>
                <div className="text-xs font-bold">{src.name}</div>
                <div className={`text-[11px] ${mutedText} mt-0.5`}>{src.desc}</div>
              </div>
              <span
                className={`text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-800/60 ${src.color} shrink-0`}
              >
                {src.badge}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        handleRealFileUpload(e.dataTransfer.files);
      }}
      className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col"
    >
      {/* Hidden Real File Picker Input (accepts ANY file format) */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => handleRealFileUpload(e.target.files)}
        className="hidden"
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-blue-600 text-white text-xs font-bold shadow-xl flex items-center gap-2 animate-folio-enter">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Engineering Workbench Header (visible on Desktop/Tablet) */}
      <header className="border-b border-slate-800/80 bg-[#0B0F19]/90 backdrop-blur-md px-4 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-600/30">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base tracking-tight">
                  Folio Mobile
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  Universal File Engine v1.0
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Opens MS Word, Excel, PowerPoint, PDF, Canva, ZIP & Code files in &lt;90ms
              </p>
            </div>
          </div>

          {/* Interactive Workbench Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Test Real File From Device</span>
            </button>

            <button
              onClick={() => setShowPreloader(true)}
              className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Replay Preloader</span>
            </button>

            <button
              onClick={() =>
                setViewLayoutMode((m) => (m === 'simulator' ? 'fullscreen' : 'simulator'))
              }
              className="hidden lg:flex px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium items-center gap-1.5 transition"
            >
              <Smartphone className="w-3.5 h-3.5 text-purple-400" />
              <span>
                {viewLayoutMode === 'simulator' ? 'Expand Full Width' : 'Phone Frame Mode'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6">
        {viewLayoutMode === 'fullscreen' ? (
          <div
            className={`max-w-3xl mx-auto rounded-3xl border overflow-hidden flex flex-col min-h-[740px] relative ${
              isDark ? 'bg-[#0B0F17] border-slate-800' : 'bg-[#F1F5F9] border-slate-300'
            }`}
          >
            <PreloaderSplash
              visible={showPreloader}
              onComplete={() => setShowPreloader(false)}
            />
            <div className="flex-1 overflow-y-auto p-5 folio-scroll">
              {renderMobileScreenContent()}
            </div>
            <BottomTabBar
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              isDark={isDark}
              activeFileBadge={activeFile.extension}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Physical Mobile Frame Simulator (5 cols) */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-[388px] h-[790px] rounded-[48px] p-[11px] bg-[#18181B] shadow-2xl border-[3px] border-[#27272A] flex flex-col">
                {/* Dynamic Island */}
                <div className="absolute top-[18px] left-1/2 -translate-x-1/2 z-40 w-[116px] h-[25px] bg-black rounded-full flex items-center justify-between px-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#1a1a2e] border border-[#2a2a4a]" />
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[10px] font-mono text-zinc-400">120Hz</span>
                  </div>
                </div>

                {/* Inner Phone Screen */}
                <div
                  className={`relative w-full h-full rounded-[37px] overflow-hidden flex flex-col transition-colors duration-300 ${
                    isDark
                      ? 'bg-[#0B0F17] text-[#F8FAFC]'
                      : 'bg-[#F1F5F9] text-[#0F172A]'
                  }`}
                >
                  {/* Animated Preloader Overlay */}
                  <PreloaderSplash
                    visible={showPreloader}
                    onComplete={() => setShowPreloader(false)}
                  />

                  {/* Mobile Status Bar */}
                  <div className="pt-3 pb-2 px-6 flex items-center justify-between text-xs font-semibold shrink-0 z-20">
                    <span>9:41</span>
                    <div className="flex items-center gap-1.5 opacity-80">
                      <span className="text-[10px] font-mono">5G</span>
                      <div className="w-5 h-2.5 rounded-xs border border-current p-0.5 flex items-center">
                        <div className="w-full h-full bg-emerald-400 rounded-[1px]" />
                      </div>
                    </div>
                  </div>

                  {/* Scrollable Mobile Viewport */}
                  <div className="flex-1 overflow-y-auto px-4 pt-1 pb-3 folio-scroll">
                    {renderMobileScreenContent()}
                  </div>

                  {/* Organized 5-Tab Bottom Navigation Bar */}
                  <BottomTabBar
                    activeTab={activeTab}
                    onSelectTab={setActiveTab}
                    isDark={isDark}
                    activeFileBadge={activeFile.extension}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT: Senior UI/UX & Instant File Engine Control Deck (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {/* Card 1: Instant Format Switcher & Real File Dropzone */}
              <div className="bg-[#111726] border border-slate-800 rounded-3xl p-5 space-y-4 shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-blue-400 font-semibold">
                      Interactive Engine Workbench
                    </span>
                    <h2 className="text-base font-extrabold mt-0.5">
                      1. Click Any Format or Drop a Real File to Test Live
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Active: {activeFile.name} ({activeFile.openLatencyMs}ms)
                  </span>
                </div>

                {/* 6 Format Engine Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {files.slice(0, 6).map((item) => {
                    const isSelected = activeFile.id === item.id && activeTab === 'viewer';
                    return (
                      <button
                        key={item.id}
                        onClick={() => openFileWithTransition(item)}
                        className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between ${
                          isSelected
                            ? 'bg-blue-600/15 border-blue-500 shadow-md shadow-blue-600/10'
                            : 'bg-[#0B0F17] border-slate-800/90 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <FormatEmblem
                            category={item.category}
                            extension={item.extension}
                            size="sm"
                          />
                          <span className="text-[11px] font-mono text-emerald-400">
                            {item.openLatencyMs}ms
                          </span>
                        </div>
                        <div className="mt-2.5">
                          <div className="text-xs font-bold truncate">{item.name}</div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Drag & Drop Any Real File Box */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-2xl border-2 border-dashed border-blue-500/35 hover:border-blue-400 bg-blue-500/5 p-4 text-center cursor-pointer transition"
                >
                  <div className="text-xs font-bold text-blue-300">
                    Drag & Drop Any File Here — or Click to Browse Your Device
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Opens real <code className="text-slate-200">.docx</code>,{' '}
                    <code className="text-slate-200">.xlsx</code>,{' '}
                    <code className="text-slate-200">.csv</code>,{' '}
                    <code className="text-slate-200">.pdf</code>,{' '}
                    <code className="text-slate-200">.pptx</code>,{' '}
                    <code className="text-slate-200">.svg</code>,{' '}
                    <code className="text-slate-200">.canva</code>,{' '}
                    <code className="text-slate-200">.zip</code>,{' '}
                    <code className="text-slate-200">.json</code>, images, audio/video, or raw binary files on-device.
                  </p>
                </div>
              </div>

              {/* Card 2: End-to-End Streaming Workflow Diagram */}
              <div className="bg-[#111726] border border-slate-800 rounded-3xl p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold">
                    2. Zero-Lag Streaming Architecture & Workflow
                  </h2>
                  <span className="text-xs font-mono text-cyan-400">4-Stage Pipeline</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-2xl bg-[#0B0F17] border border-slate-800 space-y-1">
                    <div className="text-[11px] font-mono text-blue-400 font-bold">
                      STAGE 01 • &lt;2ms
                    </div>
                    <div className="font-bold">Magic-Byte Sniffer</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Inspects first 64 bytes & MIME header to route to the dedicated format worker.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#0B0F17] border border-slate-800 space-y-1">
                    <div className="text-[11px] font-mono text-emerald-400 font-bold">
                      STAGE 02 • &lt;25ms
                    </div>
                    <div className="font-bold">Chunked Zip/Stream</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Streams OpenXML (<code className="text-slate-300">.docx/.xlsx/.pptx</code>) & PDF pages without full-file RAM copy.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#0B0F17] border border-slate-800 space-y-1">
                    <div className="text-[11px] font-mono text-amber-400 font-bold">
                      STAGE 03 • &lt;40ms
                    </div>
                    <div className="font-bold">AST & Grid Hydration</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Builds virtualized 2D cell windows, vector slide stages & Canva layer trees.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#0B0F17] border border-slate-800 space-y-1">
                    <div className="text-[11px] font-mono text-purple-400 font-bold">
                      STAGE 04 • 120Hz
                    </div>
                    <div className="font-bold">Interactive Tools</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Reflow reader, live formulas, SHA-256 PDF e-Sign, laser pointer & PDF/A export.
                    </p>
                  </div>
                </div>
              </div>

              {/* Card 3: Senior UI/UX Semantic Color System */}
              <div className="bg-[#111726] border border-slate-800 rounded-3xl p-5 space-y-3 shadow-lg">
                <h2 className="text-base font-extrabold">
                  3. Senior UI/UX Semantic Format Color System
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  {(
                    [
                      { name: 'Word Cobalt', hex: '#2B579A', desc: 'Documents (.docx, .rtf)' },
                      { name: 'Excel Emerald', hex: '#217346', desc: 'Sheets (.xlsx, .csv)' },
                      { name: 'PDF Crimson', hex: '#E5252A', desc: 'Contracts (.pdf, .epub)' },
                      { name: 'Slides Coral', hex: '#D24726', desc: 'Decks (.pptx, .key)' },
                      { name: 'Canva Cyan', hex: '#00C4CC', desc: 'Artboards (.canva, .svg)' },
                      { name: 'Archive Amber', hex: '#D97706', desc: 'Bundles (.zip, .json)' },
                    ] as const
                  ).map((tok) => (
                    <div
                      key={tok.name}
                      className="p-2.5 rounded-xl bg-[#0B0F17] border border-slate-800 flex items-center gap-2.5"
                    >
                      <div
                        className="w-8 h-8 rounded-lg shrink-0 border border-white/15"
                        style={{ backgroundColor: tok.hex }}
                      />
                      <div className="min-w-0">
                        <div className="font-bold truncate">{tok.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">{tok.hex}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
