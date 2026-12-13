import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ImageOff,
  Loader2,
  Sparkles,
  UserRoundPlus,
} from 'lucide-react';
import { POSE_OPTIONS, RATIO_OPTIONS, STUDIO_TOOLS } from '../data/studioTools';
import { safePostJson, StudioApiError } from '../utils/apiClient';

export interface CharacterSessionState {
  prompt: string;
  pose: string;
  ratio: string;
  imageDataUrl: string;
  refinedPrompt: string;
  dimensions: string;
}

interface CharacterApiResponse {
  imageDataUrl: string;
  refinedPrompt: string;
  pose: string;
  ratio: string;
  width: number;
  height: number;
  model: string;
}

interface CreateCharacterWorkspaceProps {
  session: CharacterSessionState;
  onUpdateSession: (next: Partial<CharacterSessionState>) => void;
}

export function CreateCharacterWorkspace({
  session,
  onUpdateSession,
}: CreateCharacterWorkspaceProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgBroken, setImgBroken] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const toolMeta = STUDIO_TOOLS.find((t) => t.id === 'create-character');

  const handleUseExample = () => {
    if (toolMeta?.example) {
      onUpdateSession({ prompt: toolMeta.example });
      setErrorMsg(null);
    }
  };

  const handleGenerate = async () => {
    setErrorMsg(null);
    setImgBroken(false);

    const trimmed = session.prompt.trim();
    if (!trimmed) {
      setErrorMsg('Silakan masukkan deskripsi karakter pada kolom prompt terlebih dahulu.');
      return;
    }

    setLoading(true);
    try {
      const data = await safePostJson<CharacterApiResponse>('/api/generate-character', {
        prompt: trimmed,
        pose: session.pose,
        ratio: session.ratio,
      });

      if (!data.imageDataUrl) {
        setErrorMsg(
          'Konten diblokir oleh Filter Keamanan AI. Gunakan deskripsi yang lebih netral.'
        );
        return;
      }

      onUpdateSession({
        imageDataUrl: data.imageDataUrl,
        refinedPrompt: data.refinedPrompt || '',
        dimensions: `${data.width} × ${data.height}`,
      });
    } catch (err) {
      if (err instanceof StudioApiError) {
        setErrorMsg(err.message);
        if (err.refinedPrompt) {
          onUpdateSession({ refinedPrompt: err.refinedPrompt });
        }
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Server tidak merespons (Timeout atau koneksi terputus).');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!session.imageDataUrl) return;
    const link = document.createElement('a');
    link.href = session.imageDataUrl;
    link.download = `storagedesign-character-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyRefinedPrompt = async () => {
    if (!session.refinedPrompt) return;
    try {
      await navigator.clipboard.writeText(session.refinedPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      const el = document.createElement('textarea');
      el.value = session.refinedPrompt;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Tool Header */}
      <header className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <UserRoundPlus className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight leading-tight">
            Create Character
          </h1>
          <p className="text-sm text-slate-600">
            Generate karakter visual AI yang konsisten dengan kontrol posisi model dan rasio kanvas.
          </p>
        </div>
      </header>

      {/* Clean White Form Card */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-7 space-y-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Deskripsi Karakter</h2>
          <span className="text-xs text-slate-500">
            Gemini Prompt Engine · Visual Render
          </span>
        </div>

        {/* Prompt Textarea */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="character-prompt-input"
              className="block text-sm font-semibold text-slate-800"
            >
              Prompt (Bahasa Inggris disarankan)
            </label>
            <button
              type="button"
              onClick={handleUseExample}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              Gunakan Contoh Prompt
            </button>
          </div>
          <textarea
            id="character-prompt-input"
            rows={4}
            value={session.prompt}
            onChange={(e) => onUpdateSession({ prompt: e.target.value })}
            placeholder={toolMeta?.placeholder}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 transition-colors resize-y"
          />
        </div>

        {/* Posisi Model */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">Posisi Model</span>
            <span className="text-xs text-slate-500">{session.pose}</span>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Posisi Model">
            {POSE_OPTIONS.map((pose) => {
              const active = session.pose === pose.label;
              return (
                <button
                  key={pose.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateSession({ pose: pose.label })}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:text-emerald-800'
                  }`}
                >
                  {pose.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rasio */}
        <div className="space-y-2.5">
          <span className="block text-sm font-semibold text-slate-800">Rasio</span>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
            role="group"
            aria-label="Rasio Kanvas"
          >
            {RATIO_OPTIONS.map((ratio) => {
              const active = session.ratio === ratio.label;
              return (
                <button
                  key={ratio.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateSession({ ratio: ratio.label })}
                  className={`px-4 py-2.5 rounded-lg border transition-colors flex flex-col items-center justify-center gap-0.5 ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <span className="text-sm font-bold font-mono tabular-nums">
                    {ratio.label}
                  </span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      active ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {ratio.dimensions}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit & Error Box */}
        <div className="space-y-3 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full py-3 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-[0.995] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sedang Membuat Karakter...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Karakter</span>
              </>
            )}
          </button>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
              <span className="leading-relaxed font-medium">{errorMsg}</span>
            </div>
          )}
        </div>
      </section>

      {/* Loading Skeleton */}
      {loading && (
        <section
          aria-busy="true"
          className="bg-white rounded-xl border border-slate-200 p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="h-4 w-44 rounded bg-slate-100 animate-pulse" />
            <div className="h-8 w-32 rounded-lg bg-slate-100 animate-pulse" />
          </div>
          <div className="w-full max-w-md mx-auto aspect-square rounded-lg bg-slate-100 animate-pulse" />
        </section>
      )}

      {/* Result Display */}
      {!loading && session.imageDataUrl && (
        <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Hasil Generasi Karakter
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                {session.pose} · Rasio {session.ratio}
                {session.dimensions ? ` · ${session.dimensions}px` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Gambar</span>
            </button>
          </div>

          <div className="flex justify-center py-2">
            {!imgBroken ? (
              <img
                src={session.imageDataUrl}
                alt={`Karakter AI — ${session.pose} (${session.ratio})`}
                referrerPolicy="no-referrer"
                onError={() => setImgBroken(true)}
                className="max-h-[560px] w-auto rounded-lg border border-slate-200 object-contain"
              />
            ) : (
              <div className="w-full max-w-md aspect-square rounded-lg border border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <ImageOff className="w-8 h-8 text-slate-400" />
                <p className="text-sm font-medium text-slate-600">
                  Pratinjau gambar gagal dimuat. Klik tombol Generate Karakter untuk mencoba lagi.
                </p>
              </div>
            )}
          </div>

          {session.refinedPrompt && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  Prompt Konsistensi Karakter
                </span>
                <button
                  type="button"
                  onClick={handleCopyRefinedPrompt}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Prompt</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-600 font-mono leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3">
                {session.refinedPrompt}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
