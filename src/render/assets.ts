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

/**
 * Some browsers refuse to draw an SVG that has no width/height of its own,
 * so give the root element explicit dimensions before decoding it.
 */
function loadSvg(src: string): Promise<HTMLImageElement> {
  const key = `svg:${src}`;
  let p = imageCache.get(key);
  if (!p) {
    p = (async () => {
      const text = await (await fetch(src)).text();
      const sized = text.replace(/<svg\b([^>]*)>/, (_m, attrs: string) => {
        const clean = attrs.replace(/\s(width|height)="[^"]*"/g, '');
        return `<svg${clean} width="512" height="512" preserveAspectRatio="xMidYMid meet">`;
      });
      const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }));
      return decodeImage(url);
    })();
    p.catch(() => imageCache.delete(key));
    imageCache.set(key, p);
  }
  return p;
}

const tileCache = new Map<string, Promise<HTMLCanvasElement>>();

/** The pattern SVG drawn at `size` device pixels, with its shapes filled in `color`. */
export function loadPatternTile(src: string, color: string, size: number): Promise<HTMLCanvasElement> {
  const px = Math.max(8, Math.round(size));
  const key = `${src}|${color}|${px}`;
  let p = tileCache.get(key);
  if (!p) {
    p = loadSvg(src).then(img => {
      const c = document.createElement('canvas');
      c.width = px;
      c.height = px;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, px, px);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, px, px);
      return c;
    });
    p.catch(() => tileCache.delete(key));
    // Keep the cache small: tiles are regenerated whenever colour or size changes.
    if (tileCache.size > 24) tileCache.delete(tileCache.keys().next().value!);
    tileCache.set(key, p);
  }
  return p;
}

/** Wait until the fonts (and the glyph subsets for this text) are ready, so canvas text never falls back. */
export async function loadFonts(fontStrings: string[], text: string): Promise<void> {
  await Promise.all(
    fontStrings.map(f => document.fonts.load(f, text || 'ا').catch(() => [])),
  );
}
