import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Music, Play, Search, Sparkles, Volume2 } from 'lucide-react';
import sfxManifest from '../toi/sfxManifest.json';
import { analyzeCues, type ProjectMeta } from '../lib/toiRuntime';
import { toiAudio } from '../lib/toiAudio';

interface SoundLabViewProps {
  project: ProjectMeta;
  onJumpToTime: (time: number) => void;
}

interface SfxEntry {
  name: string;
  category: string;
  length: number;
  hitAt: number;
  pack: string;
}

const SFX_LIST = sfxManifest as SfxEntry[];

export const SoundLabView: React.FC<SoundLabViewProps> = ({ project, onJumpToTime }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [playingName, setPlayingName] = useState<string | null>(null);

  const metrics = useMemo(() => analyzeCues(project.cues), [project.cues]);

  const categories = useMemo(() => {
    const set = new Set<string>(SFX_LIST.map((s) => s.category));
    return ['All', ...Array.from(set).sort()];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SFX_LIST.filter((s) => {
      if (category !== 'All' && s.category !== category) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
    });
  }, [query, category]);

  const playSample = async (name: string) => {
    setPlayingName(name);
    await toiAudio.auditionSample(name, 0.8);
    window.setTimeout(() => setPlayingName((p) => (p === name ? null : p)), 600);
  };

  return (
    <div className="space-y-6">
      {/* Mix Diagnostics (matching mix.py rules) */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
        <StatCard
          label="SFX Moments"
          value={`${metrics.momentCount}`}
          sub={`${metrics.cueCount} raw cues`}
          ok={!metrics.busyWarning}
        />
        <StatCard
          label="Density"
          value={`${metrics.momentsPerMinute.toFixed(0)} / min`}
          sub="Target: 10–15 / min"
          ok={!metrics.busyWarning}
        />
        <StatCard
          label="First 20 s"
          value={`${metrics.first20sMoments}`}
          sub="Target: 2–4 moments"
          ok={!metrics.openingWarning}
        />
        <StatCard
          label="Music Level"
          value={`${Math.round((project.cues.music_level ?? 0.2) * 100)}%`}
          sub={`Fades ${metrics.musicFadeIn.toFixed(1)}s / ${metrics.musicFadeOut.toFixed(1)}s`}
          ok={!metrics.musicEarlyStopWarning}
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Project Cues */}
        <section className="rounded-2xl border border-white/10 bg-[#150f26] overflow-hidden flex flex-col max-h-[540px]">
          <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#49cbe8]" />
              <h3 className="text-sm font-semibold">{project.title} — cues.json</h3>
            </div>
            <span className="text-[11px] font-mono-code text-[#9a8ebc]">
              {project.cues.sfx.length} sfx · {project.cues.music.length} music
            </span>
          </div>
          <div className="overflow-y-auto flex-1 divide-y divide-white/5">
            {project.cues.music.length > 0 && (
              <div className="p-3 bg-white/[0.02] space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9a8ebc] flex items-center gap-1.5">
                  <Music className="w-3 h-3 text-[#49cbe8]" /> Music Beds
                </div>
                {project.cues.music.map((m, i) => (
                  <button
                    key={i}
                    onClick={() => onJumpToTime(m.start)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] flex items-center justify-between text-xs transition"
                  >
                    <span className="font-mono-code text-[#7ae0f5]">
                      {m.start.toFixed(2)}s – {m.end.toFixed(2)}s
                    </span>
                    <span className="text-[#c9bee4]">
                      {m.bpm} bpm · {m.lead || 'pluck'}
                      {m.hard_stop ? ' · hard stop' : ''}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {project.cues.sfx.map((cue, i) => {
              const smpName = cue.fx === 'smp' ? String(cue.args?.[0] || '') : null;
              return (
                <div
                  key={i}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition"
                >
                  <button
                    onClick={() => onJumpToTime(cue.t)}
                    className="text-left flex items-center gap-3 min-w-0 flex-1"
                  >
                    <span className="font-mono-code text-xs text-[#49cbe8] shrink-0 w-14">
                      {cue.t.toFixed(2)}s
                    </span>
                    <span
                      className={`text-xs font-mono-code px-2 py-0.5 rounded shrink-0 ${
                        cue.fx === 'hear'
                          ? 'bg-[#49cbe8]/20 text-[#9ee8f8]'
                          : 'bg-white/8 text-[#e6e0f5]'
                      }`}
                    >
                      {cue.fx}
                    </span>
                    <span className="text-xs text-[#b8add4] truncate">
                      {smpName || (cue.args ? JSON.stringify(cue.args) : '')}
                    </span>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-code text-[11px] text-[#8e82ad]">
                      g={cue.g ?? 0.6}
                    </span>
                    {smpName && (
                      <button
                        onClick={() => playSample(smpName)}
                        className="p-1.5 rounded-md bg-white/5 hover:bg-[#0049cf] text-[#e6e0f5] transition"
                        title={`Play ${smpName}`}
                      >
                        <Play className="w-3 h-3 fill-current" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 103 CC0 SFX Library */}
        <section className="rounded-2xl border border-white/10 bg-[#150f26] overflow-hidden flex flex-col max-h-[540px]">
          <div className="px-4 py-3 border-b border-white/8 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#49cbe8]" />
                <h3 className="text-sm font-semibold">Recorded SFX Bank ({SFX_LIST.length} CC0 .ogg)</h3>
              </div>
              <span className="text-[11px] font-mono-code text-[#9a8ebc]">{filtered.length} shown</span>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8e82ad]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search footsteps, door, bell, heartbeat…"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0d0918] border border-white/10 text-xs text-white placeholder:text-[#7c709c] focus:outline-none focus:border-[#49cbe8]"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[#0d0918] border border-white/10 text-xs text-[#e6e0f5] focus:outline-none focus:border-[#49cbe8]"
              >
                {categories.map((c) => (
                  <option key={c} value={c} className="bg-[#150f26]">
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="overflow-y-auto flex-1 divide-y divide-white/5">
            {filtered.map((s) => (
              <button
                key={s.name}
                onClick={() => playSample(s.name)}
                className={`w-full px-4 py-2 flex items-center justify-between text-left transition ${
                  playingName === s.name ? 'bg-[#0049cf]/30' : 'hover:bg-white/[0.04]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-mono-code text-[#f3effc] truncate">{s.name}</div>
                  <div className="text-[11px] text-[#9a8ebc]">
                    {s.category}
                    {s.length ? ` · ${s.length.toFixed(2)}s` : ''}
                    {s.hitAt ? ` · hit ${s.hitAt.toFixed(2)}s` : ''}
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-[#49cbe8] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string; sub: string; ok: boolean }> = ({
  label,
  value,
  sub,
  ok,
}) => (
  <div className="rounded-xl border border-white/10 bg-[#150f26] px-4 py-3.5 flex items-start justify-between gap-2">
    <div>
      <div className="text-[11px] uppercase tracking-wider text-[#9a8ebc] font-semibold">{label}</div>
      <div className="text-xl font-bold text-white mt-0.5">{value}</div>
      <div className="text-xs text-[#a89cc8] mt-0.5">{sub}</div>
    </div>
    {ok ? (
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
    ) : (
      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
    )}
  </div>
);
