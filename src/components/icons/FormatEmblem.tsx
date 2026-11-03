import React from 'react';
import { FileCategory, FORMAT_META } from '../../core/file-types';

interface FormatEmblemProps {
  category: FileCategory;
  extension?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const FormatEmblem: React.FC<FormatEmblemProps> = ({
  category,
  extension,
  size = 'md',
}) => {
  const meta = FORMAT_META[category] || FORMAT_META.binary;

  const sizeClasses =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg text-[11px]'
      : size === 'lg'
      ? 'w-12 h-12 rounded-2xl text-xs'
      : 'w-10 h-10 rounded-xl text-xs';

  return (
    <div
      className={`${sizeClasses} ${meta.bgTintClass} ${meta.borderClass} ${meta.textClass} border flex flex-col items-center justify-center font-bold tracking-tight shrink-0 select-none shadow-xs`}
    >
      {category === 'word' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 5l3.5 14L12 8l4.5 11L20 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {category === 'excel' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
        </svg>
      )}
      {category === 'pdf' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <path d="M9 15h6" />
        </svg>
      )}
      {category === 'pptx' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="2" y="4" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 18v3" strokeLinecap="round" />
        </svg>
      )}
      {category === 'canva' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="12" cy="12" r="9" />
          <path d="M14.5 9.5a3.5 3.5 0 1 0 0 5" strokeLinecap="round" />
        </svg>
      )}
      {category === 'archive' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M21 8v13H3V8" />
          <path d="M1 3h22v5H1z" />
          <path d="M10 12h4" />
        </svg>
      )}
      {category === 'code' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      )}
      {category === 'media' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <polygon points="5 3 19 12 5 21 5 3" />
        </svg>
      )}
      {category === 'binary' && (
        <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M9 9h6v6H9z" />
        </svg>
      )}
      <span className="leading-none font-mono text-[10px] tracking-tighter">
        {(extension || meta.shortBadge).slice(0, 5)}
      </span>
    </div>
  );
};

