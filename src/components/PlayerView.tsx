import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Grid,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  analyzeCues,
  getEngineCore,
  getShotList,
  loadProject,
  renderContactSheetCanvas,
  type ProjectMeta,
} from '../lib/toiRuntime';
import { toiAudio } from '../lib/toiAudio';
import {
  exportOfflineMp4,
  isWebCodecsExportSupported,
  type ExportProgress,
} from '../lib/mp4Export';

interface PlayerViewProps {
  project: ProjectMeta;
  seekRequest?: { time: number; nonce: number } | null;
}

const fmtTime = (s: number) => {
  const clamped = Math.max(0, s);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs.toFixed(2)}`;
};

const fmtBytes = (bytes: number) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const fmtEta = (ms: number | null) => {
  if (ms === null || !Number.isFinite(ms) || ms <= 0) return '';
  const s = Math.max(1, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s left` : `${s}s left`;
};

export const PlayerView: React.FC<PlayerViewProps> = ({ project, seekRequest }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playheadRef = useRef<HTMLDivElement | null>(null);
  const timeLabelRef = useRef<HTMLSpanElement | null>(null);
  const frameLabelRef = useRef<HTMLSpanElement | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const lastRenderedFrameRef = useRef<number>(-1);
  const lastUiSyncRef = useRef<number>(0);
  const lastShotIdxRef = useRef<number>(-1);
  const exportAbortRef = useRef<AbortController | null>(null);
  const exportUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const customAudioUrlRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [uiTime, setUiTime] = useState(0);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [enableVoice, setEnableVoice] = useState(true);
  const [enableSfx, setEnableSfx] = useState(true);
  const [enableMusic, setEnableMusic] = useState(true);
  const [showTranscript, setShowTranscript] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [isGeneratingSheet, setIsGeneratingSheet] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<{
    fileName: string;
    url: string;
    byteSize: number;
    videoCodec: string;
    audioCodec: string | null;
  } | null>(null);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const [customAudioDuration, setCustomAudioDuration] = useState<number | null>(null);

  const activeAudioUrl = customAudioUrl || project.audioUrl;

  // Latest toggle refs so the RAF loop never restarts unnecessarily on mute toggle
  const loopRef = useRef(loop);
  const speedRef = useRef(speed);
  const enableVoiceRef = useRef(enableVoice);
  const enableSfxRef = useRef(enableSfx);
  const enableMusicRef = useRef(enableMusic);
  const activeAudioUrlRef = useRef<string | undefined>(activeAudioUrl);
  loopRef.current = loop;
  speedRef.current = speed;
  enableVoiceRef.current = enableVoice;
  enableSfxRef.current = enableSfx;
  enableMusicRef.current = enableMusic;
  activeAudioUrlRef.current = activeAudioUrl;

  const story = useMemo(() => {
    try {
      setRenderError(null);
      return loadProject(project.id);
    } catch (e: any) {
      setRenderError(e?.message || 'Failed to load story module');
      return null;
    }
  }, [project.id]);

  const shots = useMemo(() => {
    if (!story) return [];
    try {
      return getShotList(project.id);
    } catch {
      return [];
    }
  }, [project.id, story]);

  const metrics = useMemo(() => analyzeCues(project.cues), [project.cues]);

  const shotMeta = useMemo(
    () =>
      shots.map((shot) => ({
        phrase: project.phrases.find(
          (p) => p.start < shot.end - 0.1 && p.end > shot.start + 0.1
        ),
        sfx: project.cues.sfx.filter((c) => c.t >= shot.start && c.t < shot.end),
      })),
    [shots, project.phrases, project.cues.sfx]
  );

  const { W, H, FPS } = useMemo(() => getEngineCore(), []);
  const dur = story?.DUR ?? project.duration;
  const totalFrames = useMemo(() => Math.round(dur * FPS), [dur, FPS]);

  const updateDomClock = (t: number, frame: number) => {
    const pct = dur > 0 ? Math.min(100, Math.max(0, (t / dur) * 100)) : 0;
    if (playheadRef.current) {
      playheadRef.current.style.left = `${pct}%`;
    }
    if (timeLabelRef.current) {
      timeLabelRef.current.textContent = fmtTime(t);
    }
    if (frameLabelRef.current) {
      frameLabelRef.current.textContent = `f${frame}/${totalFrames}`;
    }
  };

  /**
   * Single deterministic scene renderer for any time t (in seconds).
   * Shared by both the live preview player and offline WebCodecs MP4 export.
   * Contains no requestAnimationFrame timing, setTimeout, CSS animations, or unseeded Math.random.
   */
  const renderFrame = (t: number): number => {
    const cv = canvasRef.current;
    if (!cv || !story) return 0;
    const clampedT = Math.max(0, Math.min(dur - 1 / FPS, t));
    const frame = Math.min(totalFrames - 1, Math.max(0, Math.round(clampedT * FPS)));
    const ctx = cv.getContext('2d', { alpha: false });
    if (!ctx) return frame;
    story.draw(cv, ctx, frame);
    return frame;
  };

  const drawFrameIfNeeded = (t: number, force = false) => {
    if (!canvasRef.current || !story) return;
    const clampedT = Math.max(0, Math.min(dur - 1 / FPS, t));
    const frame = Math.min(totalFrames - 1, Math.max(0, Math.round(clampedT * FPS)));
    if (!force && frame === lastRenderedFrameRef.current) return;
    lastRenderedFrameRef.current = frame;

    try {
      renderFrame(clampedT);
      if (renderError) setRenderError(null);
    } catch (e: any) {
      setRenderError(e?.message || `Render error at frame ${frame}`);
    }
    updateDomClock(clampedT, frame);
  };

  const findShotIndex = (t: number) => {
    let idx = 0;
    for (const q of shots) {
      if (t >= q.start - 1e-6) idx = q.index;
    }
    return idx;
  };

  // Clean up any loaded or exported object URLs and cancel active export on unmount
  useEffect(() => {
    return () => {
      if (customAudioUrlRef.current) {
        URL.revokeObjectURL(customAudioUrlRef.current);
        customAudioUrlRef.current = null;
      }
      if (exportUrlRef.current) {
        URL.revokeObjectURL(exportUrlRef.current);
        exportUrlRef.current = null;
      }
      exportAbortRef.current?.abort();
    };
  }, []);

  // Preload voice & SFX samples when project changes
  useEffect(() => {
    exportAbortRef.current?.abort();
    toiAudio.stop();
    if (customAudioUrlRef.current) {
      URL.revokeObjectURL(customAudioUrlRef.current);
      customAudioUrlRef.current = null;
    }
    if (exportUrlRef.current) {
      URL.revokeObjectURL(exportUrlRef.current);
      exportUrlRef.current = null;
    }
    setCustomAudioUrl(null);
    setCustomAudioName(null);
    setCustomAudioDuration(null);
    setLastExport(null);
    setExportError(null);
    toiAudio.prepareVoice(project.audioUrl);
    toiAudio.preloadProjectSamples(project.cues);
    setIsPlaying(false);
    timeRef.current = 0;
    lastRenderedFrameRef.current = -1;
    lastShotIdxRef.current = 0;
    setUiTime(0);
    setSheetUrl(null);
    const id = window.requestAnimationFrame(() => drawFrameIfNeeded(0, true));
    return () => {
      window.cancelAnimationFrame(id);
      toiAudio.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, story]);

  // Live mute & speed updates WITHOUT seeking voice
  useEffect(() => {
    toiAudio.setVoiceMuted(!enableVoice);
  }, [enableVoice]);

  useEffect(() => {
    toiAudio.setVoiceRate(speed);
  }, [speed]);

  const handleLoadAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (isExporting) return;
    setIsPlaying(false);
    toiAudio.stop();

    if (customAudioUrlRef.current) {
      URL.revokeObjectURL(customAudioUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customAudioUrlRef.current = url;
    activeAudioUrlRef.current = url;
    setCustomAudioUrl(url);
    setCustomAudioName(file.name);
    setCustomAudioDuration(null);
    setEnableVoice(true);

    toiAudio.prepareVoice(url);
    const probe = new Audio(url);
    probe.preload = 'metadata';
    probe.addEventListener(
      'loadedmetadata',
      () => {
        if (Number.isFinite(probe.duration) && probe.duration > 0) {
          setCustomAudioDuration(probe.duration);
        }
      },
      { once: true }
    );

    timeRef.current = 0;
    lastRenderedFrameRef.current = -1;
    lastShotIdxRef.current = 0;
    setUiTime(0);
    drawFrameIfNeeded(0, true);
  };

  const handleClearCustomAudio = () => {
    if (isExporting) return;
    setIsPlaying(false);
    toiAudio.stop();
    if (customAudioUrlRef.current) {
      URL.revokeObjectURL(customAudioUrlRef.current);
      customAudioUrlRef.current = null;
    }
    activeAudioUrlRef.current = project.audioUrl;
    setCustomAudioUrl(null);
    setCustomAudioName(null);
    setCustomAudioDuration(null);
    toiAudio.prepareVoice(project.audioUrl);
    timeRef.current = 0;
    lastRenderedFrameRef.current = -1;
    lastShotIdxRef.current = 0;
    setUiTime(0);
    drawFrameIfNeeded(0, true);
  };

  const seekTo = (t: number, restartAudio = true) => {
    if (isExporting) return;
    const clamped = Math.max(0, Math.min(dur - 0.001, t));
    timeRef.current = clamped;
    lastUiSyncRef.current = performance.now();
    lastShotIdxRef.current = findShotIndex(clamped);
    setUiTime(clamped);
    drawFrameIfNeeded(clamped, true);
    if (isPlaying && restartAudio) {
      toiAudio.startMusic(project.cues, clamped, speedRef.current, enableMusicRef.current);
      if (activeAudioUrlRef.current) {
        toiAudio.startVoice(activeAudioUrlRef.current, clamped, speedRef.current, !enableVoiceRef.current);
      }
      lastTickRef.current = performance.now();
    }
  };

  // Handle external seek requests (e.g. from Sound & Cues tab)
  useEffect(() => {
    if (!seekRequest) return;
    seekTo(seekRequest.time, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seekRequest?.nonce]);

  // Main playback loop (voice audio is MASTER CLOCK when present — NEVER seeks voice inside RAF!)
  useEffect(() => {
    if (!isPlaying || !story) {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      toiAudio.stop();
      return;
    }

    lastTickRef.current = performance.now();
    lastUiSyncRef.current = performance.now();

    const voiceUrl = activeAudioUrlRef.current;
    toiAudio.ensureContext();
    toiAudio.startMusic(project.cues, timeRef.current, speedRef.current, enableMusicRef.current);
    if (voiceUrl) {
      toiAudio.startVoice(voiceUrl, timeRef.current, speedRef.current, !enableVoiceRef.current);
    }

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTickRef.current) / 1000)) * speedRef.current;
      lastTickRef.current = now;

      const curVoiceUrl = activeAudioUrlRef.current;
      // Read voice audio clock directly (never write voiceEl.currentTime here!)
      const voiceT = curVoiceUrl ? toiAudio.getVoiceTime() : null;
      let next = voiceT !== null ? voiceT : timeRef.current + dt;

      const ended = next >= dur || (curVoiceUrl && toiAudio.isVoiceEnded() && next >= dur - 2.5);

      if (ended) {
        if (loopRef.current) {
          next = 0;
          timeRef.current = 0;
          lastRenderedFrameRef.current = -1;
          toiAudio.startMusic(project.cues, 0, speedRef.current, enableMusicRef.current);
          if (curVoiceUrl) {
            toiAudio.startVoice(curVoiceUrl, 0, speedRef.current, !enableVoiceRef.current);
          }
          drawFrameIfNeeded(0, true);
          setUiTime(0);
          lastUiSyncRef.current = now;
          rafRef.current = window.requestAnimationFrame(tick);
          return;
        } else {
          next = dur - 1 / FPS;
          timeRef.current = next;
          drawFrameIfNeeded(next, true);
          setUiTime(next);
          setIsPlaying(false);
          return;
        }
      }

      timeRef.current = next;
      // Trigger SFX monotonically against true playback time
      toiAudio.tickSfx(project.cues, next, enableSfxRef.current);

      // Draw ONLY when the 30fps frame number actually changes
      drawFrameIfNeeded(next, false);

      // Throttle React state updates so the 71-shot sidebar doesn't cause frame drops
      const shotIdx = findShotIndex(next);
      if (shotIdx !== lastShotIdxRef.current || now - lastUiSyncRef.current > 120) {
        lastShotIdxRef.current = shotIdx;
        lastUiSyncRef.current = now;
        setUiTime(next);
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, project.id, story]);

  // Restart music cleanly when user toggles music or speed while playing (does NOT touch voice position)
  useEffect(() => {
    if (!isPlaying) return;
    toiAudio.startMusic(project.cues, timeRef.current, speed, enableMusic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enableMusic, speed]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (isExporting) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekTo(timeRef.current - (e.shiftKey ? 1 : 1 / FPS));
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekTo(timeRef.current + (e.shiftKey ? 1 : 1 / FPS));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, isExporting, FPS, story]);

  const activeShot = useMemo(() => {
    let s = shots[0];
    for (const q of shots) {
      if (uiTime >= q.start - 1e-6) s = q;
    }
    return s;
  }, [shots, uiTime]);

  const activePhrase = useMemo(() => {
    return project.phrases.find((p) => uiTime >= p.start - 0.1 && uiTime <= p.end + 0.15) || null;
  }, [project.phrases, uiTime]);

  const activeMusic = useMemo(() => {
    return project.cues.music.find((m) => uiTime >= m.start && uiTime <= m.end) || null;
  }, [project.cues.music, uiTime]);

  const jumpShot = (delta: number) => {
    if (!shots.length) return;
    const idx = activeShot ? activeShot.index : 0;
    const target = shots[Math.max(0, Math.min(shots.length - 1, idx + delta))];
    if (target) seekTo(target.start);
  };

  const handleSavePng = () => {
    const cv = canvasRef.current;
    if (!cv) return;
    const link = document.createElement('a');
    link.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_f${Math.round(timeRef.current * FPS)}.png`;
    link.href = cv.toDataURL('image/png');
    link.click();
  };

  const handleGenerateSheet = () => {
    setIsGeneratingSheet(true);
    window.setTimeout(() => {
      try {
        const sampleTimes = shots.slice(0, 20).map((s) => Number((s.start + s.duration * 0.48).toFixed(2)));
        const sheet = renderContactSheetCanvas(project.id, sampleTimes, 4, 480, 270);
        setSheetUrl(sheet.toDataURL('image/png'));
      } finally {
        setIsGeneratingSheet(false);
      }
    }, 30);
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
  };

  const handleExportMp4 = async () => {
    if (isExporting) {
      handleCancelExport();
      return;
    }
    const cv = canvasRef.current;
    if (!cv || !story) return;

    if (!isWebCodecsExportSupported()) {
      setExportError(
        'Offline MP4 export requires WebCodecs (supported in current Chrome, Edge, and Safari over HTTPS).'
      );
      return;
    }

    // Pause live preview so offline frame rendering has exclusive canvas ownership
    const savedTime = timeRef.current;
    setIsPlaying(false);
    toiAudio.stop();
    setExportError(null);
    if (exportUrlRef.current) {
      URL.revokeObjectURL(exportUrlRef.current);
      exportUrlRef.current = null;
    }
    setLastExport(null);

    const abort = new AbortController();
    exportAbortRef.current = abort;
    setIsExporting(true);
    setExportProgress({
      phase: 'preparing',
      frame: 0,
      totalFrames,
      percent: 0,
      elapsedMs: 0,
      etaMs: null,
    });

    const slug =
      project.id === 'rule_one'
        ? 'rule_one_dovvi'
        : project.title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const fileName = `${slug}.mp4`;

    try {
      const result = await exportOfflineMp4({
        canvas: cv,
        duration: dur,
        fps: FPS,
        renderFrame: (t) => {
          const frame = renderFrame(t);
          updateDomClock(t, frame);
        },
        renderAudio: () =>
          toiAudio.renderOfflineMix(project.cues, {
            duration: dur,
            audioUrl: activeAudioUrlRef.current,
            includeVoice: enableVoiceRef.current,
            includeSfx: enableSfxRef.current,
            includeMusic: enableMusicRef.current,
            sampleRate: 48000,
          }),
        onProgress: (p) => setExportProgress(p),
        signal: abort.signal,
      });

      const url = URL.createObjectURL(result.blob);
      exportUrlRef.current = url;
      setLastExport({
        fileName,
        url,
        byteSize: result.byteSize,
        videoCodec: result.videoCodec,
        audioCodec: result.audioCodec,
      });

      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setExportError(err?.message || 'Offline MP4 export failed.');
      }
    } finally {
      exportAbortRef.current = null;
      setIsExporting(false);
      setExportProgress(null);
      lastRenderedFrameRef.current = -1;
      drawFrameIfNeeded(savedTime, true);
    }
  };

  const frameNum = Math.min(totalFrames - 1, Math.max(0, Math.round(uiTime * FPS)));
  const progressPct = dur > 0 ? (uiTime / dur) * 100 : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-5">
      {/* Main stage column */}
      <div className="space-y-4 min-w-0">
        {/* Canvas Monitor */}
        <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#070510] shadow-2xl shadow-black/50">
          <div className="aspect-video w-full relative">
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              className="w-full h-full block cursor-pointer"
              onClick={() => {
                if (!isExporting) setIsPlaying((p) => !p);
              }}
            />
            {renderError && (
              <div className="absolute inset-0 bg-[#1a0926]/90 flex items-center justify-center p-6 text-center">
                <div className="max-w-md space-y-2">
                  <p className="text-rose-300 font-semibold">Canvas render issue</p>
                  <p className="text-xs font-mono-code text-rose-200/80 break-all">{renderError}</p>
                </div>
              </div>
            )}
            {isExporting && exportProgress && (
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#090612]/95 via-[#090612]/80 to-transparent">
                <div className="max-w-xl mx-auto rounded-xl border border-[#49cbe8]/35 bg-[#120d21]/95 px-4 py-3 shadow-2xl space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-white flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#49cbe8] animate-pulse" />
                      {exportProgress.phase === 'preparing' && 'Preparing MP4 encoder…'}
                      {exportProgress.phase === 'audio' && 'Rendering audio mix…'}
                      {exportProgress.phase === 'encoding' && 'Exporting MP4 (1920×1080 · 30 fps)'}
                      {exportProgress.phase === 'finalizing' && 'Finalizing MP4…'}
                    </span>
                    <span className="font-mono-code text-[11px] text-[#9bc2ff]">
                      {exportProgress.frame}/{exportProgress.totalFrames} · {Math.round(exportProgress.percent)}%
                      {exportProgress.etaMs ? ` · ${fmtEta(exportProgress.etaMs)}` : ''}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0049cf] to-[#49cbe8] transition-[width] duration-100"
                      style={{ width: `${Math.min(100, Math.max(0, exportProgress.percent))}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Info strip under monitor (respects "no captions burned into picture") */}
          {showTranscript && (
            <div className="px-4 py-2.5 border-t border-white/8 bg-[#120d21] flex flex-wrap items-center justify-between gap-3 min-h-[48px]">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="px-2 py-0.5 rounded bg-[#0049cf]/30 border border-[#3f83f5]/40 text-[#9bc2ff] text-[11px] font-mono-code shrink-0">
                  {activeShot ? `#${activeShot.index + 1} ${activeShot.key}` : '—'}
                </span>
                <p className="text-sm text-[#f3effc] truncate">
                  {activePhrase ? (
                    <span>{activePhrase.ro}</span>
                  ) : (
                    <span className="text-[#8e82ad] italic">
                      {project.phrases.length ? 'Silent beat' : 'No script lines'}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono-code text-[#a89cc8] shrink-0">
                {activeMusic && (
                  <span className="flex items-center gap-1 text-[#49cbe8]">
                    <Music className="w-3 h-3" /> {activeMusic.bpm} bpm
                  </span>
                )}
                <span ref={frameLabelRef}>f{frameNum}/{totalFrames}</span>
              </div>
            </div>
          )}
        </div>

        {/* Transport & Timeline */}
        <div className="rounded-2xl border border-white/10 bg-[#150f26] p-4 space-y-3.5">
          {/* Timeline track */}
          <div className="space-y-1.5">
            <div
              className="relative h-12 rounded-lg bg-[#0d0918] border border-white/8 overflow-hidden cursor-pointer select-none"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seekTo(ratio * dur);
              }}
            >
              {/* Shot blocks */}
              {shots.map((s) => {
                const left = (s.start / dur) * 100;
                const width = Math.max(0.25, (s.duration / dur) * 100);
                const isActive = activeShot?.index === s.index;
                return (
                  <div
                    key={s.index}
                    title={`${s.index + 1}. ${s.key} (${s.start.toFixed(2)}s – ${s.end.toFixed(2)}s)`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                    className={`absolute top-0 bottom-0 border-r border-[#0d0918] transition-colors ${
                      isActive ? 'bg-[#0049cf]/45' : s.index % 2 === 0 ? 'bg-white/[0.04]' : 'bg-white/[0.07]'
                    }`}
                  >
                    {width > 4.5 && (
                      <span className="block px-1 pt-1 text-[10px] font-mono-code text-[#d8d0ec]/80 truncate">
                        {s.key}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Music beds */}
              {project.cues.music.map((m, i) => (
                <div
                  key={i}
                  title={`Music ${m.start.toFixed(1)}–${m.end.toFixed(1)}s (${m.bpm} bpm)`}
                  style={{
                    left: `${(m.start / dur) * 100}%`,
                    width: `${Math.max(0.5, ((m.end - m.start) / dur) * 100)}%`,
                  }}
                  className="absolute bottom-0 h-2 bg-[#49cbe8]/55"
                />
              ))}

              {/* SFX cue ticks */}
              {project.cues.sfx.map((cue, i) => (
                <div
                  key={i}
                  title={`${cue.t.toFixed(2)}s · ${cue.fx}${cue.args?.[0] ? ` (${cue.args[0]})` : ''}`}
                  style={{ left: `${(cue.t / dur) * 100}%` }}
                  className={`absolute bottom-2.5 w-1.5 h-1.5 -ml-[3px] rounded-full ${
                    cue.fx === 'hear'
                      ? 'bg-[#5fe0f5] ring-2 ring-[#5fe0f5]/30'
                      : cue.fx === 'slam' || cue.fx === 'boom'
                        ? 'bg-amber-400'
                        : 'bg-violet-300/80'
                  }`}
                />
              ))}

              {/* Playhead (moved directly via DOM ref for smooth 60fps cursor) */}
              <div
                ref={playheadRef}
                style={{ left: `${progressPct}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-[#49cbe8] shadow-[0_0_8px_#49cbe8] pointer-events-none"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono-code text-[#9a8ebc]">
              <span ref={timeLabelRef}>{fmtTime(uiTime)}</span>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#5fe0f5]" /> listen
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-violet-300/80" /> sfx
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-1.5 rounded-sm bg-[#49cbe8]/60" /> music
                </span>
              </span>
              <span>{fmtTime(dur)}</span>
            </div>
          </div>

          {/* Controls row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => seekTo(0)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#d8d0ec] transition"
                title="Jump to start"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => jumpShot(-1)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#d8d0ec] transition"
                title="Previous shot"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={() => seekTo(timeRef.current - 1 / FPS)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#d8d0ec] transition"
                title="Step back 1 frame"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsPlaying((p) => !p)}
                disabled={isExporting}
                className="px-4 py-2 rounded-lg bg-[#0049cf] hover:bg-[#1a5ee0] disabled:opacity-50 text-white font-semibold flex items-center gap-2 transition shadow-lg shadow-[#0049cf]/30"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={() => seekTo(timeRef.current + 1 / FPS)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#d8d0ec] transition"
                title="Step forward 1 frame"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => jumpShot(1)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#d8d0ec] transition"
                title="Next shot"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                onClick={() => setLoop((l) => !l)}
                className={`p-2 rounded-lg transition ${
                  loop ? 'bg-[#49cbe8]/20 text-[#49cbe8] border border-[#49cbe8]/40' : 'bg-white/5 text-[#9a8ebc] hover:bg-white/10'
                }`}
                title="Toggle loop"
              >
                <Repeat className="w-4 h-4" />
              </button>
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="ml-1 px-2 py-2 rounded-lg bg-white/5 border border-white/10 text-xs font-mono-code text-[#e6e0f5] focus:outline-none focus:border-[#49cbe8]"
              >
                <option value={0.5} className="bg-[#150f26]">0.5x</option>
                <option value={1} className="bg-[#150f26]">1.0x</option>
                <option value={1.5} className="bg-[#150f26]">1.5x</option>
              </select>
            </div>

            {/* Audio controls & Load Audio */}
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleLoadAudioFile}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isExporting}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition disabled:opacity-50 ${
                  customAudioUrl
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30'
                    : 'bg-[#0049cf]/25 border-[#3f83f5]/60 text-[#9bc2ff] hover:bg-[#0049cf]/40'
                }`}
                title="Load your voiceover audio file (.mp3, .wav, .m4a, .ogg)"
              >
                <Upload className="w-3.5 h-3.5" />
                {customAudioUrl ? 'Replace Audio' : 'Load Audio'}
              </button>
              {customAudioName && (
                <div className="flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-lg bg-emerald-950/60 border border-emerald-400/30 text-[11px] text-emerald-200 max-w-[200px]">
                  <span className="truncate font-medium" title={customAudioName}>
                    {customAudioName}
                  </span>
                  {customAudioDuration !== null && (
                    <span className="font-mono-code text-[10px] text-emerald-300/80 shrink-0">
                      {fmtTime(customAudioDuration).replace(/\.\d+$/, '')}
                    </span>
                  )}
                  <button
                    onClick={handleClearCustomAudio}
                    disabled={isExporting}
                    className="p-0.5 rounded hover:bg-white/10 text-emerald-300/80 hover:text-white shrink-0 disabled:opacity-40"
                    title="Remove loaded audio"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {activeAudioUrl && (
                <button
                  onClick={() => setEnableVoice((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition ${
                    enableVoice
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-[#8e82ad]'
                  }`}
                >
                  {enableVoice ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  Voice
                </button>
              )}
              <button
                onClick={() => setEnableSfx((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition ${
                  enableSfx
                    ? 'bg-[#49cbe8]/15 border-[#49cbe8]/40 text-[#7ae0f5]'
                    : 'bg-white/5 border-white/10 text-[#8e82ad]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                SFX {Math.round((project.cues.sfx_level ?? 0.3) * 100)}%
              </button>
              <button
                onClick={() => setEnableMusic((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition ${
                  enableMusic
                    ? 'bg-violet-500/15 border-violet-400/40 text-violet-200'
                    : 'bg-white/5 border-white/10 text-[#8e82ad]'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                Music {Math.round((project.cues.music_level ?? 0.2) * 100)}%
              </button>
              <button
                onClick={() => setShowTranscript((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                  showTranscript
                    ? 'bg-white/10 border-white/20 text-white'
                    : 'bg-white/5 border-white/10 text-[#8e82ad]'
                }`}
              >
                Script
              </button>
            </div>
          </div>

          {/* Export bar */}
          <div className="pt-2.5 border-t border-white/8 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#a89cc8] flex flex-wrap items-center gap-3">
                <span className="font-mono-code">1920×1080 · 30 fps · MP4</span>
                <span>{shots.length} shots</span>
                <span>{metrics.momentCount} SFX moments</span>
                {!activeAudioUrl && !isExporting && (
                  <span className="text-amber-300/90">
                    Load Audio to include your voiceover in the exported MP4
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleSavePng}
                  disabled={isExporting}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Save Frame PNG
                </button>
                <button
                  onClick={handleGenerateSheet}
                  disabled={isGeneratingSheet || isExporting}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <Grid className="w-3.5 h-3.5" />
                  {isGeneratingSheet ? 'Rendering…' : 'Contact Sheet'}
                </button>
                <button
                  onClick={handleExportMp4}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
                    isExporting
                      ? 'bg-rose-600 hover:bg-rose-500 border-rose-400 text-white shadow-lg shadow-rose-900/40'
                      : 'bg-[#0049cf] hover:bg-[#1a5ee0] border-[#3f83f5]/60 text-white shadow-lg shadow-[#0049cf]/30'
                  }`}
                >
                  {isExporting ? <Square className="w-3.5 h-3.5 fill-current" /> : <Download className="w-3.5 h-3.5" />}
                  {isExporting ? 'Cancel Export' : 'Export'}
                </button>
              </div>
            </div>

            {isExporting && exportProgress && (
              <div className="space-y-1">
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0049cf] to-[#49cbe8] transition-[width] duration-100"
                    style={{ width: `${Math.min(100, Math.max(0, exportProgress.percent))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono-code text-[#a89cc8]">
                  <span>
                    Frame {exportProgress.frame} / {exportProgress.totalFrames}
                  </span>
                  <span>
                    {Math.round(exportProgress.percent)}%
                    {exportProgress.etaMs ? ` · ${fmtEta(exportProgress.etaMs)}` : ''}
                  </span>
                </div>
              </div>
            )}

            {exportError && (
              <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-400/40 text-xs text-rose-200 flex items-center justify-between gap-2">
                <span>{exportError}</span>
                <button
                  onClick={() => setExportError(null)}
                  className="p-0.5 rounded hover:bg-white/10 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {lastExport && !isExporting && (
              <div className="px-3 py-2 rounded-lg bg-emerald-950/50 border border-emerald-400/35 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Exported <span className="font-mono-code">{lastExport.fileName}</span> · {fmtBytes(lastExport.byteSize)} ({lastExport.videoCodec.toUpperCase()}
                  {lastExport.audioCodec ? ` + ${lastExport.audioCodec.toUpperCase()}` : ''})
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={lastExport.url}
                    download={lastExport.fileName}
                    className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 font-medium flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" /> Download Again
                  </a>
                  <button
                    onClick={() => setLastExport(null)}
                    className="p-0.5 rounded hover:bg-white/10"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Contact sheet drawer */}
        {sheetUrl && (
          <div className="rounded-2xl border border-white/10 bg-[#150f26] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Contact Sheet ({Math.min(20, shots.length)} shots)</h3>
                <p className="text-xs text-[#9a8ebc]">Rendered at each shot midpoint.</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={sheetUrl}
                  download={`${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_sheet.png`}
                  className="px-3 py-1.5 rounded-lg bg-[#0049cf] hover:bg-[#1a5ee0] text-white text-xs font-medium flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download PNG
                </a>
                <button
                  onClick={() => setSheetUrl(null)}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#a89cc8]"
                >
                  Close
                </button>
              </div>
            </div>
            <img src={sheetUrl} alt="Contact sheet" className="w-full rounded-xl border border-white/10" />
          </div>
        )}
      </div>

      {/* Shot List Sidebar */}
      <aside className="rounded-2xl border border-white/10 bg-[#150f26] flex flex-col max-h-[calc(100vh-120px)] xl:sticky xl:top-20 overflow-hidden">
        <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Shot List</h3>
            <p className="text-[11px] text-[#9a8ebc]">{project.subtitle}</p>
          </div>
          <span className="text-[11px] font-mono-code px-2 py-0.5 rounded bg-white/5 text-[#d8d0ec]">
            {shots.length}
          </span>
        </div>
        <div className="overflow-y-auto divide-y divide-white/5 flex-1">
          {shots.map((shot) => {
            const isActive = activeShot?.index === shot.index;
            const meta = shotMeta[shot.index];
            const phrase = meta?.phrase;
            const shotSfx = meta?.sfx || [];
            return (
              <button
                key={shot.index}
                onClick={() => seekTo(shot.start)}
                className={`w-full text-left px-3.5 py-2.5 transition flex flex-col gap-1 ${
                  isActive ? 'bg-[#0049cf]/25 border-l-2 border-[#49cbe8]' : 'hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#f3effc] flex items-center gap-1.5">
                    <span className="font-mono-code text-[10px] text-[#9a8ebc]">{shot.index + 1}.</span>
                    <span>{shot.key}</span>
                  </span>
                  <span className="font-mono-code text-[10px] text-[#a89cc8] shrink-0">
                    {shot.start.toFixed(2)}s · {shot.duration.toFixed(1)}s
                  </span>
                </div>
                {phrase?.ro && (
                  <p className="text-[11px] text-[#b8add4] line-clamp-1">{phrase.ro}</p>
                )}
                {shotSfx.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {shotSfx.map((c, idx) => (
                      <span
                        key={idx}
                        className={`text-[10px] font-mono-code px-1.5 py-0.5 rounded ${
                          c.fx === 'hear'
                            ? 'bg-[#49cbe8]/20 text-[#7ae0f5]'
                            : 'bg-white/8 text-[#c9bee4]'
                        }`}
                      >
                        {c.fx}
                        {c.fx === 'smp' && c.args?.[0] ? `:${c.args[0]}` : ''}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
        {!activeAudioUrl && (
          <div className="px-3.5 py-2.5 border-t border-white/8 bg-[#120d21] text-[11px] text-[#a89cc8]">
            {project.hasEnv
              ? <>Lip-sync driven by bundled <span className="font-mono-code text-[#d8d0ec]">env.json</span>. Use <span className="text-[#9bc2ff] font-medium">Load Audio</span> to attach a voiceover track.</>
              : <>Click <span className="text-[#9bc2ff] font-medium">Load Audio</span> to add your voiceover, then <span className="text-white font-medium">Export</span> for an offline 1080p MP4.</>}
          </div>
        )}
      </aside>
    </div>
  );
};
