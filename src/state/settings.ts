import type { Verse } from '../data/verses';
import { featuredVerses } from '../data/featured';
import { getPattern } from '../data/patterns';
import type { StarPattern } from '../render/geometry';
import { gradients } from '../data/gradients';
import { textGradients } from '../data/textGradients';
import { fontStack, type FontFamily } from '../data/fonts';
import type { Gradient } from '../render/gradient';
import { getFormat } from '../data/formats';
import { presets } from '../data/presets';

export type TextColor = 'gold' | 'white' | 'black' | 'gradient' | 'custom';
export type BackgroundMode = 'solid' | 'gradient';
export type ReferenceStyle = 'plain' | 'caps' | 'hidden';

/** Everything the user can change about a wallpaper, in one serialisable object. */
export interface WallpaperSettings {
  /** The Quran verse in use; kept while editing custom text so switching back restores it. */
  verse: Verse;
  verseMode: 'quran' | 'custom';
  customVerse: Verse;

  backgroundImage: string | null;
  backgroundMode: BackgroundMode;
  backgroundColor: string;
  gradientId: string;
  /** Photo treatment, in layout units / percent. */
  imageBlur: number;
  imageDim: number;
  grain: number;

  patternId: string;
  patternOpacity: number;
  patternColor: string;
  patternScale: number;
  patternRotation: number;
  vignette: number;

  fontFamily: FontFamily;
  fontSize: number;
  lineHeight: number;
  textColor: TextColor;
  textGradientId: string;
  /** Used when textColor is 'custom', e.g. a colour picked from the photo. */
  textCustomColor: string;
  /** Vertical position of the text block: 0 top, 50 centre, 100 bottom. */
  textPosition: number;
  showTranslation: boolean;
  translationScale: number;
  referenceStyle: ReferenceStyle;
  /** Keep the text below a phone's lock-screen clock. */
  clockSpace: boolean;

  borderType: string;
  formatId: string;
}

const baseSettings: WallpaperSettings = {
  verse: featuredVerses[0],
  verseMode: 'quran',
  customVerse: { id: 'custom', arabic: '', translation: '', surah: '', reference: '' },

  backgroundImage: null,
  backgroundMode: 'solid',
  backgroundColor: '#064e3b',
  gradientId: 'emerald-night',
  imageBlur: 0,
  imageDim: 0,
  grain: 0,

  patternId: 'none',
  patternOpacity: 30,
  patternColor: '#d4af37',
  patternScale: 100,
  patternRotation: 0,
  vignette: 50,

  fontFamily: 'Amiri',
  fontSize: 48,
  lineHeight: 165,
  textColor: 'gold',
  textGradientId: 'gold',
  textCustomColor: '#e9dcc0',
  textPosition: 50,
  showTranslation: true,
  translationScale: 100,
  referenceStyle: 'plain',
  clockSpace: false,

  borderType: 'corners',
  formatId: 'story',
};

/** A new visitor starts with the Fajr look: dawn sky, light text, a quiet lace pattern. */
export const defaultSettings: WallpaperSettings = {
  ...baseSettings,
  ...(presets.find(p => p.id === 'fajr')?.look ?? {}),
};

/** Older saved designs may miss newer fields; fill them from the defaults. */
export function withDefaults(partial: Partial<WallpaperSettings>): WallpaperSettings {
  return { ...defaultSettings, ...partial };
}

const solidTextColors: Record<Exclude<TextColor, 'gradient' | 'custom'>, string> = {
  gold: '#d4af37',
  white: '#ffffff',
  black: '#000000',
};

/** A fully resolved description of what to draw. The renderer needs nothing else. */
export interface Scene {
  verse: Verse;
  background: {
    color: string;
    image: string | null;
    gradient: Gradient | null;
    /** Blur radius in layout units. */
    blur: number;
    /** 0–1, black over the photo. */
    dim: number;
  };
  /** 0–1 film grain over everything below the text. */
  grain: number;
  pattern: { star: StarPattern; color: string; opacity: number; scale: number; rotation: number } | null;
  vignette: number;
  text: {
    fontFamily: string;
    fontSize: number;
    lineHeight: number;
    /** Solid colour of the Arabic text, or a gradient across it. */
    fill: { type: 'solid'; color: string } | { type: 'gradient'; gradient: Gradient };
    /** Colour for the translation, reference, divider and frame. */
    accent: string;
    position: number;
    showTranslation: boolean;
    translationScale: number;
    referenceStyle: ReferenceStyle;
    /** Fraction of the height kept clear at the top (lock-screen clock). */
    topReserve: number;
  };
  border: string;
}

export function currentVerse(s: WallpaperSettings): Verse {
  return s.verseMode === 'custom' ? s.customVerse : s.verse;
}

export function resolveScene(s: WallpaperSettings): Scene {
  const gradient = gradients.find(g => g.id === s.gradientId) ?? gradients[0];
  const pattern = getPattern(s.patternId);
  const textGradient = textGradients.find(g => g.id === s.textGradientId) ?? textGradients[0];
  // With a gradient, the translation and frame take the gradient's own tone (its second stop), not gold.
  const gradientTone = textGradient.layers[0]?.stops[1]?.color ?? solidTextColors.gold;
  const solid = s.textColor === 'custom' ? s.textCustomColor : s.textColor === 'gradient' ? gradientTone : solidTextColors[s.textColor];

  return {
    verse: currentVerse(s),
    background: {
      color: s.backgroundColor,
      image: s.backgroundImage,
      gradient: s.backgroundMode === 'gradient' && gradient.layers.length ? gradient.layers : null,
      blur: s.backgroundImage ? s.imageBlur : 0,
      dim: s.backgroundImage ? s.imageDim / 100 : 0,
    },
    grain: s.grain / 100,
    pattern: pattern.star
      ? { star: pattern.star, color: s.patternColor, opacity: s.patternOpacity / 100, scale: s.patternScale / 100, rotation: s.patternRotation }
      : null,
    vignette: s.vignette / 100,
    text: {
      fontFamily: fontStack(s.fontFamily),
      fontSize: s.fontSize,
      lineHeight: s.lineHeight / 100,
      fill: s.textColor === 'gradient'
        ? { type: 'gradient', gradient: textGradient.layers }
        : { type: 'solid', color: solid },
      accent: solid,
      position: s.textPosition / 100,
      showTranslation: s.showTranslation,
      translationScale: s.translationScale / 100,
      referenceStyle: s.referenceStyle,
      topReserve: s.clockSpace && getFormat(s.formatId).group === 'phone' ? 0.3 : 0,
    },
    border: s.borderType,
  };
}
