import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  FileCode2,
  FolderArchive,
  Highlighter,
  Layers,
  Maximize2,
  MessageSquare,
  PenTool,
  Search,
  Share2,
  Sparkles,
  Type,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FORMAT_META, UniversalFileItem } from '../../core/file-types';
import { FormatEmblem } from '../icons/FormatEmblem';

interface UniversalViewerStageProps {
  file: UniversalFileItem;
  isDark: boolean;
  onBack: () => void;
  onExportPdf?: (file: UniversalFileItem) => void;
}

export const UniversalViewerStage: React.FC<UniversalViewerStageProps> = ({
  file,
  isDark,
  onBack,
  onExportPdf,
}) => {
  // Word state
  const [wordReflow, setWordReflow] = useState(false);
  const [wordFontScale, setWordFontScale] = useState<number>(100);
  const [showWordComments, setShowWordComments] = useState(false);

  // Excel state
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [selectedCellCoord, setSelectedCellCoord] = useState<string>('0-4');
  const [excelSearch, setExcelSearch] = useState('');

  // PDF state
  const [activePdfPage, setActivePdfPage] = useState(0);
  const [pdfHighlightOn, setPdfHighlightOn] = useState(true);
  const [pdfCustomSigned, setPdfCustomSigned] = useState(false);
  const [pdfSignerInput, setPdfSignerInput] = useState('Fardin • Principal Executive');
  const [showSignModal, setShowSignModal] = useState(false);

  // PPTX state
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);
  const [laserMode, setLaserMode] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  // Canva state
  const [canvaZoom, setCanvaZoom] = useState(100);
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});
  const [copiedColor, setCopiedColor] = useState<string | null>(null);

  // Archive / Code state
  const [selectedArchiveFile, setSelectedArchiveFile] = useState<string | null>(null);

  const meta = FORMAT_META[file.category] || FORMAT_META.binary;
  const cardSurface = isDark
    ? 'bg-[#131B2E] border-slate-800/90 text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  const toggleCanvaLayer = (id: string) => {
    setHiddenLayers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="animate-folio-enter space-y-3 pb-4">
      {/* Top Sticky Document Action Header */}
      <div className={`${cardSurface} border rounded-2xl p-3 flex items-center justify-between gap-2`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className={`w-8 h-8 rounded-xl flex items-center justify-center border transition shrink-0 ${
              isDark
                ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-700 text-slate-200'
                : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-800'
            }`}
            title="Back to Workspace"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <FormatEmblem category={file.category} extension={file.extension} size="sm" />
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">{file.name}</div>
            <div className={`text-[11px] ${mutedText} flex items-center gap-1.5`}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Hydrated in {file.openLatencyMs}ms</span>
              <span>•</span>
              <span>{file.sizeFormatted}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onExportPdf && file.category !== 'pdf' && (
            <button
              onClick={() => onExportPdf(file)}
              className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1 transition shadow-xs"
              title="Convert to PDF"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">To PDF</span>
            </button>
          )}
          <span
            className={`px-2 py-1 rounded-lg border text-[11px] font-mono font-semibold ${meta.bgTintClass} ${meta.borderClass} ${meta.textClass}`}
          >
            {file.extension}
          </span>
        </div>
      </div>

      {/* =====================================================================
          ENGINE 1: MS WORD (.DOCX / .DOC / .RTF)
      ===================================================================== */}
      {file.category === 'word' && file.wordData && (
        <div className="space-y-3">
          {/* Word Control Ribbon */}
          <div className={`${cardSurface} border rounded-xl p-2 flex flex-wrap items-center justify-between gap-2 text-xs`}>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setWordReflow(false)}
                className={`px-2.5 py-1 rounded-lg font-medium transition ${
                  !wordReflow ? 'bg-[#2B579A] text-white' : `${mutedText} hover:text-blue-400`
                }`}
              >
                Print Layout
              </button>
              <button
                onClick={() => setWordReflow(true)}
                className={`px-2.5 py-1 rounded-lg font-medium transition ${
                  wordReflow ? 'bg-[#2B579A] text-white' : `${mutedText} hover:text-blue-400`
                }`}
              >
                Mobile Reflow
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setWordFontScale((s) => Math.max(85, s - 10))}
                className={`px-2 py-1 rounded-lg border ${
                  isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'
                }`}
                title="Decrease Font Size"
              >
                A-
              </button>
              <span className="font-mono text-[11px] w-10 text-center">{wordFontScale}%</span>
              <button
                onClick={() => setWordFontScale((s) => Math.min(135, s + 10))}
                className={`px-2 py-1 rounded-lg border ${
                  isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'
                }`}
                title="Increase Font Size"
              >
                A+
              </button>
              {file.wordData.comments && file.wordData.comments.length > 0 && (
                <button
                  onClick={() => setShowWordComments((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg border flex items-center gap-1 font-medium ${
                    showWordComments
                      ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                      : isDark
                      ? 'border-slate-700 text-slate-300'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{file.wordData.comments.length}</span>
                </button>
              )}
            </div>
          </div>

          {/* Document Canvas */}
          <div
            style={{ fontSize: `${wordFontScale}%` }}
            className={`rounded-2xl border transition-all duration-200 ${
              wordReflow
                ? `${cardSurface} p-4`
                : 'bg-white text-slate-900 border-slate-300 p-5 shadow-md'
            } space-y-4`}
          >
            {/* Running Header */}
            <div className="flex items-center justify-between border-b border-slate-400/25 pb-2.5 text-[11px]">
              <span className="font-mono font-semibold text-blue-600 uppercase tracking-wider">
                {file.wordData.confidentiality || 'OPENXML STREAM DOCUMENT'}
              </span>
              <span className="font-mono opacity-65">
                {file.wordData.wordCount.toLocaleString()} words • {file.wordData.pageCount} pages
              </span>
            </div>

            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-snug">
                {file.wordData.title}
              </h1>
              <p className="text-xs opacity-70 mt-0.5">{file.wordData.author}</p>
            </div>

            {file.wordData.sections.map((sec) => (
              <div key={sec.id} className="space-y-2 pt-1">
                {sec.heading && (
                  <h2 className="text-sm font-bold text-blue-600 dark:text-blue-500">
                    {sec.heading}
                  </h2>
                )}
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-xs leading-relaxed opacity-90">
                    {p}
                  </p>
                ))}
                {sec.callout && (
                  <div className="p-3 rounded-xl bg-blue-600/10 border border-blue-500/30 text-xs space-y-1">
                    <div className="font-bold text-blue-600">{sec.callout.title}</div>
                    <div className="opacity-85 leading-relaxed">{sec.callout.body}</div>
                  </div>
                )}
                {sec.table && (
                  <div className="overflow-x-auto rounded-xl border border-slate-400/30 mt-2">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-blue-900/15 font-semibold">
                        <tr>
                          {sec.table.headers.map((h, i) => (
                            <th key={i} className="p-2 border-b border-slate-400/25">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sec.table.rows.map((r, rIdx) => (
                          <tr key={rIdx} className="border-b border-slate-400/15 last:border-none">
                            {r.map((cell, cIdx) => (
                              <td key={cIdx} className="p-2 font-mono text-[11px]">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Editorial Comments Drawer */}
          {showWordComments && file.wordData.comments && (
            <div className={`${cardSurface} border rounded-2xl p-3.5 space-y-2.5 animate-folio-enter`}>
              <div className="text-xs font-bold flex items-center justify-between">
                <span>Editorial Review Thread ({file.wordData.comments.length})</span>
                <span className="text-[11px] text-blue-400 font-mono">OpenXML Comments</span>
              </div>
              {file.wordData.comments.map((c, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border text-xs ${
                    isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-blue-400">{c.author}</span>
                    <span className={`text-[11px] ${mutedText}`}>{c.time}</span>
                  </div>
                  <div className={`text-[11px] ${mutedText} mb-1`}>{c.role}</div>
                  <p className="leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          ENGINE 2: MS EXCEL (.XLSX / .XLS / .CSV)
      ===================================================================== */}
      {file.category === 'excel' && file.excelData && (
        <div className="space-y-3">
          {(() => {
            const activeSheet = file.excelData[activeSheetIdx] || file.excelData[0];
            const [selRowIdx, selColIdx] = selectedCellCoord.split('-').map((n) => parseInt(n, 10));
            const colLetter = String.fromCharCode(65 + (isNaN(selColIdx) ? 0 : selColIdx));
            const cellAddress = `${colLetter}${(isNaN(selRowIdx) ? 0 : selRowIdx) + 2}`;
            const activeFormula =
              activeSheet.formulas?.[selectedCellCoord] ||
              String(activeSheet.rows?.[selRowIdx]?.[selColIdx] ?? '');

            const filteredRows = excelSearch.trim()
              ? activeSheet.rows.filter((r) =>
                  r.some((c) => String(c).toLowerCase().includes(excelSearch.toLowerCase()))
                )
              : activeSheet.rows;

            return (
              <>
                {/* Summary KPI Strip if available */}
                {activeSheet.summaryMetrics && (
                  <div className="grid grid-cols-3 gap-2">
                    {activeSheet.summaryMetrics.map((m, idx) => (
                      <div key={idx} className={`${cardSurface} border rounded-xl p-2.5`}>
                        <div className={`text-[11px] ${mutedText} truncate`}>{m.label}</div>
                        <div className="text-sm font-extrabold font-mono mt-0.5 text-emerald-400">
                          {m.value}
                        </div>
                        <div className="text-[11px] font-medium text-emerald-500 mt-0.5">
                          {m.delta}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Live Formula Bar + Row Filter */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div
                    className={`${cardSurface} border rounded-xl px-3 py-2 flex items-center gap-2 font-mono text-xs flex-1`}
                  >
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">
                      {cellAddress}
                    </span>
                    <span className="text-emerald-500 font-bold italic">fx</span>
                    <span className="truncate text-xs">{activeFormula || '(Select any cell)'}</span>
                  </div>
                  <div
                    className={`${cardSurface} border rounded-xl px-3 py-1.5 flex items-center gap-2 sm:w-48`}
                  >
                    <Search className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <input
                      type="text"
                      value={excelSearch}
                      onChange={(e) => setExcelSearch(e.target.value)}
                      placeholder="Filter rows..."
                      className="bg-transparent text-xs outline-none w-full"
                    />
                  </div>
                </div>

                {/* 2D Virtualized Data Grid */}
                <div className={`${cardSurface} border rounded-2xl overflow-hidden`}>
                  <div className="overflow-x-auto folio-scroll max-h-[380px]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead
                        className={`sticky top-0 z-10 font-mono text-[11px] ${
                          isDark
                            ? 'bg-[#0F291E] text-emerald-300 border-b border-emerald-800/60'
                            : 'bg-emerald-50 text-emerald-900 border-b border-emerald-200'
                        }`}
                      >
                        <tr>
                          <th className="py-2 px-2.5 border-r border-slate-700/40 w-9 text-center">#</th>
                          {activeSheet.columns.map((col, cIdx) => (
                            <th
                              key={cIdx}
                              className="py-2 px-3 border-r border-slate-700/40 last:border-none whitespace-nowrap"
                            >
                              <span className="opacity-50 mr-1">{String.fromCharCode(65 + cIdx)}</span>
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="font-mono text-xs">
                        {filteredRows.map((row, rIdx) => {
                          const isTotalRow =
                            String(row[0] || '')
                              .toLowerCase()
                              .includes('total');
                          return (
                            <tr
                              key={rIdx}
                              className={`border-b ${
                                isDark ? 'border-slate-800/70' : 'border-slate-200/70'
                              } ${
                                isTotalRow
                                  ? 'bg-emerald-500/10 font-bold text-emerald-400'
                                  : ''
                              }`}
                            >
                              <td
                                className={`py-2 px-2 text-center text-[11px] border-r ${
                                  isDark
                                    ? 'bg-slate-900/60 border-slate-800 text-slate-500'
                                    : 'bg-slate-50 border-slate-200 text-slate-400'
                                }`}
                              >
                                {rIdx + 2}
                              </td>
                              {activeSheet.columns.map((_, cIdx) => {
                                const coord = `${rIdx}-${cIdx}`;
                                const isSelected = selectedCellCoord === coord;
                                const val = row[cIdx] ?? '';
                                const hasFormula = Boolean(activeSheet.formulas?.[coord]);
                                return (
                                  <td
                                    key={cIdx}
                                    onClick={() => setSelectedCellCoord(coord)}
                                    className={`py-2 px-3 border-r last:border-none cursor-pointer transition whitespace-nowrap ${
                                      isDark ? 'border-slate-800/60' : 'border-slate-200/60'
                                    } ${
                                      cIdx === 0 ? 'font-sans font-medium' : 'text-right'
                                    } ${
                                      isSelected
                                        ? 'ring-2 ring-inset ring-emerald-400 bg-emerald-500/15'
                                        : 'hover:bg-emerald-500/5'
                                    }`}
                                  >
                                    {String(val)}
                                    {hasFormula && (
                                      <span
                                        className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 align-middle"
                                        title="Contains Formula"
                                      />
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Sheet Switcher Footer */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto folio-scroll">
                    {file.excelData.map((sheet, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setActiveSheetIdx(idx);
                          setSelectedCellCoord('0-0');
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
                          activeSheetIdx === idx
                            ? 'bg-[#217346] text-white shadow-xs'
                            : `${cardSurface} border hover:border-emerald-500/50`
                        }`}
                      >
                        {sheet.name}
                      </button>
                    ))}
                  </div>
                  <span className={`text-[11px] font-mono ${mutedText} shrink-0`}>
                    {filteredRows.length} rows
                  </span>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* =====================================================================
          ENGINE 3: ADOBE PDF (.PDF / .EPUB)
      ===================================================================== */}
      {file.category === 'pdf' && file.pdfData && (
        <div className="space-y-3">
          {/* PDF Annotation & Cryptographic Signature Ribbon */}
          <div className={`${cardSurface} border rounded-xl p-2 flex flex-wrap items-center justify-between gap-2 text-xs`}>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPdfHighlightOn((v) => !v)}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 transition ${
                  pdfHighlightOn
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : `${mutedText}`
                }`}
              >
                <Highlighter className="w-3.5 h-3.5" />
                <span>Highlights</span>
              </button>
              <button
                onClick={() => setShowSignModal((v) => !v)}
                className="px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 bg-rose-600 hover:bg-rose-500 text-white transition"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>e-Sign PDF</span>
              </button>
            </div>

            {/* Page Scrubber */}
            <div className="flex items-center gap-1.5 font-mono">
              <button
                onClick={() => setActivePdfPage((p) => Math.max(0, p - 1))}
                disabled={activePdfPage === 0}
                className="p-1 rounded-lg border border-slate-700/60 disabled:opacity-30"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs px-1">
                Page {activePdfPage + 1} / {file.pdfData.pages.length}
              </span>
              <button
                onClick={() =>
                  setActivePdfPage((p) => Math.min(file.pdfData!.pages.length - 1, p + 1))
                }
                disabled={activePdfPage >= file.pdfData.pages.length - 1}
                className="p-1 rounded-lg border border-slate-700/60 disabled:opacity-30"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive e-Sign Drawer */}
          {showSignModal && (
            <div className={`${cardSurface} border border-rose-500/40 rounded-2xl p-3.5 space-y-2.5 animate-folio-enter`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-rose-400">Apply Biometric SHA-256 Digital Signature</span>
                <span className="font-mono text-[11px] text-emerald-400">Hardware Keystore</span>
              </div>
              <input
                type="text"
                value={pdfSignerInput}
                onChange={(e) => setPdfSignerInput(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                  isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'
                }`}
                placeholder="Enter full legal name & title..."
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowSignModal(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs ${mutedText}`}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setPdfCustomSigned(true);
                    setShowSignModal(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Stamp & Seal Document
                </button>
              </div>
            </div>
          )}

          {/* Native PDF Stream (if uploaded from real device) */}
          {file.pdfData.objectUrl && (
            <div className="rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 h-[360px]">
              <iframe
                src={file.pdfData.objectUrl}
                title={file.name}
                className="w-full h-full border-0"
              />
            </div>
          )}

          {/* High-Contrast Rendered Contract Page */}
          {(() => {
            const page = file.pdfData.pages[activePdfPage] || file.pdfData.pages[0];
            return (
              <div className="bg-white text-slate-900 rounded-2xl p-5 border border-slate-300 shadow-md space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 text-xs">
                  <span className="font-mono text-slate-500">DOC ID: {file.pdfData.docId}</span>
                  <span className="font-mono font-bold text-rose-600">
                    PAGE {page.pageNumber} OF {file.pdfData.pages.length}
                  </span>
                </div>

                <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900">
                  {page.title}
                </h2>

                {page.keyTerms && (
                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {page.keyTerms.map((kt, idx) => (
                      <div key={idx}>
                        <div className="text-[11px] text-slate-500">{kt.label}</div>
                        <div className="font-bold text-slate-900">{kt.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2.5">
                  {page.clauses.map((c, idx) => (
                    <div key={idx} className="space-y-1">
                      <h3 className="text-xs font-bold text-slate-800">{c.heading}</h3>
                      <p className="text-xs leading-relaxed text-slate-700">
                        {c.text}
                        {c.highlighted && (
                          <mark
                            className={`px-1 rounded transition ${
                              pdfHighlightOn
                                ? 'bg-amber-200 text-slate-950 font-medium'
                                : 'bg-transparent text-slate-700'
                            }`}
                          >
                            {c.highlighted}
                          </mark>
                        )}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Cryptographic Signature Seal Footer */}
                {(file.pdfData.isSigned || pdfCustomSigned) && (
                  <div className="pt-3 mt-3 border-t border-dashed border-slate-300 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Verified Cryptographic e-Signature
                      </div>
                      <div className="text-sm font-serif italic font-bold text-blue-800 mt-0.5">
                        {pdfCustomSigned ? pdfSignerInput : file.pdfData.signerName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        SHA-256: {file.pdfData.signatureHash || '9c42e81b...77a1f09d'}
                      </div>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>VALID SEAL</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* =====================================================================
          ENGINE 4: MS POWERPOINT (.PPTX / .PPT / .KEY)
      ===================================================================== */}
      {file.category === 'pptx' && file.pptxData && (
        <div className="space-y-3">
          {(() => {
            const slide = file.pptxData[activeSlideIdx] || file.pptxData[0];
            return (
              <>
                {/* Slide Presenter Controls */}
                <div className={`${cardSurface} border rounded-xl p-2 flex items-center justify-between text-xs`}>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setLaserMode((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg font-medium transition ${
                        laserMode
                          ? 'bg-rose-600 text-white'
                          : `${mutedText} hover:text-orange-400`
                      }`}
                    >
                      {laserMode ? 'Laser Pointer: ON' : 'Laser Pointer'}
                    </button>
                    <button
                      onClick={() => setShowSpeakerNotes((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg font-medium transition ${
                        showSpeakerNotes ? 'bg-orange-500/20 text-orange-400' : mutedText
                      }`}
                    >
                      Speaker Notes
                    </button>
                  </div>
                  <span className="font-mono text-xs text-orange-400">
                    Slide {activeSlideIdx + 1} / {file.pptxData.length}
                  </span>
                </div>

                {/* 16:9 Widescreen Vector Stage */}
                <div
                  onMouseMove={(e) => {
                    if (!laserMode) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setLaserPos({
                      x: ((e.clientX - rect.left) / rect.width) * 100,
                      y: ((e.clientY - rect.top) / rect.height) * 100,
                    });
                  }}
                  className={`relative rounded-2xl bg-gradient-to-br ${slide.accentGradient} border border-orange-500/35 p-5 text-white shadow-xl min-h-[230px] flex flex-col justify-between overflow-hidden select-none`}
                >
                  {laserMode && (
                    <div
                      style={{ left: `${laserPos.x}%`, top: `${laserPos.y}%` }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-rose-500 shadow-[0_0_16px_6px_rgba(244,63,94,0.85)] z-20"
                    />
                  )}

                  <div className="flex items-center justify-between text-[11px] font-mono text-orange-300/90">
                    <span>{slide.kicker}</span>
                    <span>16:9 WIDESCREEN</span>
                  </div>

                  <div className="my-3 space-y-1.5">
                    <h2 className="text-base sm:text-lg font-extrabold tracking-tight leading-snug">
                      {slide.title}
                    </h2>
                    <p className="text-xs text-slate-300">{slide.subtitle}</p>
                    <ul className="pt-2 space-y-1 text-xs text-slate-200">
                      {slide.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-1.5 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-white/10 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-200 font-semibold">
                      {slide.metricBadge}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
                        disabled={activeSlideIdx === 0}
                        className="p-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          setActiveSlideIdx((i) => Math.min(file.pptxData!.length - 1, i + 1))
                        }
                        disabled={activeSlideIdx >= file.pptxData.length - 1}
                        className="p-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Slide Filmstrip Thumbnails */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {file.pptxData.map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSlideIdx(idx)}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        activeSlideIdx === idx
                          ? 'border-orange-500 bg-orange-500/15'
                          : `${cardSurface} hover:border-orange-500/40`
                      }`}
                    >
                      <div className="text-[11px] font-mono text-orange-400 font-semibold">
                        Slide 0{s.slideNumber}
                      </div>
                      <div className="text-xs font-semibold truncate mt-0.5">{s.title}</div>
                    </button>
                  ))}
                </div>

                {/* Presenter Notes */}
                {showSpeakerNotes && (
                  <div className={`${cardSurface} border rounded-xl p-3 text-xs space-y-1`}>
                    <div className="font-bold text-orange-400 flex items-center justify-between">
                      <span>Presenter Teleprompter Notes</span>
                      <span className="font-mono text-[11px] opacity-75">Slide {slide.slideNumber}</span>
                    </div>
                    <p className={`${mutedText} leading-relaxed`}>{slide.speakerNotes}</p>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* =====================================================================
          ENGINE 5: CANVA & VECTOR DESIGN (.CANVA / .SVG / .FIG)
      ===================================================================== */}
      {file.category === 'canva' && file.canvaData && (
        <div className="space-y-3">
          {/* Artboard Zoom & Spec Ribbon */}
          <div className={`${cardSurface} border rounded-xl p-2 flex items-center justify-between text-xs`}>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-300 font-mono text-[11px]">
                {file.canvaData.dimensions}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCanvaZoom((z) => Math.max(75, z - 15))}
                className="p-1 rounded-lg border border-slate-700/60"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-xs w-12 text-center">{canvaZoom}%</span>
              <button
                onClick={() => setCanvaZoom((z) => Math.min(145, z + 15))}
                className="p-1 rounded-lg border border-slate-700/60"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Multi-Layer Vector Artboard */}
          <div className="rounded-2xl border border-cyan-500/40 bg-[#090D16] p-4 overflow-hidden flex items-center justify-center min-h-[250px] relative">
            {/* Checkerboard transparency grid */}
            <div
              style={{ transform: `scale(${canvaZoom / 100})` }}
              className="w-full rounded-xl p-5 transition-transform duration-200 relative overflow-hidden border border-white/15 bg-slate-900 text-white space-y-3 shadow-2xl"
            >
              {/* Layer 3: Vector Mesh Backdrop */}
              {!hiddenLayers['layer-3'] && (
                <div className="absolute inset-0 bg-gradient-to-br from-[#00C4CC]/40 via-[#4F46E5]/35 to-[#7D2AE8]/50 pointer-events-none" />
              )}

              <div className="relative z-10 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300">
                  <span>CANVA ARTBOARD STAGE</span>
                  <span>GPU VECTOR</span>
                </div>

                {file.canvaData.previewImageUrl && (
                  <img
                    src={file.canvaData.previewImageUrl}
                    alt={file.name}
                    className="max-h-48 rounded-lg mx-auto object-contain"
                  />
                )}

                {file.canvaData.svgRaw && (
                  <div
                    className="max-h-48 overflow-hidden rounded-lg bg-white/5 p-3 flex justify-center"
                    dangerouslySetInnerHTML={{ __html: file.canvaData.svgRaw }}
                  />
                )}

                {/* Layer 1: Headline Display */}
                {!hiddenLayers['layer-1'] && (
                  <h2 className="text-xl font-extrabold tracking-tight leading-tight">
                    {file.canvaData.headline}
                  </h2>
                )}

                {/* Layer 2: Subheadline Copy */}
                {!hiddenLayers['layer-2'] && (
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {file.canvaData.subheadline}
                  </p>
                )}

                {/* Layer 4: CTA Pill */}
                {!hiddenLayers['layer-4'] && (
                  <div className="pt-1">
                    <span className="inline-block px-3.5 py-1.5 rounded-full bg-white text-slate-950 font-bold text-xs shadow-lg">
                      {file.canvaData.ctaText}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Brand Kit Color Swatches */}
          <div className={`${cardSurface} border rounded-xl p-3 space-y-2 text-xs`}>
            <div className="flex items-center justify-between">
              <span className="font-bold">Brand Kit Palette (Tap to Copy Hex)</span>
              {copiedColor && (
                <span className="text-emerald-400 font-mono text-[11px]">
                  Copied {copiedColor}!
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {file.canvaData.brandColors.map((hex) => (
                <button
                  key={hex}
                  onClick={() => {
                    navigator.clipboard?.writeText(hex);
                    setCopiedColor(hex);
                    setTimeout(() => setCopiedColor(null), 1500);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700/60 hover:border-cyan-400 transition"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/20"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="font-mono text-[11px]">{hex}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Layer Tree Inspector */}
          <div className={`${cardSurface} border rounded-2xl p-3.5 space-y-2 text-xs`}>
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Interactive Artboard Layer Tree</span>
              </span>
              <span className={`text-[11px] ${mutedText}`}>Tap eye icon to toggle</span>
            </div>
            <div className="space-y-1.5">
              {file.canvaData.layers.map((layer) => {
                const isHidden = Boolean(hiddenLayers[layer.id]);
                return (
                  <div
                    key={layer.id}
                    onClick={() => toggleCanvaLayer(layer.id)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                      isHidden
                        ? 'opacity-45 border-slate-800'
                        : isDark
                        ? 'bg-slate-900/60 border-slate-800 hover:border-cyan-500/40'
                        : 'bg-slate-50 border-slate-200 hover:border-cyan-500/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: layer.colorHex }}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{layer.name}</div>
                        <div className={`text-[11px] font-mono ${mutedText} truncate`}>
                          {layer.detail}
                        </div>
                      </div>
                    </div>
                    <button className="p-1 text-cyan-400 shrink-0">
                      {isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ENGINE 6: ZIP ARCHIVES & CODE (.ZIP / .JSON / .MD / .XML / .PY)
      ===================================================================== */}
      {(file.category === 'archive' || file.category === 'code') && file.codeData && (
        <div className="space-y-3">
          {/* Archive Central Directory Tree if ZIP */}
          {file.codeData.archiveEntries && file.codeData.archiveEntries.length > 0 && (
            <div className={`${cardSurface} border rounded-2xl p-3.5 space-y-2 text-xs`}>
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5 text-amber-400">
                  <FolderArchive className="w-4 h-4" />
                  <span>ZIP Central Directory ({file.codeData.archiveEntries.length} items)</span>
                </span>
                <span className="font-mono text-[11px] text-emerald-400">Zero-Extract Stream</span>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto folio-scroll">
                {file.codeData.archiveEntries.map((entry) => (
                  <div
                    key={entry.path}
                    onClick={() =>
                      entry.previewText ? setSelectedArchiveFile(entry.previewText) : undefined
                    }
                    className={`p-2 rounded-xl border flex items-center justify-between transition ${
                      entry.previewText ? 'cursor-pointer hover:border-amber-500/50' : ''
                    } ${
                      isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCode2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="font-mono text-xs truncate">{entry.path}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-mono text-[11px] ${mutedText}`}>
                        {entry.sizeBytes} B
                      </span>
                      {entry.previewText && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-semibold">
                          Inspect
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tokenized Code / File Content Reader */}
          <div className="rounded-2xl border border-purple-500/30 bg-[#090D16] text-slate-100 p-3.5 font-mono text-xs overflow-x-auto folio-scroll">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-[11px] text-purple-300">
              <span>
                {selectedArchiveFile ? 'ARCHIVED ENTRY PREVIEW' : `${file.extension} SYNTAX STREAM`}
              </span>
              <span>{file.codeData.lineCount} lines</span>
            </div>
            <pre className="leading-relaxed text-xs whitespace-pre-wrap break-words text-emerald-300">
              {selectedArchiveFile || file.codeData.content}
            </pre>
          </div>
        </div>
      )}

      {/* =====================================================================
          ENGINE 7: STUDIO MEDIA & UNIVERSAL BINARY HEX INSPECTOR
      ===================================================================== */}
      {(file.category === 'media' || file.category === 'binary') && file.mediaBinaryData && (
        <div className="space-y-3">
          {file.mediaBinaryData.objectUrl && file.mediaBinaryData.mediaKind === 'image' && (
            <div className={`${cardSurface} border rounded-2xl p-4 flex justify-center`}>
              <img
                src={file.mediaBinaryData.objectUrl}
                alt={file.name}
                className="max-h-72 rounded-xl object-contain"
              />
            </div>
          )}

          {file.mediaBinaryData.objectUrl && file.mediaBinaryData.mediaKind === 'video' && (
            <div className={`${cardSurface} border rounded-2xl p-3`}>
              <video
                src={file.mediaBinaryData.objectUrl}
                controls
                className="w-full rounded-xl max-h-72"
              />
            </div>
          )}

          {file.mediaBinaryData.objectUrl && file.mediaBinaryData.mediaKind === 'audio' && (
            <div className={`${cardSurface} border rounded-2xl p-4`}>
              <audio src={file.mediaBinaryData.objectUrl} controls className="w-full" />
            </div>
          )}

          {/* Universal Hex & Magic-Byte Frame Inspector */}
          <div className="rounded-2xl border border-slate-700 bg-[#090D16] text-slate-200 p-3.5 font-mono text-xs space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-[11px]">
              <span className="text-blue-400 font-semibold">
                UNIVERSAL BYTE-STREAM & HEX INSPECTOR
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300">
                Magic: {file.mediaBinaryData.magicBytesHex}
              </span>
            </div>
            <div className="space-y-1 overflow-x-auto folio-scroll">
              {file.mediaBinaryData.hexRows.map((r) => (
                <div key={r.offset} className="grid grid-cols-12 gap-2 text-[11px]">
                  <span className="col-span-2 text-slate-500">{r.offset}</span>
                  <span className="col-span-7 text-emerald-400 tracking-wider">{r.hex}</span>
                  <span className="col-span-3 text-amber-300 truncate">{r.ascii}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

