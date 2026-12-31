import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
} from 'mediabunny';

export type ExportPhase = 'preparing' | 'audio' | 'encoding' | 'finalizing';

export interface ExportProgress {
  phase: ExportPhase;
  frame: number;
  totalFrames: number;
  percent: number;
  elapsedMs: number;
  etaMs: number | null;
}

export interface OfflineMp4Options {
  canvas: HTMLCanvasElement;
  duration: number;
  fps: number;
  /** Pure deterministic renderer that draws the complete scene for time t (seconds) onto canvas. */
  renderFrame: (t: number) => void;
  /** Optional offline audio mix renderer returning a ready-to-encode AudioBuffer. */
  renderAudio?: () => Promise<AudioBuffer | null>;
  onProgress?: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}

export interface OfflineMp4Result {
  blob: Blob;
  videoCodec: string;
  audioCodec: string | null;
  byteSize: number;
  elapsedMs: number;
  totalFrames: number;
}

export function isWebCodecsExportSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.VideoEncoder !== 'undefined' &&
    typeof window.VideoFrame !== 'undefined'
  );
}

/**
 * Offline frame-by-frame MP4 exporter using WebCodecs + Mediabunny.
 * Never uses screen recording, captureStream, or real-time MediaRecorder timing.
 */
export async function exportOfflineMp4(options: OfflineMp4Options): Promise<OfflineMp4Result> {
  const { canvas, duration, fps, renderFrame, renderAudio, onProgress, signal } = options;

  if (!isWebCodecsExportSupported()) {
    throw new Error(
      'WebCodecs is not supported in this browser. Please use a recent version of Chrome, Edge, or Safari over HTTPS.'
    );
  }

  const startedAt = performance.now();
  const totalFrames = Math.max(1, Math.round(duration * fps));
  const frameDuration = 1 / fps;

  const checkAbort = () => {
    if (signal?.aborted) {
      throw new DOMException('Export cancelled', 'AbortError');
    }
  };

  onProgress?.({
    phase: 'preparing',
    frame: 0,
    totalFrames,
    percent: 0,
    elapsedMs: 0,
    etaMs: null,
  });

  const format = new Mp4OutputFormat({ fastStart: 'in-memory' });
  const target = new BufferTarget();
  const output = new Output({ format, target });

  // Prefer H.264 (AVC) for universal MP4 playback across players, editors, and phones.
  const supportedVideo = format.getSupportedVideoCodecs();
  const preferredVideoOrder = ['avc', 'hevc', 'vp9', 'av1'] as const;
  const candidateVideo = [
    ...preferredVideoOrder.filter((c) => supportedVideo.includes(c)),
    ...supportedVideo.filter((c) => !preferredVideoOrder.includes(c as any)),
  ];

  const videoQuality = new Quality('high');
  const videoCodec = await getFirstEncodableVideoCodec(candidateVideo, {
    width: canvas.width,
    height: canvas.height,
    quality: videoQuality,
  });

  if (!videoCodec) {
    throw new Error(
      `Your browser cannot encode ${canvas.width}×${canvas.height} MP4 video with WebCodecs.`
    );
  }

  const videoSource = new CanvasSource(canvas, {
    codec: videoCodec,
    quality: videoQuality,
    keyFrameInterval: 2,
    latencyMode: 'quality',
    alpha: 'discard',
  });
  output.addVideoTrack(videoSource, { frameRate: fps });

  let audioBuffer: AudioBuffer | null = null;
  let audioCodec: string | null = null;
  let audioSource: AudioBufferSource | null = null;

  if (renderAudio) {
    checkAbort();
    onProgress?.({
      phase: 'audio',
      frame: 0,
      totalFrames,
      percent: 1,
      elapsedMs: performance.now() - startedAt,
      etaMs: null,
    });
    audioBuffer = await renderAudio();
    checkAbort();

    if (audioBuffer && audioBuffer.length > 0) {
      const supportedAudio = format.getSupportedAudioCodecs();
      const preferredAudioOrder = ['aac', 'opus'] as const;
      const candidateAudio = [
        ...preferredAudioOrder.filter((c) => supportedAudio.includes(c)),
        ...supportedAudio.filter((c) => !preferredAudioOrder.includes(c as any)),
      ];
      const audioQuality = new Quality('high');
      const resolvedAudioCodec = await getFirstEncodableAudioCodec(candidateAudio, {
        numberOfChannels: audioBuffer.numberOfChannels,
        sampleRate: audioBuffer.sampleRate,
        quality: audioQuality,
      });

      if (resolvedAudioCodec) {
        audioCodec = resolvedAudioCodec;
        audioSource = new AudioBufferSource({
          codec: resolvedAudioCodec,
          quality: audioQuality,
        });
        output.addAudioTrack(audioSource);
      }
    }
  }

  const encodeStartedAt = performance.now();

  try {
    await output.start();
    checkAbort();

    // Queue encoded audio up front (~1–2 MB compressed) so MP4 interleaving stays low-memory.
    if (audioSource && audioBuffer) {
      await audioSource.add(audioBuffer);
      audioSource.close();
      checkAbort();
    }

    for (let frame = 0; frame < totalFrames; frame++) {
      checkAbort();

      const t = frame / fps;
      renderFrame(t);
      await videoSource.add(t, frameDuration);

      const done = frame + 1;
      const elapsedMs = performance.now() - encodeStartedAt;
      const avgMs = elapsedMs / done;
      const remainingMs = avgMs * (totalFrames - done);
      const percent = Math.min(99, (done / totalFrames) * 98 + 1);

      onProgress?.({
        phase: 'encoding',
        frame: done,
        totalFrames,
        percent,
        elapsedMs: performance.now() - startedAt,
        etaMs: done >= 5 ? remainingMs : null,
      });

      // Briefly yield outside renderFrame so the progress bar paints and Cancel stays responsive.
      if (done % 2 === 0) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      }
    }

    videoSource.close();
    checkAbort();

    onProgress?.({
      phase: 'finalizing',
      frame: totalFrames,
      totalFrames,
      percent: 99,
      elapsedMs: performance.now() - startedAt,
      etaMs: null,
    });

    await output.finalize();

    const buffer = target.buffer;
    if (!buffer || buffer.byteLength === 0) {
      throw new Error('MP4 export produced an empty file.');
    }

    const blob = new Blob([buffer], { type: format.mimeType || 'video/mp4' });
    return {
      blob,
      videoCodec,
      audioCodec,
      byteSize: blob.size,
      elapsedMs: performance.now() - startedAt,
      totalFrames,
    };
  } catch (err) {
    try {
      await output.cancel();
    } catch {}
    throw err;
  }
}
