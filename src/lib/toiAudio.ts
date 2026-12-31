import type { CuesData, MusicSection, SfxCue } from './toiRuntime';

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface SynthTarget {
  ctx: BaseAudioContext;
  musicGain: AudioNode;
  sfxGain: AudioNode;
  noiseBuffer: AudioBuffer | null;
  track?: (node: AudioNode) => void;
  getSample: (name: string) => AudioBuffer | null;
}

class ToiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private recDest: MediaStreamAudioDestinationNode | null = null;
  private elSources = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();
  private sampleCache = new Map<string, AudioBuffer>();
  private loadingSamples = new Map<string, Promise<AudioBuffer | null>>();
  private activeNodes: AudioNode[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private voiceEl: HTMLAudioElement | null = null;
  private voiceUrl: string | null = null;
  private voiceMuted = false;
  private firedSfx = new Set<number>();

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AC();
      this.recDest = this.ctx.createMediaStreamDestination();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.recDest);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = this.voiceMuted ? 0 : 1;
      this.voiceGain.connect(this.ctx.destination);
      this.voiceGain.connect(this.recDest);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.3;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.2;
      this.musicGain.connect(this.masterGain);

      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.voiceEl) {
      this.connectVoiceToGraph(this.voiceEl);
    }
    return this.ctx;
  }

  public getRecordingAudioStream(): MediaStream {
    this.ensureContext();
    return this.recDest!.stream;
  }

  private getLiveTarget(): SynthTarget | null {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return null;
    return {
      ctx: this.ctx,
      musicGain: this.musicGain,
      sfxGain: this.sfxGain,
      noiseBuffer: this.noiseBuffer,
      track: (node: AudioNode) => this.activeNodes.push(node),
      getSample: (name: string) => {
        const buf = this.sampleCache.get(name) || null;
        if (!buf) void this.loadSample(name);
        return buf;
      },
    };
  }

  /**
   * Renders voiceover + SFX + music deterministically into a stereo 48kHz AudioBuffer
   * for offline MP4 export (zero real-time playback or recording).
   */
  public async renderOfflineMix(
    cues: CuesData,
    options: {
      duration: number;
      audioUrl?: string;
      includeVoice: boolean;
      includeSfx: boolean;
      includeMusic: boolean;
      sampleRate?: number;
    }
  ): Promise<AudioBuffer | null> {
    const { duration, audioUrl, includeVoice, includeSfx, includeMusic, sampleRate = 48000 } = options;
    const wantVoice = Boolean(includeVoice && audioUrl);
    const wantSfx = Boolean(includeSfx && cues.sfx?.length);
    const wantMusic = Boolean(includeMusic && cues.music?.length);
    if (!wantVoice && !wantSfx && !wantMusic) return null;

    const OfflineAC =
      window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
    if (!OfflineAC) return null;

    const totalSamples = Math.max(1, Math.ceil(duration * sampleRate));
    const offCtx = new OfflineAC(2, totalSamples, sampleRate);

    const masterGain = offCtx.createGain();
    masterGain.gain.value = 0.9;
    masterGain.connect(offCtx.destination);

    const sfxGain = offCtx.createGain();
    sfxGain.gain.value = cues.sfx_level ?? 0.3;
    sfxGain.connect(masterGain);

    const musicGain = offCtx.createGain();
    musicGain.gain.value = cues.music_level ?? 0.2;
    musicGain.connect(masterGain);

    // Deterministic seeded noise buffer so offline exports are repeatable bit-for-bit
    const nLen = sampleRate * 2;
    const noiseBuffer = offCtx.createBuffer(1, nLen, sampleRate);
    const nData = noiseBuffer.getChannelData(0);
    let seed = 0x51a7f319;
    for (let i = 0; i < nLen; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      nData[i] = (seed / 0xffffffff) * 2 - 1;
    }

    // Load voiceover if enabled
    if (wantVoice && audioUrl) {
      try {
        const res = await fetch(audioUrl);
        if (res.ok) {
          const arr = await res.arrayBuffer();
          const decoded = await offCtx.decodeAudioData(arr);
          const vSrc = offCtx.createBufferSource();
          vSrc.buffer = decoded;
          const vGain = offCtx.createGain();
          vGain.gain.value = 1;
          vSrc.connect(vGain).connect(offCtx.destination);
          vSrc.start(0);
        }
      } catch {
        // Continue rendering SFX/music even if voiceover fails to decode
      }
    }

    // Preload any sample-based SFX cues before scheduling
    const offlineSamples = new Map<string, AudioBuffer>();
    if (wantSfx) {
      const names = new Set<string>();
      for (const c of cues.sfx || []) {
        if (c.fx === 'smp' && c.args?.[0]) names.add(String(c.args[0]));
      }
      await Promise.all(
        [...names].map(async (name) => {
          try {
            const res = await fetch(`/toi/assets/sfx/${encodeURIComponent(name)}.ogg`);
            if (!res.ok) return;
            const arr = await res.arrayBuffer();
            const buf = await offCtx.decodeAudioData(arr);
            offlineSamples.set(name, buf);
          } catch {}
        })
      );
    }

    const target: SynthTarget = {
      ctx: offCtx,
      musicGain,
      sfxGain,
      noiseBuffer,
      getSample: (name: string) => offlineSamples.get(name) || null,
    };

    if (wantMusic) {
      const dur = cues.duration || duration;
      const fi = Math.min(cues.music_fade_in ?? 5, dur * 0.25);
      const fo = Math.min(cues.music_fade_out ?? 5, dur * 0.25);
      for (const sec of cues.music || []) {
        this.scheduleMusicSectionTo(target, sec, 0, 0, 1, dur, fi, fo);
      }
    }

    if (wantSfx) {
      const sorted = [...(cues.sfx || [])].sort((a, b) => a.t - b.t);
      for (const cue of sorted) {
        if (cue.t >= 0 && cue.t < duration) {
          this.triggerSfxCueTo(target, cue, Math.max(0, cue.t));
        }
      }
    }

    return offCtx.startRendering();
  }

  private connectVoiceToGraph(el: HTMLAudioElement) {
    if (!this.ctx || !this.voiceGain) return;
    if (this.elSources.has(el)) return;
    try {
      const src = this.ctx.createMediaElementSource(el);
      src.connect(this.voiceGain);
      this.elSources.set(el, src);
      el.muted = false;
    } catch {
      // Fallback: keep element direct playback if Web Audio routing fails
    }
  }

  public setLevels(musicLevel: number, sfxLevel: number) {
    if (this.musicGain) this.musicGain.gain.value = musicLevel;
    if (this.sfxGain) this.sfxGain.gain.value = sfxLevel;
  }

  public async loadSample(name: string): Promise<AudioBuffer | null> {
    if (this.sampleCache.has(name)) return this.sampleCache.get(name)!;
    if (this.loadingSamples.has(name)) return this.loadingSamples.get(name)!;

    const p = (async () => {
      try {
        const ctx = this.ensureContext();
        const res = await fetch(`/toi/assets/sfx/${encodeURIComponent(name)}.ogg`);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr);
        this.sampleCache.set(name, buf);
        return buf;
      } catch {
        return null;
      } finally {
        this.loadingSamples.delete(name);
      }
    })();
    this.loadingSamples.set(name, p);
    return p;
  }

  public preloadProjectSamples(cues: CuesData) {
    const names = new Set<string>();
    for (const c of cues.sfx || []) {
      if (c.fx === 'smp' && c.args?.[0]) names.add(String(c.args[0]));
    }
    names.forEach((n) => {
      void this.loadSample(n);
    });
  }

  public async auditionSample(name: string, gain = 0.75) {
    const ctx = this.ensureContext();
    const buf = await this.loadSample(name);
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(this.masterGain!);
    src.start();
  }

  // ---- Voice track (master clock — NEVER seek inside RAF loop!) ----
  public prepareVoice(audioUrl: string | undefined) {
    if (!audioUrl) {
      if (this.voiceEl) {
        this.voiceEl.pause();
        this.voiceEl = null;
      }
      this.voiceUrl = null;
      return;
    }
    if (this.voiceUrl !== audioUrl || !this.voiceEl) {
      if (this.voiceEl) this.voiceEl.pause();
      const el = new Audio();
      if (!audioUrl.startsWith('blob:') && !audioUrl.startsWith('data:')) {
        el.crossOrigin = 'anonymous';
      }
      el.preload = 'auto';
      el.src = audioUrl;
      this.voiceEl = el;
      this.voiceUrl = audioUrl;
      if (this.ctx) {
        this.connectVoiceToGraph(el);
      }
    }
  }

  public startVoice(audioUrl: string | undefined, startTime: number, rate: number, muted: boolean) {
    if (!audioUrl) return;
    this.ensureContext();
    this.prepareVoice(audioUrl);
    if (!this.voiceEl) return;
    this.connectVoiceToGraph(this.voiceEl);
    this.setVoiceMuted(muted);
    this.voiceEl.playbackRate = rate;
    try {
      this.voiceEl.currentTime = Math.max(0, startTime);
    } catch {}
    const playPromise = this.voiceEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }

  public setVoiceMuted(muted: boolean) {
    this.voiceMuted = muted;
    if (this.voiceGain) {
      this.voiceGain.gain.value = muted ? 0 : 1;
    }
    if (this.voiceEl) {
      this.voiceEl.muted = this.elSources.has(this.voiceEl) ? false : muted;
    }
  }

  public setVoiceRate(rate: number) {
    if (this.voiceEl) this.voiceEl.playbackRate = rate;
  }

  public getVoiceTime(): number | null {
    if (!this.voiceEl) return null;
    if (this.voiceEl.paused || this.voiceEl.seeking || this.voiceEl.readyState < 2) return null;
    return this.voiceEl.currentTime;
  }

  public getVoiceDuration(): number | null {
    if (!this.voiceEl || !Number.isFinite(this.voiceEl.duration) || this.voiceEl.duration <= 0) {
      return null;
    }
    return this.voiceEl.duration;
  }

  public isVoiceEnded(): boolean {
    return Boolean(this.voiceEl && this.voiceEl.ended);
  }

  public pauseVoice() {
    if (this.voiceEl) this.voiceEl.pause();
  }

  public stopNodes() {
    for (const n of this.activeNodes) {
      try {
        if ('stop' in n && typeof (n as any).stop === 'function') (n as any).stop();
      } catch {}
      try {
        n.disconnect();
      } catch {}
    }
    this.activeNodes = [];
  }

  public stop() {
    this.stopNodes();
    this.pauseVoice();
    this.firedSfx.clear();
  }

  // ---- SFX cursor (monotonic, no drifting timers, no double fires) ----
  public resetSfxCursor(cues: CuesData, startTime: number) {
    this.firedSfx.clear();
    const list = cues.sfx || [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].t < startTime - 0.04) {
        this.firedSfx.add(i);
      }
    }
  }

  public tickSfx(cues: CuesData, currentTime: number, enabled: boolean) {
    if (!enabled) return;
    const target = this.getLiveTarget();
    if (!target || !this.ctx || this.ctx.state !== 'running') return;
    const list = cues.sfx || [];
    for (let i = 0; i < list.length; i++) {
      if (this.firedSfx.has(i)) continue;
      const cue = list[i];
      if (cue.t <= currentTime + 0.02) {
        this.firedSfx.add(i);
        // Skip very stale cues if user jumped far ahead
        if (currentTime - cue.t < 0.25) {
          this.triggerSfxCueTo(target, cue, this.ctx.currentTime + 0.005);
        }
      }
    }
  }

  public startMusic(cues: CuesData, startTime: number, rate: number, enabled: boolean) {
    this.stopNodes();
    this.setLevels(cues.music_level ?? 0.2, cues.sfx_level ?? 0.3);
    this.resetSfxCursor(cues, startTime);
    if (!enabled && !cues.sfx?.length) return;

    const ctx = this.ensureContext();
    if (!enabled) return;

    const baseAudioTime = ctx.currentTime + 0.03;
    const dur = cues.duration || 20;
    const fi = Math.min(cues.music_fade_in ?? 5, dur * 0.25);
    const fo = Math.min(cues.music_fade_out ?? 5, dur * 0.25);

    const target = this.getLiveTarget();
    if (!target) return;
    for (const sec of cues.music || []) {
      this.scheduleMusicSectionTo(target, sec, startTime, baseAudioTime, rate || 1, dur, fi, fo);
    }
  }

  private scheduleMusicSectionTo(
    target: SynthTarget,
    sec: MusicSection,
    startTime: number,
    baseAudioTime: number,
    rate: number,
    totalDur: number,
    fadeIn: number,
    fadeOut: number
  ) {
    if (sec.end <= startTime) return;

    const b = 60 / sec.bpm;
    const bar = b * (sec.beats_per_chord ?? 4);
    const chords = sec.chords || [[57, 60, 64, 67]];
    let k = 0;

    while (sec.start + k * bar < sec.end - 0.05) {
      const chord = chords[k % chords.length];
      const barTime = sec.start + k * bar;
      const barLeft = Math.min(bar, sec.end - barTime);

      const envAt = (t: number) => {
        const i = fadeIn > 0 ? Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, t / fadeIn))) : 1;
        const o = fadeOut > 0 ? Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, (totalDur - t) / fadeOut))) : 1;
        return i * o;
      };

      if (sec.pad && barTime + barLeft > startTime) {
        const t = Math.max(startTime, barTime);
        const when = baseAudioTime + (t - startTime) / rate;
        const len = (barTime + barLeft - t + 0.25) / rate;
        const g = (sec.pad ?? 0.5) * 0.16 * envAt(t);
        if (g > 0.002 && len > 0.04) this.playPadTo(target, chord, when, len, g);
      }

      if (sec.arp) {
        for (let j = 0; j < sec.arp.length; j++) {
          const [beatOff, idx, gain] = sec.arp[j];
          const nt = barTime + beatOff * b;
          if (nt >= startTime && nt < sec.end - 0.03) {
            const midi = chord[idx % chord.length] + 12 * Math.floor(idx / chord.length) + (sec.oct ?? 12);
            const when = baseAudioTime + (nt - startTime) / rate;
            const g = gain * (sec.lead === 'piano' ? 0.22 : 0.18) * envAt(nt);
            this.playNoteTo(target, midi, when, (sec.lead === 'piano' ? 1.5 : 0.55) / rate, g, sec.lead === 'piano' ? 'triangle' : 'sine');
          }
        }
      }

      if (sec.bass) {
        for (const [beatOff, idx, gain] of sec.bass) {
          const nt = barTime + beatOff * b;
          if (nt >= startTime && nt < sec.end - 0.03) {
            const midi = chord[idx % chord.length] - 12;
            const when = baseAudioTime + (nt - startTime) / rate;
            this.playNoteTo(target, midi, when, 0.45 / rate, gain * 0.26 * envAt(nt), 'triangle');
          }
        }
      }

      if (sec.drums) {
        for (const [beatOff, kind] of sec.drums) {
          const nt = barTime + beatOff * b;
          if (nt >= startTime && nt < sec.end - 0.03) {
            const when = baseAudioTime + (nt - startTime) / rate;
            this.playDrumTo(target, kind, when, envAt(nt));
          }
        }
      }

      k++;
    }
  }

  private playPadTo(target: SynthTarget, chord: number[], when: number, dur: number, gain: number) {
    const ctx = target.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + Math.min(0.25, dur * 0.3));
    g.gain.linearRampToValueAtTime(0.0001, when + dur);
    filter.connect(g).connect(target.musicGain);

    for (const m of chord) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midiToHz(m);
      osc.connect(filter);
      osc.start(when);
      osc.stop(when + dur + 0.05);
      target.track?.(osc);
    }
    target.track?.(g);
    target.track?.(filter);
  }

  private playNoteTo(target: SynthTarget, midi: number, when: number, dur: number, gain: number, type: OscillatorType) {
    const ctx = target.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = midiToHz(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(g).connect(target.musicGain);
    osc.start(when);
    osc.stop(when + dur + 0.04);
    target.track?.(osc);
    target.track?.(g);
  }

  private playDrumTo(target: SynthTarget, kind: string, when: number, env: number) {
    const ctx = target.ctx;
    if (kind === 'k') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(130, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32 * env, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
      osc.connect(g).connect(target.musicGain);
      osc.start(when);
      osc.stop(when + 0.24);
      target.track?.(osc);
      target.track?.(g);
    } else if (target.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = target.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = kind === 'h' ? 'highpass' : 'bandpass';
      filt.frequency.value = kind === 'h' ? 7500 : 2200;
      const g = ctx.createGain();
      const d = kind === 'h' ? 0.045 : 0.11;
      g.gain.setValueAtTime((kind === 'h' ? 0.08 : 0.14) * env, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + d);
      src.connect(filt).connect(g).connect(target.musicGain);
      src.start(when, 0, d);
      target.track?.(src);
      target.track?.(filt);
      target.track?.(g);
    }
  }

  private triggerSfxCueTo(target: SynthTarget, cue: SfxCue, when: number) {
    const ctx = target.ctx;
    const sfxGain = target.sfxGain;
    const noiseBuffer = target.noiseBuffer;
    const track = (n: AudioNode) => target.track?.(n);
    const gain = cue.g ?? 0.6;

    if (cue.fx === 'smp') {
      const [name, start = 0, dur, fade = 0.06] = cue.args || [];
      if (!name) return;
      const buf = target.getSample(String(name));
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      const sOff = Math.max(0, Number(start) || 0);
      const playDur = dur ? Math.min(Number(dur), Math.max(0.05, buf.duration - sOff)) : Math.max(0.05, buf.duration - sOff);
      g.gain.setValueAtTime(gain, when);
      if (fade > 0 && playDur > fade) {
        g.gain.setValueAtTime(gain, when + playDur - fade);
        g.gain.linearRampToValueAtTime(0.0001, when + playDur);
      }
      src.connect(g).connect(sfxGain);
      src.start(when, sOff, playDur);
      track(src); track(g);
      return;
    }

    if (cue.fx === 'hear') {
      const [d = 1.4, , rise = 0.2, tail = 0.35] = cue.args || [];
      const dur = Math.max(0.3, Number(d));
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(gain * 0.45, when + Math.min(rise, dur * 0.4));
      g.gain.setValueAtTime(gain * 0.45, Math.max(when + rise, when + dur - tail));
      g.gain.linearRampToValueAtTime(0.0001, when + dur);
      g.connect(sfxGain);

      for (const f of [392, 395, 587.5]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        const og = ctx.createGain();
        og.gain.value = 0.16;
        osc.connect(og).connect(g);
        osc.start(when);
        osc.stop(when + dur + 0.05);
        track(osc); track(og);
      }
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(900, when);
        bp.frequency.exponentialRampToValueAtTime(2200, when + Math.min(0.6, dur));
        bp.Q.value = 1.8;
        const ng = ctx.createGain();
        ng.gain.value = 0.25;
        src.connect(bp).connect(ng).connect(g);
        src.start(when);
        src.stop(when + dur + 0.05);
        track(src); track(bp); track(ng);
      }
      track(g);
      return;
    }

    if (cue.fx === 'slam') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, when);
      osc.frequency.exponentialRampToValueAtTime(36, when + 0.3);
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 1.1, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.48);
      osc.connect(g).connect(sfxGain);
      osc.start(when);
      osc.stop(when + 0.5);
      track(osc); track(g);
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2600;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(gain * 0.9, when);
        ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
        src.connect(lp).connect(ng).connect(sfxGain);
        src.start(when, 0, 0.2);
        track(src); track(lp); track(ng);
      }
      return;
    }

    if (cue.fx === 'step') {
      const [sg = 1, heavy = 0] = cue.args || [];
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(heavy ? 120 : 180, when);
      osc.frequency.exponentialRampToValueAtTime(52, when + 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * (Number(sg) || 1) * 0.55, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
      osc.connect(g).connect(sfxGain);
      osc.start(when);
      osc.stop(when + 0.14);
      track(osc); track(g);
      return;
    }

    if (cue.fx === 'lid' || cue.fx === 'bell' || cue.fx === 'tink') {
      const f = cue.fx === 'bell' ? Number(cue.args?.[0] ?? 1000) : cue.fx === 'lid' ? 1480 : 2100;
      const d = cue.fx === 'bell' ? Number(cue.args?.[1] ?? 0.3) : 0.45;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 0.4, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + d);
      osc.connect(g).connect(sfxGain);
      osc.start(when);
      osc.stop(when + d + 0.04);
      track(osc); track(g);
      return;
    }

    if (cue.fx === 'tune') {
      const [k = 0, slow = 1] = cue.args || [];
      const motif = Number(k) % 2 === 0
        ? [[69, 0], [72, 0.22], [76, 0.44], [74, 0.66], [72, 0.88], [69, 1.1]]
        : [[67, 0], [69, 0.2], [72, 0.4], [71, 0.6], [69, 0.8]];
      for (const [m, tOff] of motif) {
        this.playNoteTo(target, m, when + tOff * Number(slow), 0.38 * Number(slow), gain * 0.25, 'triangle');
      }
      return;
    }

    if (cue.fx === 'boom') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(98, when);
      osc.frequency.exponentialRampToValueAtTime(28, when + 0.85);
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 1.15, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 1.15);
      osc.connect(g).connect(sfxGain);
      osc.start(when);
      osc.stop(when + 1.2);
      track(osc); track(g);
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(650, when);
        lp.frequency.exponentialRampToValueAtTime(110, when + 0.65);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(gain * 0.5, when);
        ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.72);
        src.connect(lp).connect(ng).connect(sfxGain);
        src.start(when, 0, 0.78);
        track(src); track(lp); track(ng);
      }
      return;
    }

    if (cue.fx === 'hit') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, when);
      osc.frequency.exponentialRampToValueAtTime(48, when + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 0.85, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
      osc.connect(g).connect(sfxGain);
      osc.start(when);
      osc.stop(when + 0.24);
      track(osc); track(g);
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1200;
        bp.Q.value = 1.4;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(gain * 0.35, when);
        ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.08);
        src.connect(bp).connect(ng).connect(sfxGain);
        src.start(when, 0, 0.1);
        track(src); track(bp); track(ng);
      }
      return;
    }

    if (cue.fx === 'whoosh' && noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(240, when);
      bp.frequency.exponentialRampToValueAtTime(1950, when + 0.2);
      bp.frequency.exponentialRampToValueAtTime(320, when + 0.58);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(gain * 0.65, when + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.62);
      src.connect(bp).connect(g).connect(sfxGain);
      src.start(when, 0, 0.65);
      track(src); track(bp); track(g);
      return;
    }

    if (cue.fx === 'chime') {
      const freqs = [1046.5, 1567.98, 2093.0];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        const g = ctx.createGain();
        const peak = gain * (idx === 0 ? 0.38 : idx === 1 ? 0.18 : 0.1);
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(peak, when + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 1.45 - idx * 0.25);
        osc.connect(g).connect(sfxGain);
        osc.start(when);
        osc.stop(when + 1.5);
        track(osc); track(g);
      });
      return;
    }

    if (cue.fx === 'knock') {
      // Hollow wooden door knock: resonant woody body + crisp knuckle tap
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(215, when);
      osc.frequency.exponentialRampToValueAtTime(78, when + 0.095);
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 1.15, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
      osc.connect(g).connect(sfxGain);
      osc.start(when);
      osc.stop(when + 0.16);
      track(osc); track(g);

      const body = ctx.createOscillator();
      body.type = 'sine';
      body.frequency.setValueAtTime(118, when);
      body.frequency.exponentialRampToValueAtTime(58, when + 0.11);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(gain * 0.9, when);
      bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
      body.connect(bg).connect(sfxGain);
      body.start(when);
      body.stop(when + 0.18);
      track(body); track(bg);

      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1450;
        bp.Q.value = 2.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(gain * 0.72, when);
        ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
        src.connect(bp).connect(ng).connect(sfxGain);
        src.start(when, 0, 0.055);
        track(src); track(bp); track(ng);
      }
      return;
    }

    if (cue.fx === 'tick') {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1650, when);
      osc.frequency.exponentialRampToValueAtTime(620, when + 0.018);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1400;
      hp.Q.value = 3.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 0.55, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
      osc.connect(hp).connect(g).connect(sfxGain);
      osc.start(when);
      osc.stop(when + 0.045);
      track(osc); track(hp); track(g);
      return;
    }

    if (cue.fx === 'click') {
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2400;
        const g = ctx.createGain();
        g.gain.setValueAtTime(gain * 0.65, when);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 0.025);
        src.connect(hp).connect(g).connect(sfxGain);
        src.start(when, 0, 0.035);
        track(src); track(hp); track(g);
      }
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, when);
      osc.frequency.exponentialRampToValueAtTime(340, when + 0.03);
      const og = ctx.createGain();
      og.gain.setValueAtTime(gain * 0.45, when);
      og.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
      osc.connect(og).connect(sfxGain);
      osc.start(when);
      osc.stop(when + 0.05);
      track(osc); track(og);
      return;
    }

    if (cue.fx === 'heart') {
      // Double lub-dub low heartbeat
      const beat = (offset: number, f0: number, amp: number, d: number) => {
        const t0 = when + offset;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, t0);
        osc.frequency.exponentialRampToValueAtTime(32, t0 + d);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(gain * amp, t0 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.08);
        osc.connect(g).connect(sfxGain);
        osc.start(t0);
        osc.stop(t0 + d + 0.12);
        track(osc); track(g);
      };
      beat(0, 74, 1.05, 0.15);
      beat(0.22, 62, 0.72, 0.13);
      return;
    }

    if (cue.fx === 'laugh' && noiseBuffer) {
      // Soft eerie muffled chuckle bursts
      for (let i = 0; i < 4; i++) {
        const t0 = when + i * 0.14;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(720 - i * 55, t0);
        bp.Q.value = 3.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(gain * (0.45 - i * 0.07), t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
        src.connect(bp).connect(g).connect(sfxGain);
        src.start(t0, 0, 0.12);
        track(src); track(bp); track(g);
      }
      return;
    }

    if (cue.fx === 'breath' && noiseBuffer) {
      // Filtered air rush for gasp / held breath / quiet whisper exhale
      const isGasp = Number(cue.args?.[0] ?? 0) >= 0.5;
      const d = Number(cue.args?.[1] ?? (isGasp ? 0.34 : 0.65));
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      if (isGasp) {
        bp.frequency.setValueAtTime(520, when);
        bp.frequency.exponentialRampToValueAtTime(1650, when + d * 0.65);
        bp.frequency.exponentialRampToValueAtTime(880, when + d);
      } else {
        bp.frequency.setValueAtTime(1250, when);
        bp.frequency.exponentialRampToValueAtTime(420, when + d);
      }
      bp.Q.value = 1.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(gain * (isGasp ? 0.62 : 0.42), when + Math.min(0.08, d * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, when + d);
      src.connect(bp).connect(g).connect(sfxGain);
      src.start(when, 0, d + 0.04);
      track(src); track(bp); track(g);
    }
  }
}

export const toiAudio = new ToiAudioEngine();
