import { ArrowRight } from 'lucide-react';
import { STUDIO_TOOLS } from '../data/studioTools';
import type { StudioTabId } from '../data/studioTools';
import { ToolIcon } from './ToolIcon';

interface HomeViewProps {
  onSelectTool: (id: StudioTabId) => void;
}

export function HomeView({ onSelectTool }: HomeViewProps) {
  const creativeTools = STUDIO_TOOLS.filter((item) => item.id !== 'home');

  return (
    <div className="space-y-12 py-2 sm:py-6">
      {/* Centered Hero */}
      <section className="text-center max-w-3xl mx-auto space-y-4">
        <p className="text-sm font-semibold text-emerald-700 tracking-tight">
          Gemini Creative Engine →
        </p>
        <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-slate-900 tracking-tight leading-[1.14] [text-wrap:balance]">
          StorageDesign Creative AI Studio
        </h1>
        <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
          Platform asisten produksi visual, konten komersial, dan aset kreatif
          all-in-one bertenaga AI generasi terbaru.
        </p>
      </section>

      {/* 3-Column Grid of 7 Interactive Tool Cards */}
      <section aria-label="Daftar Alat Studio">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {creativeTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              className="group text-left bg-white rounded-xl border border-slate-200 hover:border-emerald-500 p-6 transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between min-h-[210px]"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <ToolIcon id={tool.id} className="w-5 h-5" />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-mono tabular-nums text-slate-400">
                      {tool.indexLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{tool.categoryLabel}</span>
                  </div>
                </div>

                <h2 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors tracking-tight">
                  {tool.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {tool.shortDesc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-700">
                <span>Buka Workspace</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
