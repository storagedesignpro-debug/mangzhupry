import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Menu, UserRoundPlus } from 'lucide-react';
import { POSE_OPTIONS, STUDIO_TOOLS } from './data/studioTools';
import type { StudioTabId } from './data/studioTools';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { CreateCharacterWorkspace } from './components/CreateCharacterWorkspace';
import type { CharacterSessionState } from './components/CreateCharacterWorkspace';
import { TextToolWorkspace } from './components/TextToolWorkspace';
import type { TextToolSessionState } from './components/TextToolWorkspace';

const SESSION_STORAGE_KEY = 'storagedesign_studio_session_v1';

interface PersistedSession {
  textSessions: Partial<Record<StudioTabId, TextToolSessionState>>;
  character: CharacterSessionState;
}

const DEFAULT_CHARACTER_STATE: CharacterSessionState = {
  prompt: '',
  pose: POSE_OPTIONS[0].label,
  ratio: '1:1',
  imageDataUrl: '',
  refinedPrompt: '',
  dimensions: '',
};

function loadInitialSession(): PersistedSession {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return { textSessions: {}, character: DEFAULT_CHARACTER_STATE };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedSession>;
    return {
      textSessions: parsed.textSessions ?? {},
      character: {
        ...DEFAULT_CHARACTER_STATE,
        ...(parsed.character ?? {}),
      },
    };
  } catch {
    return { textSessions: {}, character: DEFAULT_CHARACTER_STATE };
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTabId>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [session, setSession] = useState<PersistedSession>(loadInitialSession);

  useEffect(() => {
    try {
      // Save text outputs & character metadata (avoid exceeding localStorage quota with huge media blobs)
      const lightweightText: Partial<Record<StudioTabId, TextToolSessionState>> = {};
      for (const [key, val] of Object.entries(session.textSessions)) {
        if (val) {
          lightweightText[key as StudioTabId] = {
            input: val.input,
            output: val.output,
            model: val.model,
            voiceName: val.voiceName,
          };
        }
      }
      const payload: PersistedSession = {
        textSessions: lightweightText,
        character: {
          ...session.character,
          imageDataUrl:
            session.character.imageDataUrl.length < 1_500_000
              ? session.character.imageDataUrl
              : '',
        },
      };
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota warnings silently
    }
  }, [session]);

  const activeTool = useMemo(
    () => STUDIO_TOOLS.find((t) => t.id === activeTab) ?? STUDIO_TOOLS[0],
    [activeTab]
  );

  const savedCount = useMemo(() => {
    let count = 0;
    for (const val of Object.values(session.textSessions)) {
      if (val?.output) count++;
    }
    if (session.character.imageDataUrl) count++;
    return count;
  }, [session]);

  const handleSelectTab = (tab: StudioTabId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateTextSession = (
    toolId: StudioTabId,
    next: Partial<TextToolSessionState>
  ) => {
    setSession((prev) => {
      const existing = prev.textSessions[toolId] ?? { input: '', output: '' };
      return {
        ...prev,
        textSessions: {
          ...prev.textSessions,
          [toolId]: {
            ...existing,
            ...next,
          },
        },
      };
    });
  };

  const handleUpdateCharacter = (next: Partial<CharacterSessionState>) => {
    setSession((prev) => ({
      ...prev,
      character: {
        ...prev.character,
        ...next,
      },
    }));
  };

  const handleResetSession = () => {
    setSession({
      textSessions: {},
      character: DEFAULT_CHARACTER_STATE,
    });
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Compact Mobile Header (<= 56px height) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSelectTab('home')}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-extrabold text-xs shrink-0">
            SD
          </span>
          <span className="text-sm font-bold text-slate-900 truncate">
            StorageDesign Creative AI Studio
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shrink-0"
          aria-label="Buka navigasi studio"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Left Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        savedCount={savedCount}
        onResetSession={handleResetSession}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Workspace Top Bar (Desktop) */}
        <div className="hidden lg:flex items-center justify-between gap-8 h-14 px-10 border-b border-slate-200/80 bg-white/80 backdrop-blur-sm sticky top-0 z-20">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap"
          >
            <button
              type="button"
              onClick={() => handleSelectTab('home')}
              className="hover:text-slate-900 font-medium transition-colors"
            >
              StorageDesign Studio
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-slate-900">
              {activeTool.name}
            </span>
          </nav>

          <div className="shrink-0">
            {activeTab === 'home' ? (
              <button
                type="button"
                onClick={() => handleSelectTab('create-character')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <UserRoundPlus className="w-3.5 h-3.5" />
                <span>Create Character</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectTab('home')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 text-slate-700 hover:text-emerald-700 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Home</span>
              </button>
            )}
          </div>
        </div>

        {/* Viewport Canvas */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
          {activeTab === 'home' && (
            <HomeView onSelectTool={handleSelectTab} />
          )}

          {activeTab === 'create-character' && (
            <CreateCharacterWorkspace
              session={session.character}
              onUpdateSession={handleUpdateCharacter}
            />
          )}

          {activeTool.type === 'text' && (
            <TextToolWorkspace
              tool={activeTool}
              session={
                session.textSessions[activeTool.id] ?? {
                  input: '',
                  output: '',
                }
              }
              onUpdateSession={(next) =>
                handleUpdateTextSession(activeTool.id, next)
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
