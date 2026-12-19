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
    id: 'fajr',
    name: 'Fajr',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'fajr', patternId: 'lace', patternOpacity: 10, patternColor: '#ffe9d6', patternScale: 130, vignette: 30, fontFamily: 'Scheherazade', fontSize: 52, textColor: 'custom', textCustomColor: '#fff4e6', borderType: 'rule', textPosition: 38 },
  },
  {
    id: 'emerald',
    name: 'Emerald',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'emerald-night', patternId: 'khatam', patternOpacity: 22, patternColor: '#d4af37', vignette: 50, fontFamily: 'Amiri', fontSize: 48, textColor: 'gold', borderType: 'corners' },
  },
  {
    id: 'night-prayer',
    name: 'Night prayer',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'midnight-oasis', patternId: 'rosette', patternOpacity: 16, patternColor: '#d4af37', patternScale: 120, vignette: 65, fontFamily: 'Scheherazade', fontSize: 52, textColor: 'gold', borderType: 'mihrab', textPosition: 58 },
  },
  {
    id: 'mushaf',
    name: 'Mushaf page',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#f1e8d4', patternId: 'none', vignette: 18, grain: 30, fontFamily: 'Amiri', fontSize: 50, textColor: 'black', borderType: 'double', referenceStyle: 'caps' },
  },
  {
    id: 'ink-gold',
    name: 'Ink and gold',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#0f0f10', vignette: 30, grain: 18, fontFamily: 'Ruwudu', fontSize: 56, textColor: 'gradient', textGradientId: 'gold', borderType: 'medallion' },
  },
  {
    id: 'andalus',
    name: 'Andalus',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'desert-slate', patternId: 'star-net', patternOpacity: 26, patternColor: '#d4af37', patternScale: 110, vignette: 55, fontFamily: 'Reem Kufi', fontSize: 44, textColor: 'gold', borderType: 'horseshoe' },
  },
  {
    id: 'zellige',
    name: 'Zellige',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#134e4a', patternId: 'zellige', patternOpacity: 34, patternColor: '#f0e68c', patternScale: 90, vignette: 45, fontFamily: 'Noto Naskh', fontSize: 46, textColor: 'white', borderType: 'band' },
  },
  {
    id: 'ramadan',
    name: 'Ramadan',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'maghrib', backgroundColor: '#1b1026', patternId: 'six-stars', patternOpacity: 18, patternColor: '#e0bfb8', vignette: 55, fontFamily: 'Lateef', fontSize: 64, textColor: 'gradient', textGradientId: 'rose-gold', borderType: 'lobed' },
  },
  {
    id: 'kiswa',
    name: 'Kiswa',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#0a0a0a', patternId: 'khatam', patternOpacity: 12, patternColor: '#c9a74a', patternScale: 80, vignette: 40, grain: 14, fontFamily: 'Amiri', fontSize: 54, textColor: 'gradient', textGradientId: 'gold', borderType: 'band', referenceStyle: 'caps' },
  },
  {
    id: 'madinah',
    name: 'Madinah',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#0f3d30', patternId: 'hexagram', patternOpacity: 16, patternColor: '#e9dcc0', patternScale: 115, vignette: 55, fontFamily: 'Amiri', fontSize: 50, textColor: 'custom', textCustomColor: '#f1e6cc', borderType: 'mihrab', textPosition: 60 },
  },
  {
    id: 'iznik',
    name: 'Iznik',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#0f2744', patternId: 'rosette', patternOpacity: 24, patternColor: '#8bb8de', patternScale: 105, vignette: 50, fontFamily: 'Noto Naskh', fontSize: 46, textColor: 'custom', textCustomColor: '#eef5fb', borderType: 'lobed', textPosition: 58 },
  },
  {
    id: 'sand',
    name: 'Sand',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#e7dbc3', patternId: 'trellis', patternOpacity: 14, patternColor: '#8a6a3a', patternScale: 120, vignette: 22, grain: 26, fontFamily: 'Reem Kufi', fontSize: 44, textColor: 'custom', textCustomColor: '#3d2b16', borderType: 'corners' },
  },
  {
    id: 'moonlit',
    name: 'Moonlit',
    look: { ...base, backgroundMode: 'gradient', gradientId: 'night-sky', patternId: 'star-net', patternOpacity: 12, patternColor: '#cbd5e1', patternScale: 110, vignette: 60, fontFamily: 'Scheherazade', fontSize: 54, textColor: 'gradient', textGradientId: 'silver', borderType: 'medallion' },
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#6e3322', patternId: 'zellige', patternOpacity: 20, patternColor: '#f4d6b8', patternScale: 95, vignette: 45, grain: 16, fontFamily: 'Ruwudu', fontSize: 50, textColor: 'custom', textCustomColor: '#fbeadb', borderType: 'horseshoe' },
  },
  {
    id: 'olive',
    name: 'Olive grove',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#2f3a22', patternId: 'rings', patternOpacity: 14, patternColor: '#d8cfa0', patternScale: 110, vignette: 50, grain: 10, fontFamily: 'Lateef', fontSize: 62, textColor: 'custom', textCustomColor: '#eee6c6', borderType: 'double' },
  },
  {
    id: 'quiet',
    name: 'Quiet',
    look: { ...base, backgroundMode: 'solid', backgroundColor: '#161513', vignette: 0, grain: 12, fontFamily: 'IBM Plex Sans Arabic', fontSize: 40, lineHeight: 180, textColor: 'white', borderType: 'none', referenceStyle: 'caps', translationScale: 90 },
  },
];
