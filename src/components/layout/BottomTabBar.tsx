import React from 'react';
import { BookOpen, Cloud, FolderKanban, Home, Wrench } from 'lucide-react';

export type NavTabId = 'home' | 'files' | 'viewer' | 'tools' | 'sources';

interface BottomTabBarProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  isDark: boolean;
  activeFileBadge?: string;
}

const TABS: { id: NavTabId; label: string; icon: React.FC<{ className?: string }>; center?: boolean }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'files', label: 'Files', icon: FolderKanban },
  { id: 'viewer', label: 'Viewer', icon: BookOpen, center: true },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'sources', label: 'Sources', icon: Cloud },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  onSelectTab,
  isDark,
  activeFileBadge,
}) => {
  const activeIdx = Math.max(0, TABS.findIndex((t) => t.id === activeTab));

  return (
    <nav
      className={`shrink-0 border-t px-2 pt-1.5 pb-3 transition-colors duration-200 z-30 ${
        isDark
          ? 'bg-[#0E1422]/95 border-slate-800/90 text-slate-300'
          : 'bg-white/95 border-slate-200 text-slate-700'
      } backdrop-blur-md`}
    >
      <div className="grid grid-cols-5 relative items-center">
        {/* Smooth Spring Active Top Indicator */}
        <div
          style={{
            transform: `translateX(${activeIdx * 100}%)`,
            transition: 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="absolute -top-1.5 left-0 w-1/5 flex justify-center pointer-events-none"
        >
          <div className="w-7 h-1 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
        </div>

        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          if (tab.center) {
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className="flex flex-col items-center justify-center py-0.5 group relative"
              >
                <div
                  className={`w-10 h-10 -mt-3.5 rounded-2xl flex items-center justify-center transition-all duration-200 shadow-lg ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-blue-600/40 scale-105'
                      : isDark
                      ? 'bg-slate-800 text-blue-400 border border-slate-700 hover:bg-slate-700'
                      : 'bg-blue-600 text-white shadow-blue-600/25'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span
                  className={`text-[11px] font-semibold mt-0.5 ${
                    isActive ? 'text-blue-500' : isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {activeFileBadge || tab.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 gap-1 transition-colors ${
                isActive
                  ? 'text-blue-500 font-semibold'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[11px] leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mobile Home Gesture Pill */}
      <div
        className={`w-28 h-1 rounded-full mx-auto mt-2.5 ${
          isDark ? 'bg-slate-700/70' : 'bg-slate-300'
        }`}
      />
    </nav>
  );
};

