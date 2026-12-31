import coreCode from '../toi/engine/core.js?raw';
import characterCode from '../toi/engine/character.js?raw';
import setsCode from '../toi/engine/sets.js?raw';
import fxCode from '../toi/engine/fx.js?raw';

import world1Code from '../toi/library/world1.js?raw';
import world2Code from '../toi/library/world2.js?raw';
import world3Code from '../toi/library/world3.js?raw';
import world4Code from '../toi/library/world4.js?raw';
import world5Code from '../toi/library/world5.js?raw';

import demoStoryCode from '../toi/projects/demo_mann_ki_awaaz/story.js?raw';
import demoCues from '../toi/projects/demo_mann_ki_awaaz/cues.json';
import demoTimings from '../toi/projects/demo_mann_ki_awaaz/timings.json';
import demoScript from '../toi/projects/demo_mann_ki_awaaz/script.json';

import mindReaderStoryCode from '../toi/projects/example_mind_reader/story.js?raw';
import mindReaderCues from '../toi/projects/example_mind_reader/cues.json';
import mindReaderTimings from '../toi/projects/example_mind_reader/timings.json';
import mindReaderEnv from '../toi/projects/example_mind_reader/env.json';

import ruleOneStoryCode from '../toi/projects/rule_one/story.js?raw';
import ruleOneCues from '../toi/projects/rule_one/cues.json';
import ruleOneTimings from '../toi/projects/rule_one/timings.json';

import ruleOnePart2StoryCode from '../toi/projects/rule_one_part2/story.js?raw';
import ruleOnePart2Cues from '../toi/projects/rule_one_part2/cues.json';
import ruleOnePart2Timings from '../toi/projects/rule_one_part2/timings.json';

import templateStoryCode from '../toi/projects/_template/story.js?raw';
import templateCues from '../toi/projects/_template/cues.json';
import templateScript from '../toi/projects/_template/script.json';
import { getShotDisplayName } from './toiNames';

export type ProjectId =
  | 'rule_one_part2'
  | 'rule_one'
  | 'demo_mann_ki_awaaz'
  | 'example_mind_reader'
  | '_template';

export interface PhraseTiming {
  id?: string;
  ro?: string;
  hi?: string;
  heard?: string;
  text?: string;
  start: number;
  end: number;
}

export interface SfxCue {
  t: number;
  fx: string;
  g?: number;
  pan?: number;
  args?: any[];
}

export interface MusicSection {
  start: number;
  end: number;
  bpm: number;
  chords: number[][];
  beats_per_chord?: number;
  pad?: number;
  lead?: 'pluck' | 'piano';
  oct?: number;
  arp?: [number, number, number][];
  bass?: [number, number, number][];
  drums?: [number, string][];
  hard_stop?: number;
}

export interface CuesData {
  duration: number;
  voice?: string;
  room?: number;
  gain_db?: number;
  sfx_level?: number;
  music_level?: number;
  music_fade_in?: number;
  music_fade_out?: number;
  stop_fade?: number;
  sfx: SfxCue[];
  music: MusicSection[];
}

export interface ProjectMeta {
  id: ProjectId;
  title: string;
  subtitle: string;
  description: string;
  duration: number;
  fps: number;
  width: number;
  height: number;
  audioUrl?: string;
  cues: CuesData;
  phrases: PhraseTiming[];
  script?: any;
  hasEnv?: boolean;
  shotCount: number;
}

export interface ShotEntry {
  index: number;
  key: string;
  fnName: string;
  start: number;
  end: number;
  duration: number;
  grade?: Record<string, any>;
}

export interface LoadedStory {
  DUR: number;
  T: Record<string, number>;
  HIT?: number;
  SHOTS: [number, (c: CanvasRenderingContext2D, t: number) => void, Record<string, any>?][];
  draw: (cv: HTMLCanvasElement, c: CanvasRenderingContext2D, frame: number) => void;
}

// Browser shim for @napi-rs/canvas
const browserCanvasShim = {
  createCanvas(w: number, h: number) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
  },
  Path2D: typeof window !== 'undefined' ? window.Path2D : class {},
};

const SOURCE_MAP: Record<string, string> = {
  'engine/core.js': coreCode,
  'engine/character.js': characterCode,
  'engine/sets.js': setsCode,
  'engine/fx.js': fxCode,
  'library/world1.js': world1Code,
  'library/world2.js': world2Code,
  'library/world3.js': world3Code,
  'library/world4.js': world4Code,
  'library/world5.js': world5Code,
  'projects/rule_one_part2/story.js': ruleOnePart2StoryCode,
  'projects/rule_one/story.js': ruleOneStoryCode,
  'projects/demo_mann_ki_awaaz/story.js': demoStoryCode,
  'projects/example_mind_reader/story.js': mindReaderStoryCode,
  'projects/_template/story.js': templateStoryCode,
};

