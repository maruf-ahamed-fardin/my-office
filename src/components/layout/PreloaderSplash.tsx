import React, { useEffect, useState } from 'react';

interface PreloaderSplashProps {
  visible: boolean;
  onComplete: () => void;
}

export const PreloaderSplash: React.FC<PreloaderSplashProps> = ({ visible, onComplete }) => {
  const [progress, setProgress] = useState(14);
  const [stageLabel, setStageLabel] = useState('Mounting zero-copy mmap descriptors...');

  useEffect(() => {
    if (!visible) return;
    setProgress(18);
    setStageLabel('Mounting zero-copy mmap descriptors...');

    const t1 = setTimeout(() => {
      setProgress(58);
      setStageLabel('Hydrating OpenXML, PDFium & 2D Grid engines...');
    }, 220);

    const t2 = setTimeout(() => {
      setProgress(92);
      setStageLabel('Linking Canva Vector & Archive stream workers...');
    }, 460);

    const t3 = setTimeout(() => {
      setProgress(100);
      setStageLabel('Workspace ready (120Hz locked)');
    }, 680);

    const t4 = setTimeout(() => {
      onComplete();
    }, 840);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <div className="absolute inset-0 z-50 bg-[#080C14] text-white flex flex-col items-center justify-between p-7 select-none">
      {/* Top Technical Telemetry Header */}
      <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 pt-4">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
          <span>FOLIO ENGINE v1.0</span>
        </span>
        <span>MMAP + WASM CORE</span>
      </div>

      {/* Center Emblem & Progress */}
      <div className="flex flex-col items-center text-center my-auto">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center border border-white/20 animate-preloader-emblem">
          <svg
            className="w-10 h-10 text-white"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <path d="M9 15l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <h1 className="text-xl font-extrabold tracking-tight mt-5">Folio Universal Office</h1>
        <p className="text-xs text-slate-400 mt-1 h-4">{stageLabel}</p>

        {/* Smooth Deterministic Progress Bar */}
        <div className="w-52 h-1.5 bg-slate-800/90 rounded-full overflow-hidden mt-5 border border-slate-700/50">
          <div
            style={{ width: `${progress}%` }}
            className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500 rounded-full transition-all duration-200 ease-out"
          />
        </div>

        {/* Format Engine Readiness Pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-5">
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#2B579A]/25 text-blue-300 border border-[#2B579A]/50">
            DOCX
          </span>
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#217346]/25 text-emerald-300 border border-[#217346]/50">
            XLSX
          </span>
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#E5252A]/25 text-rose-300 border border-[#E5252A]/50">
            PDF
          </span>
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#D24726]/25 text-orange-300 border border-[#D24726]/50">
            PPTX
          </span>
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
            CANVA
          </span>
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/40">
            ZIP/HEX
          </span>
        </div>
      </div>

      {/* Bottom Cold-Start SLA Badge */}
      <div className="text-[11px] font-mono text-slate-500 pb-2">
        Zero-Lag Streaming Pipeline • Ready
      </div>
    </div>
  );
};

