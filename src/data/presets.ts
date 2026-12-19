import type { WallpaperSettings } from '../state/settings';

export interface Preset {
  id: string;
  name: string;
  /** Applied over the current design; the verse and the output size are always kept. */
  look: Partial<WallpaperSettings>;
}

const base: Partial<WallpaperSettings> = {
  backgroundImage: null,
  imageBlur: 0,
  imageDim: 0,
  grain: 0,
  patternId: 'none',
  patternScale: 100,
  patternRotation: 0,
  lineHeight: 165,
  textPosition: 50,
  translationScale: 100,
  referenceStyle: 'plain',
};

export const presets: Preset[] = [
  {
    id: 'emerald',
    name: 'Emerald',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'emerald-night', patternId: 'islamic', patternOpacity: 22, patternColor: '#d4af37', vignette: 50, fontFamily: 'Amiri', fontSize: 48, textColor: 'gold', borderType: 'ornate-corners' },
  },
  {
    id: 'night-prayer',
    name: 'Night prayer',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'midnight-oasis', patternId: 'geometry', patternOpacity: 16, patternColor: '#d4af37', patternScale: 140, vignette: 65, fontFamily: 'Scheherazade', fontSize: 52, textColor: 'gold', borderType: 'mihrab-frame', textPosition: 58 },
  },
  {
    id: 'mushaf',
    name: 'Mushaf page',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#f1e8d4', patternId: 'none', vignette: 18, grain: 30, fontFamily: 'Amiri', fontSize: 50, textColor: 'black', borderType: 'double', referenceStyle: 'caps' },
  },
  {
    id: 'ink-gold',
    name: 'Ink and gold',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#0f0f10', vignette: 30, grain: 18, fontFamily: 'Ruwudu', fontSize: 56, textColor: 'gradient', textGradientId: 'gold', borderType: 'safavid-stars' },
  },
  {
    id: 'andalus',
    name: 'Andalus',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'desert-slate', patternId: 'window', patternOpacity: 26, patternColor: '#d4af37', patternScale: 120, vignette: 55, fontFamily: 'Reem Kufi', fontSize: 44, textColor: 'gold', borderType: 'andalusian' },
  },
  {
    id: 'zellige',
    name: 'Zellige',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#134e4a', patternId: 'patterns', patternOpacity: 34, patternColor: '#f0e68c', patternScale: 80, vignette: 45, fontFamily: 'Noto Naskh', fontSize: 46, textColor: 'white', borderType: 'moroccan' },
  },
  {
    id: 'ramadan',
    name: 'Ramadan',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#1b1026', patternId: 'ramadan', patternOpacity: 18, patternColor: '#e0bfb8', vignette: 55, fontFamily: 'Lateef', fontSize: 64, textColor: 'gradient', textGradientId: 'rose-gold', borderType: 'crescent-chain' },
  },
  {
    id: 'quiet',
    name: 'Quiet',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#161513', vignette: 0, grain: 12, fontFamily: 'IBM Plex Sans Arabic', fontSize: 40, lineHeight: 180, textColor: 'white', borderType: 'none', referenceStyle: 'caps', translationScale: 90 },
  },
];
