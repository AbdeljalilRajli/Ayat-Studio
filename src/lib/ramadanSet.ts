import { loadQuran, parseReference } from '../data/quran';
import { ramadanDays } from '../data/ramadan';
import type { OutputFormat } from '../data/formats';
import { resolveScene, type WallpaperSettings } from '../state/settings';
import { actualFileType, downloadBlob, renderBlob, type ExportOptions } from './exportWallpaper';
import { makeZip } from './zip';

/**
 * Thirty wallpapers in the current look, one verse a day through Ramadan, each marked
 * with its day in the reference line, downloaded together as one zip.
 */
export async function exportRamadanSet(
  settings: WallpaperSettings,
  format: OutputFormat,
  options: ExportOptions,
  onProgress: (done: number, total: number) => void,
) {
  const quran = await loadQuran();
  const files: { name: string; blob: Blob }[] = [];
  const total = ramadanDays.length;
  onProgress(0, total);

  for (const [i, ref] of ramadanDays.entries()) {
    const r = parseReference(ref)!;
    const verse = quran.passage(r.surah, r.from, r.to);
    if (!verse) continue;
    const day = i + 1;
    const scene = resolveScene({ ...settings, verseMode: 'quran', verse: { ...verse, surah: `Day ${day} · ${verse.surah}` } });
    const blob = await renderBlob(scene, format, options);
    const ext = actualFileType(blob, options.fileType).replace('jpeg', 'jpg');
    const slug = verse.surah.toLowerCase().replace(/[^a-z]+/g, '-');
    files.push({ name: `day-${String(day).padStart(2, '0')}-${slug}-${ref.replace(':', '-')}.${ext}`, blob });
    onProgress(day, total);
    // Let the page breathe between renders, so progress can paint.
    await new Promise(requestAnimationFrame);
  }

  const zip = await makeZip(files);
  downloadBlob(zip, `ayat-ramadan-${format.width}x${format.height}.zip`);
}
