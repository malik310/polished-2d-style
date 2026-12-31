import React, { useMemo, useState } from 'react';
import { BookOpen, Film, Images, Users, Volume2 } from 'lucide-react';
import { PROJECTS, type ProjectId } from './lib/toiRuntime';
import { PlayerView } from './components/PlayerView';
import { StillsReviewView } from './components/StillsReviewView';
import { CastLibraryView } from './components/CastLibraryView';
import { SoundLabView } from './components/SoundLabView';
import { DocsView } from './components/DocsView';

type Tab = 'stills' | 'player' | 'cast' | 'sound' | 'docs';

export function App() {
  const [projectId, setProjectId] = useState<ProjectId>('rule_one_part2');
  const [tab, setTab] = useState<Tab>('stills');
  const [seekRequest, setSeekRequest] = useState<{ time: number; nonce: number } | null>(null);

  const project = useMemo(
    () => PROJECTS.find((p) => p.id === projectId) || PROJECTS[0],
    [projectId]
  );

  const handleJumpToTime = (time: number, targetProjectId?: ProjectId) => {
    if (targetProjectId) {
      setProjectId(targetProjectId);
    }
    setTab('player');
    setSeekRequest({ time, nonce: Date.now() });
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'stills', label: 'Stills Review', icon: <Images className="w-4 h-4" /> },
    { id: 'player', label: 'Player', icon: <Film className="w-4 h-4" /> },
    { id: 'cast', label: 'Cast & Sets', icon: <Users className="w-4 h-4" /> },
    { id: 'sound', label: 'Sound & Cues', icon: <Volume2 className="w-4 h-4" /> },
    { id: 'docs', label: 'Docs', icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0e0a1a] text-[#f3effc] flex flex-col">
      {/* Studio header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#120d21]/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0049cf] border-2 border-[#49cbe8] shadow-lg shadow-[#0049cf]/30 flex items-center justify-center shrink-0">
              <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center gap-0.5">
                <span className="w-1 h-1.5 rounded-full bg-[#24055c]" />
                <span className="w-1 h-1.5 rounded-full bg-[#24055c]" />
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">
                Toi Style Studio
              </h1>
              <p className="text-[11px] text-[#9a8ebc] leading-tight truncate hidden sm:block">
                2D ink-outlined perspective story engine · live in browser
              </p>
            </div>
          </div>

          {/* Nav tabs */}
          <nav className="flex items-center gap-1 bg-[#0b0714] p-1 rounded-xl border border-white/8">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                  tab === t.id
                    ? 'bg-[#0049cf] text-white shadow'
                    : 'text-[#a89cc8] hover:text-white hover:bg-white/5'
                }`}
              >
                {t.icon}
                <span className="hidden md:inline">{t.label}</span>
              </button>
            ))}
          </nav>

          {/* Project switcher */}
          <div className="shrink-0">
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value as ProjectId)}
              aria-label="Select story project"
              className="px-3 py-1.5 rounded-lg bg-[#1a1230] border border-white/15 text-xs font-medium text-white focus:outline-none focus:border-[#49cbe8] max-w-[180px] sm:max-w-[240px]"
            >
              {PROJECTS.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#150f26]">
                  {p.title} ({p.duration.toFixed(0)}s)
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Main workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        {tab === 'stills' && <StillsReviewView onJumpToTime={handleJumpToTime} />}
        {tab === 'player' && <PlayerView project={project} seekRequest={seekRequest} />}
        {tab === 'cast' && <CastLibraryView />}
        {tab === 'sound' && <SoundLabView project={project} onJumpToTime={handleJumpToTime} />}
        {tab === 'docs' && <DocsView />}
      </main>
    </div>
  );
}

export default App;
