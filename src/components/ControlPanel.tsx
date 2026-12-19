import { useEffect, useRef, useState } from 'react';
import { Ban, ImagePlus, X } from 'lucide-react';
import { getPattern, patterns, type Pattern } from '../data/patterns';
import { drawStarPattern } from '../render/geometry';
import { gradients } from '../data/gradients';
import { textGradients } from '../data/textGradients';
import { borderTypes } from '../data/borders';
import { fontFamilies, fontStack, type FontFamily } from '../data/fonts';
import { drawBorder, frameAlias } from '../render/borders';
import { getFormat } from '../data/formats';
import { currentVerse, type TextColor, type WallpaperSettings } from '../state/settings';
import { ColorPicker } from './ColorPicker';
import { photoTextColours } from '../lib/palette';
import { VersePicker, VerseRef } from './VersePicker';
import { LooksSection } from './LooksSection';
import { Field, Section, Segmented, Slider, Switch, Tile } from './ui';

interface ControlPanelProps {
  settings: WallpaperSettings;
  onChange: (patch: Partial<WallpaperSettings>) => void;
}

const ICON = { className: 'size-4', strokeWidth: 1.5 } as const;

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

// ---------------------------------------------------------------- background

/** Text colours pulled from the uploaded photo, each already readable on it. */
function PhotoColours({ settings, onChange }: ControlPanelProps) {
  const [colours, setColours] = useState<{ src: string; dim: number; list: string[] } | null>(null);
  const src = settings.backgroundImage;
  // Contrast depends on dimming, but only re-pick once the slider settles.
  const dim = Math.round(settings.imageDim / 10) / 10;
  useEffect(() => {
    if (!src) return;
    let live = true;
    photoTextColours(src, dim).then(list => live && setColours({ src, dim, list })).catch(() => {});
    return () => { live = false; };
  }, [src, dim]);
  const list = colours?.src === src ? colours.list : null;
  if (!list) return null;
  const current = settings.textColor === 'custom' ? settings.textCustomColor : null;

  return (
    <Field label="Colours from your photo">
      <div role="radiogroup" aria-label="Colours from your photo" className="flex gap-2 cascade">
        {list.map(c => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={current === c}
            aria-label={`Use ${c} for the text and frame`}
            title="Use for the text, frame and pattern"
            onClick={() => onChange({ textColor: 'custom', textCustomColor: c, patternColor: c })}
            className={`size-8 rounded-full ring-1 ring-inset ring-fg/15 transition-[box-shadow] duration-150 ease-calm ${current === c ? 'outline-2 outline-offset-2 outline-gold' : 'hover:ring-fg/40'}`}
            style={{ background: c }}
          />
        ))}
      </div>
    </Field>
  );
}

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

      {settings.backgroundImage && (
        <>
          <PhotoColours settings={settings} onChange={onChange} />
          <Slider id="image-blur" label="Blur" min={0} max={40} value={settings.imageBlur} onChange={v => onChange({ imageBlur: v })} />
          <Slider id="image-dim" label="Dim" unit="%" min={0} max={80} value={settings.imageDim} onChange={v => onChange({ imageDim: v })} />
        </>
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
      <Slider id="grain" label="Grain" unit="%" min={0} max={100} value={settings.grain} onChange={v => onChange({ grain: v })} />
    </>
  );
}

// ---------------------------------------------------------------- pattern

/** A swatch of a star pattern, drawn by the same geometry the wallpaper uses. */
function PatternSwatch({ pattern, color }: { pattern: Pattern; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !pattern.star) return;
    const css = c.clientWidth || 64;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = Math.round(css * dpr);
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    // Enough of the pattern to read as a repeat, not a single motif.
    const units = pattern.star.edge * 4.6;
    const k = c.width / units;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawStarPattern(ctx, pattern.star, 1, { x0: 0, y0: 0, x1: units, y1: units }, color, k, 1);
  }, [pattern, color]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />;
}

