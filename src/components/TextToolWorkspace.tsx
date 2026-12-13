import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  Volume2,
  Wand2,
} from 'lucide-react';
import { VOICE_PERSONAS } from '../data/studioTools';
import type { StudioToolItem, VoicePersona } from '../data/studioTools';
import { safePostJson, StudioApiError } from '../utils/apiClient';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ToolIcon } from './ToolIcon';

export interface TextToolSessionState {
  input: string;
  output: string;
  model?: string;
  audioDataUrl?: string;
  voiceName?: VoicePersona['id'];
}

interface TextApiResponse {
  text: string;
  model: string;
}

interface VoiceoverApiResponse {
  audioDataUrl: string;
  voiceName: VoicePersona['id'];
  model: string;
}

interface TextToolWorkspaceProps {
  tool: StudioToolItem;
  session: TextToolSessionState;
  onUpdateSession: (next: Partial<TextToolSessionState>) => void;
}

export function TextToolWorkspace({
  tool,
  session,
  onUpdateSession,
}: TextToolWorkspaceProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Voiceover AI real audio synthesis states
  const [selectedVoice, setSelectedVoice] = useState<VoicePersona['id']>(
    session.voiceName || 'Kore'
  );
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    setAudioError(null);
    setCopied(false);
    setSelectedVoice(session.voiceName || 'Kore');
  }, [tool.id, session.voiceName]);

  const handleUseExample = () => {
    if (tool.example) {
      onUpdateSession({ input: tool.example });
      setErrorMsg(null);
    }
  };

  const handleGenerate = async () => {
    setErrorMsg(null);
    setAudioError(null);

    const trimmed = session.input.trim();
    if (!trimmed) {
      setErrorMsg('Silakan masukkan topik, produk, atau brief terlebih dahulu.');
      return;
    }

    setLoading(true);
    try {
      const data = await safePostJson<TextApiResponse>('/api/generate-text', {
        toolId: tool.id,
        prompt: trimmed,
      });

      if (!data.text || !data.text.trim()) {
        setErrorMsg(
          'Konten diblokir oleh Filter Keamanan AI. Gunakan deskripsi yang lebih netral.'
        );
        return;
      }

      onUpdateSession({
        output: data.text.trim(),
        model: data.model,
        audioDataUrl: undefined,
      });
    } catch (err) {
      if (err instanceof StudioApiError || err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Server tidak merespons (Timeout atau koneksi terputus).');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVoiceAudio = async () => {
    if (!session.output.trim()) return;
    setAudioError(null);
    setAudioLoading(true);

    try {
      // Extract the main narration section if present, else pass the full script
      let scriptToRead = session.output;
      const sectionMatch = session.output.match(
        /##\s*Naskah Narasi Siap Baca([\s\S]*?)(?=\n##\s|$)/i
      );
      if (sectionMatch && sectionMatch[1].trim().length > 30) {
        scriptToRead = sectionMatch[1].trim();
      }

      const data = await safePostJson<VoiceoverApiResponse>(
        '/api/generate-voiceover',
        {
          script: scriptToRead,
          voiceName: selectedVoice,
        }
      );

      if (!data.audioDataUrl) {
        setAudioError(
          'Konten diblokir oleh Filter Keamanan AI. Gunakan deskripsi yang lebih netral.'
        );
        return;
      }

      onUpdateSession({
        audioDataUrl: data.audioDataUrl,
        voiceName: data.voiceName,
      });
    } catch (err) {
      if (err instanceof StudioApiError || err instanceof Error) {
        setAudioError(err.message);
      } else {
        setAudioError('Server tidak merespons (Timeout atau koneksi terputus).');
      }
    } finally {
      setAudioLoading(false);
    }
  };

  const handleCopyOutput = async () => {
    if (!session.output) return;
    try {
      await navigator.clipboard.writeText(session.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = session.output;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadAudio = () => {
    if (!session.audioDataUrl) return;
    const link = document.createElement('a');
    link.href = session.audioDataUrl;
    link.download = `storagedesign-voiceover-${selectedVoice.toLowerCase()}-${Date.now()}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Tool Header */}
      <header className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <ToolIcon id={tool.id} className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">{tool.indexLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{tool.categoryLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight leading-tight">
            {tool.name}
          </h1>
          <p className="text-sm text-slate-600">{tool.shortDesc}</p>
        </div>
      </header>

      {/* Uniform Input Workspace Card */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Brief & Topik / Produk
          </h2>
          <button
            type="button"
            onClick={handleUseExample}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap shrink-0"
          >
            Isi Contoh Brief
          </button>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="workspace-topic-input"
            className="block text-sm font-semibold text-slate-800"
          >
            Jelaskan produk, target audiens, atau konsep yang ingin dibuat
          </label>
          <textarea
            id="workspace-topic-input"
            rows={4}
            value={session.input}
            onChange={(e) => onUpdateSession({ input: e.target.value })}
            placeholder={tool.placeholder}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 transition-colors resize-y"
          />
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full py-3 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-[0.995] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyusun Konten Kreatif...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>{tool.ctaLabel || `Generate ${tool.name}`}</span>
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
          <div className="h-4 w-40 rounded bg-slate-100 animate-pulse" />
          <div className="space-y-2.5 pt-2">
            <div className="h-3.5 w-full rounded bg-slate-100 animate-pulse" />
            <div className="h-3.5 w-11/12 rounded bg-slate-100 animate-pulse" />
            <div className="h-3.5 w-4/5 rounded bg-slate-100 animate-pulse" />
            <div className="h-3.5 w-9/12 rounded bg-slate-100 animate-pulse" />
          </div>
        </section>
      )}

      {/* Output Result Container */}
      {!loading && session.output && (
        <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Hasil Output {tool.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Siap salin dan gunakan untuk kebutuhan produksi Anda
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyOutput}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <MarkdownRenderer content={session.output} />

          {/* Voiceover AI Real Audio Synthesis Controls */}
          {tool.id === 'voiceover-ai' && (
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">
                  Pengisi Suara Narasi Otomatis
                </h4>
                <p className="text-xs text-slate-600">
                  Pilih karakter suara lalu ubah naskah di atas menjadi file audio narasi (.wav).
                </p>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih Karakter Suara">
                {VOICE_PERSONAS.map((persona) => {
                  const active = selectedVoice === persona.id;
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedVoice(persona.id)}
                      className={`px-3.5 py-2 rounded-lg border text-xs transition-colors text-left ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      <span className="font-semibold">{persona.label}</span>
                      <span
                        className={`ml-1.5 ${
                          active ? 'text-emerald-100' : 'text-slate-400'
                        }`}
                      >
                        · {persona.tone}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={audioLoading}
                  onClick={handleGenerateVoiceAudio}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {audioLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Merekam Audio Narasi...</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" />
                      <span>Buat Audio Narasi</span>
                    </>
                  )}
                </button>

                {session.audioDataUrl && (
                  <button
                    type="button"
                    onClick={handleDownloadAudio}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 hover:border-emerald-500 text-slate-700 hover:text-emerald-700 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download WAV</span>
                  </button>
                )}
              </div>

              {audioError && (
                <div
                  role="alert"
                  className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <span className="leading-relaxed font-medium">{audioError}</span>
                </div>
              )}

              {session.audioDataUrl && (
                <div className="pt-1">
                  <audio
                    controls
                    src={session.audioDataUrl}
                    className="w-full h-11"
                  />
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
