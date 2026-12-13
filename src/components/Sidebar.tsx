import { RotateCcw, X } from 'lucide-react';
import { STUDIO_TOOLS } from '../data/studioTools';
import type { StudioTabId } from '../data/studioTools';
import { ToolIcon } from './ToolIcon';

interface SidebarProps {
  activeTab: StudioTabId;
  onSelectTab: (tab: StudioTabId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  savedCount: number;
  onResetSession: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  savedCount,
  onResetSession,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigasi Studio"
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[268px] shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ease-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="px-5 pt-5 pb-4 border-b border-slate-100">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectTab('home')}
                className="flex items-center gap-3 text-left group min-w-0"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 font-extrabold text-sm tracking-tight">
                  SD
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-slate-900 tracking-tight leading-tight truncate">
                    StorageDesign
                  </div>
                  <div className="text-xs font-medium text-slate-500 leading-tight truncate mt-0.5">
                    Creative AI Studio
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onCloseMobile}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Tutup menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 text-xs font-semibold text-emerald-700 tracking-tight">
              Gemini Creative Engine →
            </div>
          </div>

          {/* 8 Navigation Items */}
          <nav className="p-3.5 space-y-1 overflow-y-auto flex-1">
            {STUDIO_TOOLS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors text-left whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-600 text-white font-semibold'
                      : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900'
                  }`}
                >
                  <ToolIcon
                    id={item.id}
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Clean Session Footer */}
        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>Hasil sesi tersimpan</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {savedCount}
            </span>
          </div>
          {savedCount > 0 && (
            <button
              type="button"
              onClick={onResetSession}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50/50 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Bersihkan Hasil Sesi</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
