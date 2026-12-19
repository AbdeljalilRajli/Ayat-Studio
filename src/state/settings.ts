import { verses, type Verse } from '../data/verses';
import { patterns, patternSrc } from '../data/patterns';
import { gradients } from '../data/gradients';
import { textGradients } from '../data/textGradients';
import { fontStack, type FontFamily } from '../data/fonts';
import type { Gradient } from '../render/gradient';

export type TextColor = 'gold' | 'white' | 'black' | 'gradient';
export type BackgroundMode = 'solid' | 'gradient';

/** Everything the user can change about a wallpaper, in one serialisable object. */
export interface WallpaperSettings {
  verseId: string;
  customVerse: Verse;
  backgroundImage: string | null;
  backgroundMode: BackgroundMode;
  backgroundColor: string;
  gradientId: string;
  patternId: string;
  patternOpacity: number;
  patternColor: string;
  vignette: number;
  fontFamily: FontFamily;
  fontSize: number;
  textColor: TextColor;
  textGradientId: string;
  borderType: string;
  showTranslation: boolean;
  formatId: string;
}

export const defaultSettings: WallpaperSettings = {
  verseId: verses[0].id,
  customVerse: { id: 'custom', arabic: '', translation: '', surah: 'Custom', reference: '' },
  backgroundImage: null,
  backgroundMode: 'solid',
  backgroundColor: '#064e3b',
  gradientId: 'emerald-night',
  patternId: 'none',
  patternOpacity: 30,
  patternColor: '#d4af37',
  vignette: 50,
  fontFamily: 'Amiri',
  fontSize: 48,
  textColor: 'gold',
  textGradientId: 'gold',
  borderType: 'ornate-corners',
  showTranslation: true,
  formatId: 'story',
};

const solidTextColors: Record<Exclude<TextColor, 'gradient'>, string> = {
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
  };
  pattern: { src: string; color: string; opacity: number } | null;
  vignette: number;
  text: {
    fontFamily: string;
    fontSize: number;
    /** Solid colour of the Arabic text, or a gradient across it. */
    fill: { type: 'solid'; color: string } | { type: 'gradient'; gradient: Gradient };
    /** Colour for the translation, reference, divider and frame. */
    accent: string;
    showTranslation: boolean;
  };
  border: string;
}

export function currentVerse(s: WallpaperSettings): Verse {
  if (s.verseId === 'custom') return s.customVerse;
  return verses.find(v => v.id === s.verseId) ?? verses[0];
}

export function resolveScene(s: WallpaperSettings): Scene {
  const gradient = gradients.find(g => g.id === s.gradientId) ?? gradients[0];
  const pattern = patterns.find(p => p.id === s.patternId) ?? patterns[0];
  const src = patternSrc(pattern);
  const textGradient = textGradients.find(g => g.id === s.textGradientId) ?? textGradients[0];

  return {
    verse: currentVerse(s),
    background: {
      color: s.backgroundColor,
      image: s.backgroundImage,
      gradient: s.backgroundMode === 'gradient' && gradient.layers.length ? gradient.layers : null,
    },
    pattern: src ? { src, color: s.patternColor, opacity: s.patternOpacity / 100 } : null,
    vignette: s.vignette / 100,
    text: {
      fontFamily: fontStack(s.fontFamily),
      fontSize: s.fontSize,
      fill: s.textColor === 'gradient'
        ? { type: 'gradient', gradient: textGradient.layers }
        : { type: 'solid', color: solidTextColors[s.textColor] },
      accent: s.textColor === 'gradient' ? solidTextColors.gold : solidTextColors[s.textColor],
      showTranslation: s.showTranslation,
    },
    border: s.borderType,
  };
}
