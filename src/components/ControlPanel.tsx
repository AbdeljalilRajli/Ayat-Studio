import { useEffect, useRef } from 'react';
import { Ban, ImagePlus, PenLine, X } from 'lucide-react';
import { verses } from '../data/verses';
import { patterns } from '../data/patterns';
import { gradients } from '../data/gradients';
import { textGradients } from '../data/textGradients';
import { borderTypes } from '../data/borders';
import { fontFamilies, fontStack, type FontFamily } from '../data/fonts';
import { drawBorder } from '../render/borders';
import { currentVerse, type TextColor, type WallpaperSettings } from '../state/settings';
import { ColorPicker } from './ColorPicker';
import { Field, Section, Segmented, Slider, Switch, Tile } from './ui';

interface ControlPanelProps {
  settings: WallpaperSettings;
  onChange: (patch: Partial<WallpaperSettings>) => void;
}

const ICON = { className: 'size-4', strokeWidth: 1.5 } as const;

/** The signature: verse references carry the end-of-verse marker, as in a mushaf. */
export function VerseRef({ surah, reference }: { surah: string; reference: string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span>{surah}</span>
      {reference && (
        <>
          <span lang="ar" aria-hidden className="font-quran text-gold/80 text-sm leading-none">۝</span>
          <span className="font-mono tabular-nums">{reference}</span>
        </>
      )}
    </span>
  );
}

function Wordmark() {
  return (
    <div className="flex items-center gap-2">
      <svg viewBox="0 0 16 16" className="size-4 text-fg-2" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.25">
        <rect x="3.5" y="3.5" width="9" height="9" />
        <rect x="3.5" y="3.5" width="9" height="9" transform="rotate(45 8 8)" />
      </svg>
      <span className="text-base font-medium text-fg whitespace-nowrap">Ayat Studio</span>
    </div>
  );
}

// ---------------------------------------------------------------- verse