const JSON_MAP: Record<string, any> = {
  'projects/example_mind_reader/env.json': mindReaderEnv,
};

function normalizePath(fromFile: string, request: string): string {
  if (request === '@napi-rs/canvas') return '@napi-rs/canvas';
  const baseParts = fromFile.split('/').slice(0, -1);
  const reqParts = request.split('/');
  for (const part of reqParts) {
    if (!part || part === '.') continue;
    if (part === '..') baseParts.pop();
    else baseParts.push(part);
  }
  let joined = baseParts.join('/');
  if (!joined.endsWith('.js') && !joined.endsWith('.json')) {
    joined += '.js';
  }
  return joined;
}

const moduleCache: Record<string, any> = {};

function requireModule(id: string): any {
  if (id === '@napi-rs/canvas') return browserCanvasShim;
  if (id in JSON_MAP) return JSON_MAP[id];
  if (id in moduleCache) return moduleCache[id].exports;

  const code = SOURCE_MAP[id];
  if (!code) {
    throw new Error(`Module not found in toi-style runtime: ${id}`);
  }

  const mod = { exports: {} as any };
  moduleCache[id] = mod;

  const localRequire = (req: string) => requireModule(normalizePath(id, req));
  const fn = new Function('require', 'module', 'exports', code);
  fn(localRequire, mod, mod.exports);
  return mod.exports;
}

export function getEngineCore() {
  return requireModule('engine/core.js');
}

export function getEngineCharacter() {
  return requireModule('engine/character.js');
}

export function getEngineSets() {
  return requireModule('engine/sets.js');
}

export function getEngineFx() {
  return requireModule('engine/fx.js');
}

export function getWorldLibrary() {
  return requireModule('library/world5.js');
}

export function loadProject(id: ProjectId): LoadedStory {
  return requireModule(`projects/${id}/story.js`) as LoadedStory;
}

function normalizeTimings(raw: any): PhraseTiming[] {
  const list = raw?.phrases || raw?.cues || [];
  return list.map((p: any, i: number) => ({
    id: p.id || `p${i + 1}`,
    ro: p.ro || p.heard || p.text || '',
    hi: p.hi || '',
    start: Number(p.start) || 0,
    end: Number(p.end) || Number(p.start) + 1,
  }));
}

export const PROJECTS: ProjectMeta[] = [
  {
    id: 'rule_one_part2',
    title: 'Rule One — Part 2 (The Borrower)',
    subtitle: '1:57 Story · 24 Shots · Full Film Ready',
    description:
      'Part 2 starring Dovvi and Mom: the party photo buzz, whip pan to the door, the Borrower legend, the two-sisters photo, silence reveal, and the voice crying outside the kitchen window.',
    duration: 116.9,
    fps: 30,
    width: 1920,
    height: 1080,
    cues: ruleOnePart2Cues as unknown as CuesData,
    phrases: normalizeTimings(ruleOnePart2Timings),
    shotCount: 24,
  },
  {
    id: 'rule_one',
    title: 'Rule One (Look Under the Door)',
    subtitle: '1:51 Story · 31 Shots · Custom Audio Ready',
    description:
      'Word-level synced horror story starring Dovvi, Mom, and his best friend—from the four rules and window knock to 9:00 PM, three slow knocks, and the unbroken line of porch light under the door.',
    duration: 111.0,
    fps: 30,
    width: 1920,
    height: 1080,
    cues: ruleOneCues as unknown as CuesData,
    phrases: normalizeTimings(ruleOneTimings),
    shotCount: 31,
  },
  {
    id: 'demo_mann_ki_awaaz',
    title: 'Voice in Their Minds',
    subtitle: '20 s Demo · School Hall',
    description:
      'Complete 12-shot demo film with hearing waves, thought bubbles, Marcus locker slam, cafeteria flashback, and lunchbox ending.',
    duration: 20.0,
    fps: 30,
    width: 1920,
    height: 1080,
    audioUrl: '/toi/audio/demo_vo.wav',
    cues: demoCues as unknown as CuesData,
    phrases: normalizeTimings(demoTimings),
    script: demoScript,
    shotCount: 13,
  },
  {
    id: 'example_mind_reader',
    title: 'Mind Reader (Full Film)',
    subtitle: '106.3 s Example · 71 Shots',
    description:
      'Full multi-location reference film spanning home, kitchen, classroom, hospital, office, bus, rooftop, auditorium, inner worlds, and outro with env.json lip-sync.',
    duration: 3189 / 30,
    fps: 30,
    width: 1920,
    height: 1080,
    cues: mindReaderCues as unknown as CuesData,
    phrases: normalizeTimings(mindReaderTimings),
    hasEnv: true,
    shotCount: 71,
  },
  {
    id: '_template',
    title: 'Starter Template',
    subtitle: '4 s Template · 2 Shots',
    description:
      'Minimal two-shot starter corridor template demonstrating camera ramps, walking cycle, expression blending, and floating dust motes.',
    duration: 4.0,
    fps: 30,
    width: 1920,
    height: 1080,
    cues: templateCues as unknown as CuesData,
    phrases: normalizeTimings(templateScript),
    script: templateScript,
    shotCount: 2,
  },
];

