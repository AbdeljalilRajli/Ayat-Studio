import type { Scene } from '../state/settings';
import type { OutputFormat } from '../data/formats';
import { renderToCanvas } from '../render/renderWallpaper';

export type FileType = 'png' | 'jpeg' | 'webp';

export interface ExportOptions {
  fileType: FileType;
  /** Multiplier on the format's native size. */
  scale: number;
}

export const fileTypes: { id: FileType; label: string; mime: string }[] = [
  { id: 'png', label: 'PNG', mime: 'image/png' },
  { id: 'jpeg', label: 'JPG', mime: 'image/jpeg' },
  { id: 'webp', label: 'WebP', mime: 'image/webp' },
];

export const scales = [1, 2, 3];

/** Browsers cap canvas size; stay safely under the common limits. */
const MAX_SIDE = 16384;
const MAX_AREA = 120_000_000;

export function exportSize(format: OutputFormat, scale: number) {
  return { width: Math.round(format.width * scale), height: Math.round(format.height * scale) };
}

export function isScaleSupported(format: OutputFormat, scale: number) {
  const { width, height } = exportSize(format, scale);
  return width <= MAX_SIDE && height <= MAX_SIDE && width * height <= MAX_AREA;
}

function slug(text: string) {
  return text.normalize('NFKD').replace(/[^\w\s:-]/g, '').trim().replace(/[\s:]+/g, '-').toLowerCase();
}

export function exportFileName(scene: Scene, format: OutputFormat, options: ExportOptions) {
  const { width, height } = exportSize(format, options.scale);
  const verse = [scene.verse.surah, scene.verse.reference].filter(Boolean).map(slug).join('-') || 'verse';
  const ext = options.fileType === 'jpeg' ? 'jpg' : options.fileType;
  return `ayat-${verse}-${width}x${height}.${ext}`;
}

/** Render the scene at full resolution with the preview's renderer and download it. */
export async function exportWallpaper(scene: Scene, format: OutputFormat, options: ExportOptions) {
  const { width, height } = exportSize(format, options.scale);
  const canvas = await renderToCanvas(scene, width, height);
  const mime = fileTypes.find(t => t.id === options.fileType)?.mime ?? 'image/png';

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('The browser could not encode the image.'))), mime, 0.95),
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // Browsers that can't encode the requested type (e.g. WebP in Safari) silently fall back to PNG.
  const actualType = fileTypes.find(t => t.mime === blob.type)?.id ?? options.fileType;
  link.download = exportFileName(scene, format, { ...options, fileType: actualType });
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the download a moment to start before releasing the memory.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);

  // Free the large backing store right away.
  canvas.width = 0;
  canvas.height = 0;
}
