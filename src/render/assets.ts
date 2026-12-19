/**
 * Loading and caching for everything the renderer draws that isn't plain shapes:
 * uploaded photos, pattern SVGs (tinted and rasterised per size), and web fonts.
 */

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function decodeImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image: ${src.slice(0, 80)}`));
    img.src = src;
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  let p = imageCache.get(src);
  if (!p) {
    p = decodeImage(src);
    p.catch(() => imageCache.delete(src));
    imageCache.set(src, p);
  }
  return p;
}

/** Wait until the fonts (and the glyph subsets for this text) are ready, so canvas text never falls back. */
export async function loadFonts(fontStrings: string[], text: string): Promise<void> {
  await Promise.all(
    fontStrings.map(f => document.fonts.load(f, text || 'ا').catch(() => [])),
  );
}
