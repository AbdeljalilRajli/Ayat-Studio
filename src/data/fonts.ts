export type FontFamily =
  | 'Amiri'
  | 'Lateef'
  | 'Scheherazade'
  | 'Reem Kufi'
  | 'Noto Naskh'
  | 'Cairo'
  | 'Tajawal'
  | 'Almarai'
  | 'Noto Sans Arabic'
  | 'DM Mono'
  | 'Ruwudu'
  | 'IBM Plex Sans Arabic';

/** The family name each font is registered under (Google Fonts), plus a generic fallback. */
export const fontFamilies: Record<FontFamily, { family: string; fallback: string }> = {
  'Amiri': { family: 'Amiri', fallback: 'serif' },
  'Lateef': { family: 'Lateef', fallback: 'serif' },
  'Scheherazade': { family: 'Scheherazade New', fallback: 'serif' },
  'Reem Kufi': { family: 'Reem Kufi', fallback: 'sans-serif' },
  'Noto Naskh': { family: 'Noto Naskh Arabic', fallback: 'serif' },
  'Cairo': { family: 'Cairo', fallback: 'sans-serif' },
  'Tajawal': { family: 'Tajawal', fallback: 'sans-serif' },
  'Almarai': { family: 'Almarai', fallback: 'sans-serif' },
  'Noto Sans Arabic': { family: 'Noto Sans Arabic', fallback: 'sans-serif' },
  'DM Mono': { family: 'DM Mono', fallback: 'monospace' },
  'Ruwudu': { family: 'Ruwudu', fallback: 'serif' },
  'IBM Plex Sans Arabic': { family: 'IBM Plex Sans Arabic', fallback: 'sans-serif' },
};

/** CSS font-family value, usable both in style attributes and in canvas font strings. */
export function fontStack(font: FontFamily): string {
  const { family, fallback } = fontFamilies[font];
  return `"${family}", ${fallback}`;
}