function PatternControls({ settings, onChange }: ControlPanelProps) {
  const pattern = getPattern(settings.patternId);
  return (
    <>
      <div role="radiogroup" aria-label="Pattern" className="grid grid-cols-4 gap-2">
        {patterns.map(p => (
          <Tile key={p.id} label={p.name} selected={p.id === pattern.id} onClick={() => onChange({ patternId: p.id })} className="aspect-square bg-ink-800">
            {p.id === 'none'
              ? <span className="absolute inset-0 grid place-items-center text-fg-3"><Ban {...ICON} /></span>
              : <PatternSwatch pattern={p} color={p.id === pattern.id ? settings.patternColor : '#aaa398'} />}
          </Tile>
        ))}
      </div>
      {pattern.id !== 'none' && (
        <>
          <p className="-mt-2 text-xs text-fg-3">{pattern.name}</p>
          <Slider id="pattern-opacity" label="Intensity" unit="%" min={0} max={100} value={settings.patternOpacity} onChange={v => onChange({ patternOpacity: v })} />
          <Slider id="pattern-scale" label="Scale" unit="%" min={40} max={250} value={settings.patternScale} onChange={v => onChange({ patternScale: v })} />
          <Slider id="pattern-rotation" label="Rotation" unit="°" min={0} max={90} value={settings.patternRotation} onChange={v => onChange({ patternRotation: v })} />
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

const textColors: { value: TextColor; label: string }[] = [
  { value: 'gold', label: 'Gold' },
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
  { value: 'gradient', label: 'Gradient' },
  { value: 'custom', label: 'Custom' },
];

/** Each option is a swatch of its colour; Gradient always shows a sweep so it never looks like a solid. */
function TextColourPicker({ settings, onChange }: ControlPanelProps) {
  const swatch: Record<TextColor, React.CSSProperties> = {
    gold: { background: '#d4af37' },
    white: { background: '#ffffff' },
    black: { background: '#000000' },
    // A fixed multi-colour sweep, so the option always reads as "a gradient". The chosen
    // gradient (which may be silver, close to white) shows in the grid below.
    gradient: { backgroundImage: 'linear-gradient(135deg, #f5c84c 10%, #e0607e 50%, #6b5bd6 90%)' },
    custom: { background: settings.textCustomColor },
  };
  return (
    <div role="radiogroup" aria-label="Text colour" className="grid grid-cols-5 gap-2">
      {textColors.map(c => (
        <Tile key={c.value} label={c.label} selected={settings.textColor === c.value} onClick={() => onChange({ textColor: c.value })} className="h-14 bg-ink-850 flex flex-col items-center justify-center gap-1.5">
          {c.value === 'custom' ? (
            // Its current colour inside a rainbow ring: the usual sign for "pick any colour".
            <span aria-hidden className="grid place-items-center size-5 rounded-full" style={{ background: 'conic-gradient(#e5484d, #f5a524, #e9d04a, #46a758, #3e8ed0, #8e4ec6, #e5484d)' }}>
              <span className="size-3 rounded-full ring-2 ring-ink-850" style={swatch.custom} />
            </span>
          ) : (
            <span aria-hidden className="size-5 rounded-full ring-1 ring-inset ring-fg/25" style={swatch[c.value]} />
          )}
          <span className="text-[11px] leading-4 text-fg-3">{c.label}</span>
        </Tile>
      ))}
    </div>
  );
}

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
      <Slider id="line-height" label="Line spacing" unit="%" min={120} max={240} value={settings.lineHeight} onChange={v => onChange({ lineHeight: v })} />

      <Field label="Colour" value={settings.textColor === 'gradient' ? textGradient.name : undefined}>
        <TextColourPicker settings={settings} onChange={onChange} />
      </Field>

      {settings.textColor === 'custom' && (
        <ColorPicker label="Text colour" color={settings.textCustomColor} onChange={c => onChange({ textCustomColor: c })} />
      )}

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
    // The whole frame on a 3:4 page, with heavier strokes so the ornament reads at tile size.
    const units = 405;
    const k = c.width / units;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, units, c.height / k);
    drawBorder(ctx, id, selected ? '#d4af37' : '#efe9de', units, c.height / k, { weight: 2.4 });
  }, [id, selected]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />;
}

function FrameControls({ settings, onChange }: ControlPanelProps) {
  const border = borderTypes.find(b => b.id === frameAlias(settings.borderType)) ?? borderTypes[0];
  return (
    <>
      <Field label="Style" value={border.name}>
        <div role="radiogroup" aria-label="Frame" className="grid grid-cols-4 gap-2">
          {borderTypes.map(b => (
            <Tile key={b.id} label={b.name} selected={b.id === border.id} onClick={() => onChange({ borderType: b.id })} className="aspect-[3/4] bg-ink-850">
              {b.id === 'none'
                ? <span className="absolute inset-0 grid place-items-center text-fg-3"><Ban {...ICON} /></span>
                : <FrameThumb id={b.id} selected={b.id === border.id} />}
            </Tile>
          ))}
        </div>
      </Field>
    </>
  );
}

// ---------------------------------------------------------------- layout

function LayoutControls({ settings, onChange }: ControlPanelProps) {
  const position = settings.textPosition;
  const positionLabel = position < 35 ? 'Top' : position > 65 ? 'Bottom' : 'Centre';
  return (
    <>
      <Field label="Position" value={positionLabel} htmlFor="text-position">
        <input
          id="text-position"
          type="range"
          className="slider"
          min={0}
          max={100}
          value={position}
          onChange={e => onChange({ textPosition: Number(e.target.value) })}
          onDoubleClick={() => onChange({ textPosition: 50 })}
          style={{ '--fill': `${position}%` } as React.CSSProperties}
        />
      </Field>
      {getFormat(settings.formatId).group === 'phone' && (
        <Switch
          label="Leave room for the clock"
          hint="Keeps the verse below the lock-screen time"
          checked={settings.clockSpace}
          onChange={v => onChange({ clockSpace: v })}
        />
      )}
      <Switch
        label="Translation"
        hint="English, below the verse"
        checked={settings.showTranslation}
        onChange={v => onChange({ showTranslation: v })}
      />
      {settings.showTranslation && (
        <Slider id="translation-size" label="Translation size" unit="%" min={60} max={160} value={settings.translationScale} onChange={v => onChange({ translationScale: v })} />
      )}
      <Field label="Reference">
        <Segmented
          label="Reference"
          size="sm"
          value={settings.referenceStyle}
          onChange={v => onChange({ referenceStyle: v })}
          options={[
            { value: 'plain', label: 'Sentence' },
            { value: 'caps', label: 'Capitals' },
            { value: 'hidden', label: 'Hidden' },
          ]}
        />
      </Field>
    </>
  );
}

// ---------------------------------------------------------------- panel

export function ControlPanel({ settings, onChange, onLoad }: ControlPanelProps & { onLoad: (settings: WallpaperSettings) => void }) {
  const verse = currentVerse(settings);
  return (
    <aside className="flex flex-col w-full lg:w-[300px] lg:h-screen shrink-0 bg-ink-950 border-t lg:border-t-0 lg:border-e border-fg/8">
      <div className="hidden lg:flex items-center h-14 px-4 border-b border-fg/8 shrink-0">
        <Wordmark />
      </div>
      <div className="lg:flex-1 lg:overflow-y-auto enter-stagger">
        <Section
          title="Verse"
          aside={verse.surah && <span key={verse.id + verse.reference} className="text-xs text-fg-3 motion-rise"><VerseRef surah={verse.surah} reference={verse.reference} /></span>}
        >
          <VersePicker settings={settings} onChange={onChange} />
        </Section>
        <Section title="Looks">
          <LooksSection settings={settings} onChange={onChange} onLoad={onLoad} />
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
        <Section title="Layout">
          <LayoutControls settings={settings} onChange={onChange} />
        </Section>
        <Section title="Frame">
          <FrameControls settings={settings} onChange={onChange} />
        </Section>
      </div>
    </aside>
  );
}

export { Wordmark };