export function getShotList(id: ProjectId): ShotEntry[] {
  const story = loadProject(id);
  const reverseT = new Map<string, string>();
  for (const [k, v] of Object.entries(story.T || {})) {
    reverseT.set(v.toFixed(3), k);
  }
  return story.SHOTS.map((shot, idx) => {
    const start = shot[0];
    const next = story.SHOTS[idx + 1];
    const end = next ? next[0] : story.DUR;
    const rawKey = reverseT.get(start.toFixed(3)) || `shot_${idx + 1}`;
    const key = getShotDisplayName(rawKey);
    const fnName = getShotDisplayName(shot[1]?.name || rawKey);
    return {
      index: idx,
      key,
      fnName,
      start,
      end,
      duration: Math.max(0.01, end - start),
      grade: shot[2],
    };
  });
}

export function renderContactSheetCanvas(
  id: ProjectId,
  times: number[],
  cols = 4,
  cellW = 480,
  cellH = 270
): HTMLCanvasElement {
  const story = loadProject(id);
  const { W, H, FPS } = getEngineCore();
  const rows = Math.max(1, Math.ceil(times.length / cols));
  const frameCv = browserCanvasShim.createCanvas(W, H);
  const frameCtx = frameCv.getContext('2d')!;
  const sheet = browserCanvasShim.createCanvas(cellW * cols, cellH * rows);
  const q = sheet.getContext('2d')!;
  q.fillStyle = '#0e0a1a';
  q.fillRect(0, 0, sheet.width, sheet.height);

  times.forEach((t, i) => {
    const f = Math.max(0, Math.min(Math.round(story.DUR * FPS) - 1, Math.round(t * FPS)));
    story.draw(frameCv, frameCtx, f);
    const x = (i % cols) * cellW;
    const y = Math.floor(i / cols) * cellH;
    q.drawImage(frameCv, x, y, cellW, cellH);
    q.fillStyle = 'rgba(14,10,26,0.72)';
    q.fillRect(x + 8, y + cellH - 28, 86, 20);
    q.fillStyle = '#f3effc';
    q.font = '600 12px "JetBrains Mono", monospace';
    q.textBaseline = 'middle';
    q.fillText(`${t.toFixed(2)}s · f${f}`, x + 14, y + cellH - 18);
  });

  return sheet;
}

export interface MixMetrics {
  cueCount: number;
  momentCount: number;
  momentsPerMinute: number;
  first20sMoments: number;
  busyWarning: boolean;
  openingWarning: boolean;
  musicFadeIn: number;
  musicFadeOut: number;
  musicEndsAt: number;
  musicEarlyStopWarning: boolean;
}

export function analyzeCues(cues: CuesData): MixMetrics {
  const D = cues.duration || 1;
  const sorted = [...(cues.sfx || [])].sort((a, b) => a.t - b.t);
  const ev: [number, string, number][] = [];
  for (const c of sorted) {
    const key = `${c.fx}:${String(c.args?.[0] ?? '').slice(0, 14)}`;
    if (ev.length && ev[ev.length - 1][1] === key && c.t - ev[ev.length - 1][2] < 0.8) {
      ev[ev.length - 1][2] = c.t;
    } else {
      ev.push([c.t, key, c.t]);
    }
  }
  const momentsPerMinute = (ev.length / D) * 60;
  const first20sMoments = ev.filter((e) => e[0] < 20).length;
  const fi = cues.music_fade_in ?? (D * 0.7 < 10 ? D * 0.25 : 5);
  const fo = cues.music_fade_out ?? (D * 0.7 < 10 ? D * 0.25 : 5);
  const musicEndsAt = cues.music?.length ? Math.max(...cues.music.map((m) => m.end)) : 0;

  return {
    cueCount: sorted.length,
    momentCount: ev.length,
    momentsPerMinute,
    first20sMoments,
    busyWarning: D >= 30 && momentsPerMinute > 20,
    openingWarning: D >= 30 && fi > 0 && first20sMoments > 5,
    musicFadeIn: fi,
    musicFadeOut: fo,
    musicEndsAt,
    musicEarlyStopWarning: Boolean(cues.music?.length && fo > 0 && musicEndsAt < D - fo * 0.5),
  };
}
