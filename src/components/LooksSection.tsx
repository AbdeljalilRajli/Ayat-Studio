import { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Trash2 } from 'lucide-react';
import { presets } from '../data/presets';
import { getFormat } from '../data/formats';
import { resolveScene, type WallpaperSettings } from '../state/settings';
import { deleteDesign, listDesigns, saveDesign, type SavedDesign } from '../state/storage';
import { renderToCanvas } from '../render/renderWallpaper';
import { Segmented, Tile } from './ui';

interface LooksSectionProps {
  settings: WallpaperSettings;
  onChange: (patch: Partial<WallpaperSettings>) => void;
  onLoad: (settings: WallpaperSettings) => void;
}

const THUMB = { width: 54, height: 96 };

/** A preset drawn by the real renderer with the verse you picked, so you see your wallpaper, not a sample. */
function PresetThumb({ settings }: { settings: WallpaperSettings }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(settings);
  useEffect(() => {
    let cancelled = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(THUMB.width * dpr);
    const h = Math.round(THUMB.height * dpr);
    renderToCanvas(resolveScene(JSON.parse(key)), w, h).then(src => {
      const c = ref.current;
      if (cancelled || !c) return;
      c.width = w;
      c.height = h;
      c.getContext('2d')?.drawImage(src, 0, 0);
    });
    return () => { cancelled = true; };
  }, [key]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />;
}

/** A small JPEG of the design in its own format, for the saved list. */
async function thumbnailOf(settings: WallpaperSettings) {
  const format = getFormat(settings.formatId);
  const scale = 240 / Math.max(format.width, format.height);
  const canvas = await renderToCanvas(resolveScene(settings), Math.round(format.width * scale), Math.round(format.height * scale));
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function LooksSection({ settings, onChange, onLoad }: LooksSectionProps) {
  const [tab, setTab] = useState<'presets' | 'saved'>('presets');
  const [saved, setSaved] = useState<SavedDesign[] | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (tab === 'saved' && saved === null) {
      listDesigns().then(setSaved).catch(() => { setSaved([]); setStatus('Saved designs are not available in this browser.'); });
    }
  }, [tab, saved]);

  // Presets keep your verse and size and only change the look.
  const keep = { verse: settings.verse, verseMode: settings.verseMode, customVerse: settings.customVerse, formatId: 'story' };
  const isActive = (look: Partial<WallpaperSettings>) =>
    (Object.keys(look) as (keyof WallpaperSettings)[]).every(k => settings[k] === look[k]);

  const save = async () => {
    try {
      const design = await saveDesign(settings, await thumbnailOf(settings));
      setSaved(prev => [design, ...(prev ?? [])]);
      setStatus('Saved');
      setTimeout(() => setStatus(null), 1600);
    } catch {
      setStatus('Could not save. Your browser storage may be full.');
    }
  };

  const remove = async (id: string) => {
    await deleteDesign(id);
    setSaved(prev => prev?.filter(d => d.id !== id) ?? null);
  };

  return (
    <>
      <Segmented
        label="Looks"
        size="sm"
        value={tab}
        onChange={setTab}
        options={[{ value: 'presets', label: 'Presets' }, { value: 'saved', label: `Saved${saved?.length ? ` · ${saved.length}` : ''}` }]}
      />

      {tab === 'presets' && (
        <div role="radiogroup" aria-label="Presets" className="grid grid-cols-4 gap-2">
          {presets.map(p => (
            <div key={p.id} className="flex flex-col gap-1">
              <Tile label={p.name} selected={isActive(p.look)} onClick={() => onChange(p.look)} className="aspect-[9/16] bg-ink-850">
                <PresetThumb settings={{ ...settings, ...p.look, ...keep }} />
              </Tile>
              <span className="text-[11px] leading-4 text-fg-3 text-center truncate">{p.name}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'saved' && (
        <>
          <button
            type="button"
            onClick={save}
            className="flex items-center justify-center gap-2 h-9 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 hover:ring-fg/16 text-[13px] text-fg transition-[box-shadow] duration-150 ease-calm"
          >
            <BookmarkPlus className="size-4 text-fg-3" strokeWidth={1.5} />
            Save this design
          </button>
          {status && <p role="status" className="-mt-2 text-xs text-fg-3">{status}</p>}
          {saved && saved.length === 0 && !status && (
            <p className="text-xs text-fg-3">Designs you save stay in this browser.</p>
          )}
          {saved && saved.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {saved.map(d => (
                <div key={d.id} className="group relative animate-[pop_220ms_var(--ease-calm)]">
                  <button
                    type="button"
                    onClick={() => onLoad(d.settings)}
                    aria-label={`Open design saved ${new Date(d.createdAt).toLocaleString()}`}
                    className="block w-full aspect-square rounded-lg overflow-hidden ring-1 ring-fg/8 hover:ring-fg/20 bg-ink-850 transition-[box-shadow] duration-150 ease-calm"
                  >
                    <img src={d.thumbnail} alt="" className="size-full object-contain" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(d.id)}
                    aria-label="Delete this saved design"
                    className="absolute top-1 end-1 grid place-items-center size-6 rounded-md bg-ink-950/80 text-fg-2 hover:text-fg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 ease-calm"
                  >
                    <Trash2 className="size-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