function VersePicker({ settings, onChange }: ControlPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const isCustom = settings.verseId === 'custom';
  const custom = settings.customVerse;
  const setCustom = (patch: Partial<typeof custom>) => onChange({ customVerse: { ...custom, ...patch } });

  // Keep the selected verse in view when the panel opens.
  useEffect(() => {
    listRef.current?.querySelector('[aria-checked="true"]')?.scrollIntoView({ block: 'nearest' });
  }, []);

  const row = (selected: boolean) =>
    `relative w-full text-start px-3 py-2 rounded-lg transition-colors duration-150 ease-calm ${selected ? 'bg-ink-700' : 'hover:bg-ink-800'}`;

  return (
    <>
      <div
        ref={listRef}
        role="radiogroup"
        aria-label="Verse"
        className="flex flex-col gap-0.5 max-h-64 overflow-y-auto p-1 -mx-1 rounded-xl bg-ink-850 ring-1 ring-fg/8"
      >
        {verses.map(v => {
          const selected = settings.verseId === v.id;
          return (
            <button key={v.id} type="button" role="radio" aria-checked={selected} onClick={() => onChange({ verseId: v.id })} className={row(selected)}>
              {selected && <span aria-hidden className="absolute start-0 top-2 bottom-2 w-0.5 rounded-full bg-gold" />}
              <span lang="ar" dir="rtl" className="block font-quran text-lg leading-8 text-fg truncate">{v.arabic}</span>
              <span className="block text-xs text-fg-3"><VerseRef surah={v.surah} reference={v.reference} /></span>
            </button>
          );
        })}
        <button type="button" role="radio" aria-checked={isCustom} onClick={() => onChange({ verseId: 'custom' })} className={`${row(isCustom)} flex items-center gap-2 h-10 text-[13px] ${isCustom ? 'text-fg' : 'text-fg-2'}`}>
          {isCustom && <span aria-hidden className="absolute start-0 top-2 bottom-2 w-0.5 rounded-full bg-gold" />}
          <PenLine {...ICON} className="size-4 text-fg-3" />
          Your own text
        </button>
      </div>

      {isCustom && (
        <div className="flex flex-col gap-3">
          <Field label="Arabic" htmlFor="custom-arabic">
            <textarea
              id="custom-arabic"
              lang="ar"
              dir="rtl"
              rows={3}
              value={custom.arabic}
              onChange={e => setCustom({ arabic: e.target.value })}
              className="w-full px-3 py-2 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 font-quran text-lg leading-8 text-fg resize-none focus:outline-none focus:ring-gold/60"
            />
          </Field>
          <Field label="Translation" htmlFor="custom-translation">
            <textarea
              id="custom-translation"
              rows={2}
              value={custom.translation}
              onChange={e => setCustom({ translation: e.target.value })}
              className="w-full px-3 py-2 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 text-[13px] text-fg resize-none focus:outline-none focus:ring-gold/60"
            />
          </Field>
          <div className="grid grid-cols-[1fr_96px] gap-2">
            <Field label="Source" htmlFor="custom-surah">
              <input id="custom-surah" value={custom.surah} onChange={e => setCustom({ surah: e.target.value })} className="h-9 px-3 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 text-[13px] text-fg focus:outline-none focus:ring-gold/60" />
            </Field>
            <Field label="Reference" htmlFor="custom-ref">
              <input id="custom-ref" value={custom.reference} placeholder="2:255" onChange={e => setCustom({ reference: e.target.value })} className="h-9 px-3 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 font-mono text-xs text-fg placeholder:text-fg-3 focus:outline-none focus:ring-gold/60" />
            </Field>
          </div>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------- background

function BackgroundControls({ settings, onChange }: ControlPanelProps) {
  const gradient = gradients.find(g => g.id === settings.gradientId) ?? gradients[0];

  const upload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onChange({ backgroundImage: reader.result as string });
    reader.readAsDataURL(file);
  };

  return (
    <>
      {settings.backgroundImage ? (
        <div className="flex items-center gap-3 h-12 px-2 rounded-[10px] bg-ink-800 ring-1 ring-fg/8">
          <img src={settings.backgroundImage} alt="" className="size-8 rounded-md object-cover" />
          <span className="flex-1 text-[13px] text-fg-2">Photo in use</span>
          <button type="button" onClick={() => onChange({ backgroundImage: null })} aria-label="Remove photo" className="grid place-items-center size-8 rounded-md text-fg-3 hover:text-fg hover:bg-ink-700 transition-colors duration-150 ease-calm">
            <X {...ICON} />
          </button>
        </div>
      ) : (
        <label className="flex items-center gap-2 h-9 px-3 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 hover:ring-fg/16 text-[13px] text-fg-2 cursor-pointer transition-[box-shadow] duration-150 ease-calm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-gold/70">
          <ImagePlus {...ICON} className="size-4 text-fg-3" />
          Upload a photo
          <input type="file" accept="image/*" className="sr-only" onChange={e => upload(e.target.files?.[0])} />
        </label>
      )}

      {!settings.backgroundImage && (
        <>
          <Segmented
            label="Background style"
            value={settings.backgroundMode}
            onChange={v => onChange({ backgroundMode: v })}
            options={[{ value: 'solid', label: 'Solid' }, { value: 'gradient', label: 'Gradient' }]}
          />
          {settings.backgroundMode === 'solid' ? (
            <Field label="Colour">
              <ColorPicker label="Background colour" color={settings.backgroundColor} onChange={c => onChange({ backgroundColor: c })} />
            </Field>
          ) : (
            <Field label="Gradient" value={gradient.id === 'none' ? 'None' : gradient.name}>
              <div role="radiogroup" aria-label="Gradient" className="grid grid-cols-4 gap-2">
                {gradients.map(g => (
                  <Tile key={g.id} label={g.name} selected={g.id === settings.gradientId} onClick={() => onChange({ gradientId: g.id })} className="aspect-square">
                    {g.id === 'none'
                      ? <span className="absolute inset-0 grid place-items-center bg-ink-800 text-fg-3"><Ban {...ICON} /></span>
                      : <span className="absolute inset-0" style={{ backgroundImage: g.css }} />}
                  </Tile>
                ))}
              </div>
            </Field>
          )}
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------- pattern

function PatternControls({ settings, onChange }: ControlPanelProps) {
  const pattern = patterns.find(p => p.id === settings.patternId) ?? patterns[0];
  return (
    <>
      <div role="radiogroup" aria-label="Pattern" className="grid grid-cols-4 gap-2">
        {patterns.map(p => (
          <Tile key={p.id} label={p.name} selected={p.id === settings.patternId} onClick={() => onChange({ patternId: p.id })} className="aspect-square bg-ink-800">
            {p.id === 'none'
              ? <span className="absolute inset-0 grid place-items-center text-fg-3"><Ban {...ICON} /></span>
              : (
                <span
                  className="absolute inset-1.5"
                  style={{
                    backgroundColor: p.id === settings.patternId ? settings.patternColor : 'var(--color-fg-2)',
                    maskImage: p.css,
                    WebkitMaskImage: p.css,
                    maskSize: '50%',
                    WebkitMaskSize: '50%',
                  }}
                />
              )}
          </Tile>
        ))}
      </div>
      {pattern.id !== 'none' && (
        <>
          <p className="-mt-2 text-xs text-fg-3">{pattern.name}</p>
          <Slider id="pattern-opacity" label="Intensity" unit="%" min={0} max={100} value={settings.patternOpacity} onChange={v => onChange({ patternOpacity: v })} />
          <Field label="Colour">
            <ColorPicker label="Pattern colour" color={settings.patternColor} onChange={c => onChange({ patternColor: c })} />
          </Field>
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------- type

const fontNotes: Record<FontFamily, string> = {
  'Amiri': 'Naskh',
  'Scheherazade': 'Naskh',
  'Noto Naskh': 'Naskh',
  'Lateef': 'Nastaliq-inspired',
  'Ruwudu': 'Calligraphic',
  'Reem Kufi': 'Kufi',
  'Cairo': 'Sans',
  'Tajawal': 'Sans',
  'Almarai': 'Sans',
  'Noto Sans Arabic': 'Sans',
  'IBM Plex Sans Arabic': 'Sans',
  'DM Mono': 'Mono',
};

const textColors: { value: TextColor; label: string; swatch: string }[] = [
  { value: 'gold', label: 'Gold', swatch: '#d4af37' },
  { value: 'white', label: 'White', swatch: '#ffffff' },
  { value: 'black', label: 'Black', swatch: '#000000' },
  { value: 'gradient', label: 'Gradient', swatch: textGradients[0].css },
];

function TypeControls({ settings, onChange }: ControlPanelProps) {
  const textGradient = textGradients.find(g => g.id === settings.textGradientId) ?? textGradients[0];
  return (
    <>
      <Field label="Arabic typeface" value={fontNotes[settings.fontFamily]}>
        <div role="radiogroup" aria-label="Arabic typeface" className="grid grid-cols-2 gap-2">
          {(Object.keys(fontFamilies) as FontFamily[]).map(f => (
            <Tile key={f} label={`${f}, ${fontNotes[f]}`} selected={f === settings.fontFamily} onClick={() => onChange({ fontFamily: f })} className="h-16 bg-ink-850 flex flex-col items-center justify-center gap-0.5">
              <span lang="ar" dir="rtl" className="text-2xl leading-8 text-fg" style={{ fontFamily: fontStack(f) }}>بسم الله</span>
              <span className="text-[11px] leading-4 text-fg-3">{f}</span>
            </Tile>
          ))}
        </div>
      </Field>

      <Slider id="font-size" label="Size" min={24} max={120} value={settings.fontSize} onChange={v => onChange({ fontSize: v })} />

      <Field label="Colour" value={settings.textColor === 'gradient' ? textGradient.name : undefined}>
        <Segmented
          label="Text colour"
          size="sm"
          value={settings.textColor}
          onChange={v => onChange({ textColor: v })}
          options={textColors.map(c => ({
            value: c.value,
            label: (
              <>
                <span className="size-3 rounded-full ring-1 ring-inset ring-fg/20" style={{ background: c.swatch }} />
                {c.label}
              </>
            ),
          }))}
        />
      </Field>

      {settings.textColor === 'gradient' && (
        <div role="radiogroup" aria-label="Text gradient" className="grid grid-cols-8 gap-2">
          {textGradients.map(g => (
            <Tile key={g.id} label={g.name} selected={g.id === settings.textGradientId} onClick={() => onChange({ textGradientId: g.id })} className="aspect-square">
              <span className="absolute inset-0" style={{ background: g.css }} />
            </Tile>
          ))}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------- frame

/** A frame thumbnail drawn by the real renderer, so it shows exactly what the wallpaper will get. */
function FrameThumb({ id, selected }: { id: string; selected: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const { width, height } = c.getBoundingClientRect();
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    // Drawn as a close-up (180 units wide instead of 540) so the ornaments read at tile size.
    const units = 180;
    const k = c.width / units;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, units, c.height / k);
    drawBorder(ctx, id, selected ? '#d4af37' : '#efe9de', units, c.height / k);
  }, [id, selected]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />;
}

function FrameControls({ settings, onChange }: ControlPanelProps) {
  const border = borderTypes.find(b => b.id === settings.borderType) ?? borderTypes[0];
  return (
    <>
      <Field label="Style" value={border.name}>
        <div role="radiogroup" aria-label="Frame" className="grid grid-cols-4 gap-2">
          {borderTypes.map(b => (
            <Tile key={b.id} label={b.name} selected={b.id === settings.borderType} onClick={() => onChange({ borderType: b.id })} className="aspect-[3/4] bg-ink-850">
              {b.id === 'none'
                ? <span className="absolute inset-0 grid place-items-center text-fg-3"><Ban {...ICON} /></span>
                : <FrameThumb id={b.id} selected={b.id === settings.borderType} />}
            </Tile>
          ))}
        </div>
      </Field>
      <Switch
        label="Translation"
        hint="English, below the verse"
        checked={settings.showTranslation}
        onChange={v => onChange({ showTranslation: v })}
      />
    </>
  );
}

// ---------------------------------------------------------------- panel

export function ControlPanel({ settings, onChange }: ControlPanelProps) {
  const verse = currentVerse(settings);
  return (
    <aside className="flex flex-col w-full lg:w-[300px] lg:h-screen shrink-0 bg-ink-950 border-t lg:border-t-0 lg:border-e border-fg/8">
      <div className="hidden lg:flex items-center h-14 px-4 border-b border-fg/8 shrink-0">
        <Wordmark />
      </div>
      <div className="lg:flex-1 lg:overflow-y-auto">
        <Section
          title="Verse"
          aside={verse.surah && <span className="text-xs text-fg-3"><VerseRef surah={verse.surah} reference={verse.reference} /></span>}
        >
          <VersePicker settings={settings} onChange={onChange} />
        </Section>
        <Section title="Background">
          <BackgroundControls settings={settings} onChange={onChange} />
        </Section>
        <Section title="Pattern">
          <PatternControls settings={settings} onChange={onChange} />
        </Section>
        <Section title="Vignette">
          <Slider id="vignette" label="Edge shading" unit="%" min={0} max={100} value={settings.vignette} onChange={v => onChange({ vignette: v })} />
        </Section>
        <Section title="Typography">
          <TypeControls settings={settings} onChange={onChange} />
        </Section>
        <Section title="Frame">
          <FrameControls settings={settings} onChange={onChange} />
        </Section>
      </div>
    </aside>
  );
}

export { Wordmark };
