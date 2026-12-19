import type { Scene } from '../state/settings';
import { createCanvasGradient, type Gradient } from './gradient';
import { loadFonts, loadImage, loadPatternTile } from './assets';
import { drawBorder } from './borders';

/**
 * The single wallpaper renderer. The live preview and every export call this same
 * code; only the pixel size differs, so an export always matches the preview.
 *
 * Layout happens in "units": the short edge of the wallpaper is always 540 units,
 * whatever its pixel size. A 1080×1920 export is therefore the preview scaled by 2,
 * and text wraps on exactly the same words.
 */
export const UNITS_SHORT_EDGE = 540;

const PATTERN_TILE = 120;
const LATIN_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export interface SceneAssets {
  image: HTMLImageElement | null;
  tile: HTMLCanvasElement | null;
}

const unitScale = (width: number, height: number) => Math.min(width, height) / UNITS_SHORT_EDGE;

// ---------------------------------------------------------------- text layout

interface TextBlock {
  lines: string[];
  font: string;
  lineHeight: number;
  width: number;
}

interface Layout {
  arabic: TextBlock;
  translation: TextBlock | null;
  reference: TextBlock | null;
  dividerGap: number;
  referenceGap: number;
  height: number;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, font: string, maxWidth: number): { lines: string[]; width: number } {
  ctx.font = font;
  // Quranic pause marks (ۚ ۖ ۗ …) follow a space but belong to the word before them.
  // Canvas drops a mark that sits on an ordinary space, so bind it with a no-break space,
  // which also keeps it on the same line as its word.
  const bound = text.trim().replace(/[ \t\r\n]+(\p{M})/gu, '\u00A0$1');
  const words = bound.split(/[ \t\r\n]+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  const width = Math.max(0, ...lines.map(l => ctx.measureText(l).width));
  return { lines, width };
}

function referenceText(scene: Scene): string {
  const { surah, reference } = scene.verse;
  return [surah, reference].filter(Boolean).join(' — ').toUpperCase();
}

function layoutText(ctx: CanvasRenderingContext2D, scene: Scene, W: number, H: number): Layout {
  const framed = scene.border !== 'none';
  const padX = framed ? 64 : 40;
  const padY = framed ? 72 : 40;
  const contentWidth = W - padX * 2;
  const availableHeight = H - padY * 2;

  const build = (fit: number): Layout => {
    const arabicSize = scene.text.fontSize * fit;
    const arabicFont = `400 ${arabicSize}px ${scene.text.fontFamily}`;
    ctx.direction = 'rtl';
    const ar = wrap(ctx, scene.verse.arabic, arabicFont, contentWidth);
    ctx.direction = 'ltr';

    let translation: TextBlock | null = null;
    if (scene.text.showTranslation && scene.verse.translation.trim()) {
      const size = Math.max(scene.text.fontSize * 0.35, 14) * fit;
      const font = `300 ${size}px ${LATIN_STACK}`;
      const t = wrap(ctx, scene.verse.translation, font, contentWidth * 0.8);
      translation = { lines: t.lines, font, lineHeight: size * 1.625, width: t.width };
    }

    const refText = referenceText(scene);
    const refSize = 14 * Math.max(fit, 0.75);
    const reference: TextBlock | null = refText
      ? { lines: [refText], font: `400 ${refSize}px ${LATIN_STACK}`, lineHeight: refSize * 1.43, width: 0 }
      : null;

    const arabic: TextBlock = { lines: ar.lines, font: arabicFont, lineHeight: arabicSize * 1.625, width: ar.width };
    const dividerGap = 20 * fit;
    const referenceGap = 24 * fit;

    const height =
      arabic.lines.length * arabic.lineHeight +
      dividerGap * 2 + 1 +
      (translation ? translation.lines.length * translation.lineHeight : 0) +
      (reference ? referenceGap + reference.lineHeight : 0);

    return { arabic, translation, reference, dividerGap, referenceGap, height };
  };

  // Shrink long verses until they fit inside the frame instead of spilling off the edge.
  let fit = 1;
  let layout = build(fit);
  while ((layout.height > availableHeight || layout.arabic.width > contentWidth) && fit > 0.35) {
    fit *= 0.94;
    layout = build(fit);
  }
  return layout;
}

// ---------------------------------------------------------------- layers

function fillGradient(ctx: CanvasRenderingContext2D, gradient: Gradient, x: number, y: number, w: number, h: number) {
  // CSS lists the top layer first, so paint from the end.
  for (let i = gradient.length - 1; i >= 0; i--) {
    ctx.fillStyle = createCanvasGradient(ctx, gradient[i], x, y, w, h);
    ctx.fillRect(x, y, w, h);
  }
}

function drawBackground(ctx: CanvasRenderingContext2D, scene: Scene, W: number, H: number, assets: SceneAssets) {
  ctx.fillStyle = scene.background.color;
  ctx.fillRect(0, 0, W, H);

  if (assets.image) {
    const img = assets.image;
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else if (scene.background.gradient) {
    fillGradient(ctx, scene.background.gradient, 0, 0, W, H);
  }
}

function drawPattern(ctx: CanvasRenderingContext2D, scene: Scene, width: number, height: number, k: number, assets: SceneAssets) {
  if (!scene.pattern || !assets.tile) return;
  const op = scene.pattern.opacity;
  const soft = Math.min(1, Math.pow(op, 0.65) * 1.25);
  const strong = Math.max(0, Math.min(1, (op * 100 - 70) / 30)) * 0.9;

  const pattern = ctx.createPattern(assets.tile, 'repeat');
  if (!pattern) return;
  // The tile was rasterised at a whole number of pixels; scale it to the exact tile size.
  const exact = PATTERN_TILE * k;
  pattern.setTransform(new DOMMatrix().scale(exact / assets.tile.width));

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = pattern;
  ctx.globalAlpha = soft;
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillRect(0, 0, width, height);
  if (strong > 0) {
    ctx.globalAlpha = strong;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

function drawVignette(ctx: CanvasRenderingContext2D, amount: number, W: number, H: number, k: number) {
  if (amount <= 0) return;

  // radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,amount) 100%), farthest-corner ellipse.
  const rx = W / Math.SQRT2;
  const ry = H / Math.SQRT2;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.4, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${amount})`);
  ctx.fillStyle = g;
  ctx.fillRect(-W / 2, (-H / 2) * (rx / ry), W, H * (rx / ry));
  ctx.restore();

  // Soft inner shadow along the edges: a ring just outside the canvas casts its blur inward.
  const blur = (100 + amount * 100) * k;
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const ring = blur * 3;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.rect(-ring, -ring, width + ring * 2, height + ring * 2);
  ctx.rect(0, 0, width, height);
  ctx.shadowColor = `rgba(0,0,0,${amount / 2})`;
  ctx.shadowBlur = blur;
  ctx.fillStyle = '#000';
  ctx.fill('evenodd');
  ctx.restore();
}

function drawText(ctx: CanvasRenderingContext2D, scene: Scene, W: number, H: number, k: number) {
  const layout = layoutText(ctx, scene, W, H);
  const cx = W / 2;
  let y = (H - layout.height) / 2;
  const accent = scene.text.accent;
  const fill = scene.text.fill;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Arabic verse
  const ar = layout.arabic;
  ctx.font = ar.font;
  ctx.direction = 'rtl';
  if (fill.type === 'gradient') {
    const box = { x: cx - ar.width / 2, y, w: ar.width || 1, h: ar.lines.length * ar.lineHeight || 1 };
    // A single canvas gradient spans the whole block, like background-clip: text.
    ctx.fillStyle = createCanvasGradient(ctx, fill.gradient[0], box.x, box.y, box.w, box.h);
  } else {
    ctx.fillStyle = fill.color;
    ctx.shadowColor = fill.color === '#ffffff' ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.3)';
    ctx.shadowOffsetY = 2 * k;
    ctx.shadowBlur = 8 * k;
  }
  for (const line of ar.lines) {
    ctx.fillText(line, cx, y + ar.lineHeight / 2);
    y += ar.lineHeight;
  }
  ctx.shadowColor = 'transparent';
  ctx.direction = 'ltr';

  // Divider
  y += layout.dividerGap;
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = accent;
  ctx.fillRect(cx - 32, y, 64, 1);
  ctx.globalAlpha = 1;
  y += 1 + layout.dividerGap;

  // Translation
  if (layout.translation) {
    const t = layout.translation;
    ctx.font = t.font;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.9;
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowOffsetY = 1 * k;
    ctx.shadowBlur = 4 * k;
    for (const line of t.lines) {
      ctx.fillText(line, cx, y + t.lineHeight / 2);
      y += t.lineHeight;
    }
    ctx.shadowColor = 'transparent';
    ctx.globalAlpha = 1;
  }

  // Surah reference
  if (layout.reference) {
    const r = layout.reference;
    y += layout.referenceGap;
    ctx.font = r.font;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.7;
    // Letter spacing is in text space, so the unit transform scales it like everything else.
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${0.05 * parseFloat(r.font.split(' ')[1])}px`;
    ctx.fillText(r.lines[0], cx, y + r.lineHeight / 2);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- public API

/** Load everything the scene needs at this pixel size. Safe to call repeatedly: results are cached. */
export async function prepareScene(scene: Scene, width: number, height: number): Promise<SceneAssets> {
  const k = unitScale(width, height);
  const fonts = [
    `400 ${scene.text.fontSize}px ${scene.text.fontFamily}`,
    `300 16px ${LATIN_STACK}`,
  ];
  const [image, tile] = await Promise.all([
    scene.background.image ? loadImage(scene.background.image).catch(() => null) : null,
    scene.pattern ? loadPatternTile(scene.pattern.src, scene.pattern.color, PATTERN_TILE * k).catch(() => null) : null,
    loadFonts(fonts, scene.verse.arabic + scene.verse.translation),
  ]);
  return { image, tile };
}

/** Draw the scene onto a canvas whose backing store is `ctx.canvas.width × height` pixels. */
export function drawScene(ctx: CanvasRenderingContext2D, scene: Scene, assets: SceneAssets) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const k = unitScale(width, height);
  const W = width / k;
  const H = height / k;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.setTransform(k, 0, 0, k, 0, 0);

  drawBackground(ctx, scene, W, H, assets);
  drawPattern(ctx, scene, width, height, k, assets);
  drawVignette(ctx, scene.vignette, W, H, k);
  drawBorder(ctx, scene.border, scene.text.accent, W, H);
  drawText(ctx, scene, W, H, k);

  ctx.restore();
}

/** Prepare and draw in one step, onto a fresh canvas of the given size. */
export async function renderToCanvas(scene: Scene, width: number, height: number): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const assets = await prepareScene(scene, width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  drawScene(ctx, scene, assets);
  return canvas;
}
