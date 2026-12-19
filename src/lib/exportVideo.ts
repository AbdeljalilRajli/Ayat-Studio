import type { Scene } from '../state/settings';
import type { OutputFormat } from '../data/formats';
import { drawScene, prepareScene } from '../render/renderWallpaper';
import { INTRO_SECONDS, LOOP_SECONDS, motionAt } from '../render/animation';
import { downloadBlob } from './exportWallpaper';

/*
 * The animated wallpaper as a video file. Frames are drawn by the same renderer as the
 * preview and recorded in real time from the canvas. MP4 where the browser can record
 * it (Chrome, Edge, Safari), WebM otherwise.
 */

const FPS = 30;
/** Video encoders and phones handle up to about this many pixels comfortably. */
const MAX_PIXELS = 2560 * 1440;

export function canRecordVideo() {
  return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
}

const TYPES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
const working = new Map<string, string>();

/** Record a few frames and see whether any data comes out. */
async function produces(type: string, width: number, height: number) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  const stream = c.captureStream(FPS);
  const rec = new MediaRecorder(stream, { mimeType: type });
  let bytes = 0;
  rec.ondataavailable = e => (bytes += e.data.size);
  const stopped = new Promise(resolve => (rec.onstop = resolve));
  rec.start(100);
  const start = performance.now();
  await new Promise<void>(resolve => {
    const tick = () => {
      const t = performance.now() - start;
      ctx.fillStyle = `hsl(${t / 3}, 50%, 50%)`;
      ctx.fillRect(0, 0, width, height);
      if (t > 450) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await stopped;
  stream.getTracks().forEach(t => t.stop());
  c.width = c.height = 0;
  return bytes > 0;
}

/**
 * The format to record in. A browser can say it supports MP4 and still produce an empty
 * file at phone sizes (no H.264 encoder for that size), so the first format that really
 * writes data wins: MP4 where it works, WebM otherwise.
 */
async function pickType(width: number, height: number) {
  const key = `${width}x${height}`;
  const known = working.get(key);
  if (known) return known;
  for (const type of TYPES) {
    if (MediaRecorder.isTypeSupported(type) && (await produces(type, width, height))) {
      working.set(key, type);
      return type;
    }
  }
  throw new Error('This browser cannot record video.');
}

export function videoSize(format: OutputFormat) {
  const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (format.width * format.height)));
  // Encoders want even dimensions.
  const even = (v: number) => Math.round((v * scale) / 2) * 2;
  return { width: even(format.width), height: even(format.height) };
}

export function videoSeconds(intro: boolean) {
  return (intro ? INTRO_SECONDS : 0) + LOOP_SECONDS;
}

export async function exportVideo(
  scene: Scene,
  format: OutputFormat,
  intro: boolean,
  onProgress: (seconds: number, total: number) => void,
) {
  const { width, height } = videoSize(format);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  const assets = await prepareScene(scene);
  const total = videoSeconds(intro);

  const mimeType = await pickType(width, height);
  const stream = canvas.captureStream(FPS);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 16_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
  const stopped = new Promise<void>(resolve => (recorder.onstop = () => resolve()));

  drawScene(ctx, scene, assets, motionAt(0, intro));
  recorder.start(250);
  const start = performance.now();

  await new Promise<void>(resolve => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      drawScene(ctx, scene, assets, motionAt(Math.min(t, total), intro));
      onProgress(Math.min(t, total), total);
      if (t >= total) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  await stopped;
  stream.getTracks().forEach(track => track.stop());
  canvas.width = canvas.height = 0;

  const type = recorder.mimeType || mimeType || 'video/webm';
  const blob = new Blob(chunks, { type: type.split(';')[0] });
  if (!blob.size) throw new Error('The recording came out empty.');
  const ext = type.includes('mp4') ? 'mp4' : 'webm';
  const verse = [scene.verse.surah, scene.verse.reference].filter(Boolean).join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'verse';
  downloadBlob(blob, `ayat-${verse}-${width}x${height}.${ext}`);
}
