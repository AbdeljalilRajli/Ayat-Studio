import type { Scene } from '../state/settings';
import { createCanvasGradient, type Gradient } from './gradient';
import { loadFonts, loadImage } from './assets';
import { drawStarPattern, tilePeriodX } from './geometry';
import { lineReveal, STILL, type Motion } from './animation';
import { drawBorder, frameSafeArea } from './borders';

/**
 * The single wallpaper renderer. The live preview and every export call this same
 * code; only the pixel size differs, so an export always matches the preview.
 *
 * Layout happens in "units": the short edge of the wallpaper is always 540 units,
 * whatever its pixel size. A 1080×1920 export is therefore the preview scaled by 2,
 * and text wraps on exactly the same words.
 */
export const UNITS_SHORT_EDGE = 540;

const LATIN_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export interface SceneAssets {
  image: HTMLImageElement | null;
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
  /** Top of the area the text may move within, and how much room is left over. */
  top: number;
  freeSpace: number;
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
  if (scene.text.referenceStyle === 'hidden') return '';
  const text = [surah, reference].filter(Boolean).join(' · ');
  return scene.text.referenceStyle === 'caps' ? text.toUpperCase() : text;
}

function layoutText(ctx: CanvasRenderingContext2D, scene: Scene, W: number, H: number): Layout {
  // Each frame says where text may go, so verses never run into an arch or a band.
  const safe = frameSafeArea(scene.border, W, H);
  const padX = safe.side;
  const top = Math.max(safe.top, H * scene.text.topReserve);
  const contentWidth = W - padX * 2;
  const availableHeight = H - top - safe.bottom;

  const build = (fit: number): Omit<Layout, 'top' | 'freeSpace'> => {
    const arabicSize = scene.text.fontSize * fit;
    const arabicFont = `400 ${arabicSize}px ${scene.text.fontFamily}`;
    ctx.direction = 'rtl';
    const ar = wrap(ctx, scene.verse.arabic, arabicFont, contentWidth);
    ctx.direction = 'ltr';

    let translation: TextBlock | null = null;
    if (scene.text.showTranslation && scene.verse.translation.trim()) {
      const size = Math.max(scene.text.fontSize * 0.35, 14) * scene.text.translationScale * fit;
      const font = `300 ${size}px ${LATIN_STACK}`;
      const t = wrap(ctx, scene.verse.translation, font, contentWidth * 0.8);
      translation = { lines: t.lines, font, lineHeight: size * 1.6, width: t.width };
    }

    const refText = referenceText(scene);
    const refSize = 14 * Math.max(fit, 0.75);
    const reference: TextBlock | null = refText
      ? { lines: [refText], font: `400 ${refSize}px ${LATIN_STACK}`, lineHeight: refSize * 1.43, width: 0 }
      : null;

    const arabic: TextBlock = { lines: ar.lines, font: arabicFont, lineHeight: arabicSize * scene.text.lineHeight, width: ar.width };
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
  return { ...layout, top, freeSpace: Math.max(0, availableHeight - layout.height) };
}

// ---------------------------------------------------------------- layers

function fillGradient(ctx: CanvasRenderingContext2D, gradient: Gradient, x: number, y: number, w: number, h: number) {
  // CSS lists the top layer first, so paint from the end.
  for (let i = gradient.length - 1; i >= 0; i--) {
    ctx.fillStyle = createCanvasGradient(ctx, gradient[i], x, y, w, h);
    ctx.fillRect(x, y, w, h);
  }
}

let filterSupport: boolean | null = null;
function supportsCanvasFilter() {
  if (filterSupport === null) {
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) ctx.filter = 'blur(2px)';
    filterSupport = ctx?.filter === 'blur(2px)';
  }
  return filterSupport;
}

/**
 * Gaussian-looking blur of a photo. Uses the canvas filter where the browser has it,
 * otherwise repeated downscaling, which gives a similar softness. The photo is drawn
 * past the edges first so the blur never pulls in the transparent border.
 */
function drawBlurredImage(
  ctx: CanvasRenderingContext2D, img: HTMLImageElement,
  x: number, y: number, w: number, h: number, blur: number, k: number, W: number, H: number,
) {
  // Grow the cover rectangle evenly past every edge by twice the blur radius.
  const grow = blur * 2;
  const gw = w + grow * 2;
  const gh = h * (gw / w);
  const gx = x - grow;
  const gy = y - (gh - h) / 2;

  if (supportsCanvasFilter()) {
    ctx.save();
    ctx.filter = `blur(${blur * k}px)`;
    ctx.drawImage(img, gx, gy, gw, gh);
    ctx.restore();
    return;
  }
  // Fallback: shrink until one pixel covers about half the blur radius, then scale back up smoothly.
  const factor = Math.max(1, (blur * k) / 2);
  const small = document.createElement('canvas');
  small.width = Math.max(1, Math.round((W * k) / factor));
  small.height = Math.max(1, Math.round((H * k) / factor));
  const sx = small.width / W;
  const sy = small.height / H;
  const sctx = small.getContext('2d')!;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(img, gx * sx, gy * sy, gw * sx, gh * sy);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, W, H);
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D, scene: Scene, W: number, H: number, k: number, assets: SceneAssets) {
  ctx.fillStyle = scene.background.color;
  ctx.fillRect(0, 0, W, H);

  if (assets.image) {
    const img = assets.image;
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.imageSmoothingQuality = 'high';
    const blur = scene.background.blur;
    if (blur > 0) {
      drawBlurredImage(ctx, img, (W - dw) / 2, (H - dh) / 2, dw, dh, blur, k, W, H);
    } else {
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
    if (scene.background.dim > 0) {
      ctx.fillStyle = `rgba(0,0,0,${scene.background.dim})`;
      ctx.fillRect(0, 0, W, H);
    }
  } else if (scene.background.gradient) {
    fillGradient(ctx, scene.background.gradient, 0, 0, W, H);
  }
}

/**
 * The star pattern is drawn as vectors onto its own layer (strapwork needs to cut
 * the middle out of each band), then blended onto the wallpaper. Drawing the whole
 * area instead of repeating a bitmap tile keeps it seamless and sharp at any size.
 */
/**
 * Draw the pattern onto its own transparent layer, `margin` units larger than the
 * wallpaper on every side (animation slides the layer within that margin).
 */
function renderPatternLayer(scene: Scene, width: number, height: number, k: number, margin = 0) {
  const pattern = scene.pattern!;
  const W = width / k + margin * 2, H = height / k + margin * 2;
  const layer = document.createElement('canvas');
  layer.width = Math.ceil(W * k);
  layer.height = Math.ceil(H * k);
  const lctx = layer.getContext('2d')!;
  // Rotate around the wallpaper's centre, and cover the rotated area with a square of its diagonal.
  const half = Math.hypot(W, H) / 2;
  lctx.setTransform(k, 0, 0, k, 0, 0);
  lctx.translate(W / 2, H / 2);
  lctx.rotate((pattern.rotation * Math.PI) / 180);
  drawStarPattern(lctx, pattern.star, pattern.scale, { x0: -half, y0: -half, x1: half, y1: half }, pattern.color, k);
  return layer;
}

/** Blend a pattern layer onto the wallpaper: soft light always, plus solid lines at high opacity. */
function compositePattern(ctx: CanvasRenderingContext2D, scene: Scene, layer: HTMLCanvasElement, x = 0, y = 0) {
  const op = scene.pattern!.opacity;
  const soft = Math.min(1, Math.pow(op, 0.65) * 1.25);
  const strong = Math.max(0, Math.min(1, (op * 100 - 70) / 30)) * 0.9;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = soft;
  ctx.globalCompositeOperation = 'soft-light';
  ctx.drawImage(layer, x, y);
  if (strong > 0) {
    ctx.globalAlpha = strong;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(layer, x, y);
  }
  ctx.restore();
}

/**
 * The star pattern is drawn as vectors onto its own layer (strapwork needs to cut
 * the middle out of each band), then blended onto the wallpaper. Drawing the whole
 * area instead of repeating a bitmap tile keeps it seamless and sharp at any size.
 */
function drawPattern(ctx: CanvasRenderingContext2D, scene: Scene, width: number, height: number, k: number) {
  if (!scene.pattern) return;
  compositePattern(ctx, scene, renderPatternLayer(scene, width, height, k));
}

let noiseTile: HTMLCanvasElement | null = null;

/** A fixed, seeded noise tile, so grain is identical in the preview and every export. */
function getNoiseTile() {
  if (noiseTile) return noiseTile;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  let seed = 0x2f6b3a91;
  const rand = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return ((seed >>> 0) % 1000) / 1000;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (rand() + rand() + rand() - 1.5) * 120;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return (noiseTile = c);
}

function drawGrain(ctx: CanvasRenderingContext2D, amount: number, width: number, height: number, k: number) {
  if (amount <= 0) return;
  const pattern = ctx.createPattern(getNoiseTile(), 'repeat');
  if (!pattern) return;
  // One grain is half a layout unit: one pixel in a 1080-wide export.
  pattern.setTransform(new DOMMatrix().scale(0.5 * k));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = amount * 0.55;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, width, height);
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

/** A reusable offscreen canvas the size of the target, for drawing text that is masked or lit. */
const scratch: HTMLCanvasElement[] = [];
function layer(ctx: CanvasRenderingContext2D, i: number) {
  const c = (scratch[i] ??= document.createElement('canvas'));
  if (c.width !== ctx.canvas.width || c.height !== ctx.canvas.height) {
    c.width = ctx.canvas.width;
    c.height = ctx.canvas.height;
  }
  const l = c.getContext('2d')!;
  // A context keeps its state between uses: start every use from a clean one.
  l.reset?.();
  l.globalCompositeOperation = 'source-over';
  l.globalAlpha = 1;
  l.shadowColor = 'transparent';
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.clearRect(0, 0, c.width, c.height);
  l.setTransform(ctx.getTransform());
  return l;
}

function drawText(ctx: CanvasRenderingContext2D, scene: Scene, W: number, H: number, k: number, motion: Motion = STILL) {
  const layout = layoutText(ctx, scene, W, H);
  const cx = W / 2;
  let y = layout.top + layout.freeSpace * scene.text.position;
  const accent = scene.text.accent;
  const fill = scene.text.fill;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Arabic verse. Still frames draw straight onto the wallpaper; animated ones go through
  // a layer so each line can be written in and the light can cross only the letters.
  const ar = layout.arabic;
  const animated = motion !== STILL;
  const blockTop = y;
  const blockH = ar.lines.length * ar.lineHeight || 1;
  const target = animated ? layer(ctx, 0) : ctx;
  const shadow = (c: CanvasRenderingContext2D) => {
    if (fill.type === 'gradient') return;
    c.shadowColor = fill.color === '#ffffff' ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.3)';
    c.shadowOffsetY = 2 * k;
    c.shadowBlur = 8 * k;
  };
  const setFill = (c: CanvasRenderingContext2D) => {
    c.font = ar.font;
    c.direction = 'rtl';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (fill.type === 'gradient') {
      // A single canvas gradient spans the whole block, like background-clip: text.
      c.fillStyle = createCanvasGradient(c, fill.gradient[0], cx - ar.width / 2, blockTop, ar.width || 1, blockH);
    } else {
      c.fillStyle = fill.color;
      // Animated text gets its shadow when the finished layer is composited, so light never touches it.
      if (!animated) shadow(c);
    }
  };
  setFill(target);
  ar.lines.forEach((line, i) => {
    const mid = y + ar.lineHeight / 2;
    const p = animated ? lineReveal(motion.reveal, i, ar.lines.length) : 1;
    if (p >= 1) {
      target.fillText(line, cx, mid);
    } else if (p > 0) {
      // Write the line in from the right edge, with a soft leading edge, rising slightly.
      const lw = target.measureText(line).width;
      const feather = Math.min(60, lw * 0.3);
      const right = cx + lw / 2 + 4;
      const edge = right - p * (lw + feather + 8);
      const l = layer(ctx, 1);
      setFill(l);
      l.fillText(line, cx, mid + (1 - p) * 6);
      l.globalCompositeOperation = 'destination-in';
      const g = l.createLinearGradient(edge, 0, edge + feather, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      l.shadowColor = 'transparent';
      l.fillStyle = g;
      l.fillRect(edge - W, y - ar.lineHeight, W * 3, ar.lineHeight * 3);
      target.save();
      target.setTransform(1, 0, 0, 1, 0, 0);
      target.shadowColor = 'transparent';
      target.drawImage(l.canvas, 0, 0);
      target.restore();
    }
    y += ar.lineHeight;
  });

  if (animated) {
    if (motion.sheen !== null) {
      // A diagonal band of light crossing the letters only, right to left as the verse is read.
      const span = ar.width + blockH;
      const x = cx + ar.width / 2 + blockH - motion.sheen * (span + blockH);
      const g = target.createLinearGradient(x - blockH * 0.6, blockTop, x + blockH * 0.6, blockTop + blockH);
      g.addColorStop(0, 'rgba(255,250,235,0)');
      g.addColorStop(0.3, 'rgba(255,250,235,0)');
      g.addColorStop(0.5, 'rgba(255,250,235,0.85)');
      g.addColorStop(0.7, 'rgba(255,250,235,0)');
      g.addColorStop(1, 'rgba(255,250,235,0)');
      target.save();
      target.shadowColor = 'transparent';
      target.globalCompositeOperation = 'source-atop';
      target.fillStyle = g;
      target.fillRect(cx - W, blockTop - ar.lineHeight, W * 2, blockH + ar.lineHeight * 2);
      target.restore();
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    shadow(ctx);
    ctx.drawImage(target.canvas, 0, 0);
    ctx.restore();
  }
  ctx.shadowColor = 'transparent';
  ctx.direction = 'ltr';

  // Everything under the verse arrives together, rising a little.
  const rest = animated ? motion.rest : 1;
  if (rest <= 0) {
    ctx.restore();
    return;
  }
  ctx.globalAlpha = rest;
  ctx.translate(0, (1 - rest) * 10);

  // Divider
  y += layout.dividerGap;
  ctx.globalAlpha = 0.5 * rest;
  ctx.fillStyle = accent;
  ctx.fillRect(cx - 32, y, 64, 1);
  ctx.globalAlpha = rest;
  y += 1 + layout.dividerGap;

  // Translation
  if (layout.translation) {
    const t = layout.translation;
    ctx.font = t.font;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.9 * rest;
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowOffsetY = 1 * k;
    ctx.shadowBlur = 4 * k;
    for (const line of t.lines) {
      ctx.fillText(line, cx, y + t.lineHeight / 2);
      y += t.lineHeight;
    }
    ctx.shadowColor = 'transparent';
    ctx.globalAlpha = rest;
  }

  // Surah reference
  if (layout.reference) {
    const r = layout.reference;
    y += layout.referenceGap;
    ctx.font = r.font;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.7 * rest;
    // Letter spacing is in text space, so the unit transform scales it like everything else.
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${(scene.text.referenceStyle === 'caps' ? 0.08 : 0.01) * parseFloat(r.font.split(' ')[1])}px`;
    ctx.fillText(r.lines[0], cx, y + r.lineHeight / 2);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- public API

interface AnimationLayers {
  base: HTMLCanvasElement;
  pattern: HTMLCanvasElement | null;
  /** One tile, in units: the pattern layer's margin and how far it slides per loop. */
  period: number;
  over: HTMLCanvasElement;
}

let animCache: { scene: Scene; assets: SceneAssets; width: number; height: number; layers: AnimationLayers } | null = null;

function animationLayers(scene: Scene, assets: SceneAssets, width: number, height: number, k: number): AnimationLayers {
  const c = animCache;
  if (c && c.scene === scene && c.assets === assets && c.width === width && c.height === height) return c.layers;
  const W = width / k, H = height / k;
  const blank = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const lctx = canvas.getContext('2d')!;
    lctx.setTransform(k, 0, 0, k, 0, 0);
    return lctx;
  };
  const base = blank();
  drawBackground(base, scene, W, H, k, assets);
  const over = blank();
  drawVignette(over, scene.vignette, W, H, k);
  drawBorder(over, scene.border, scene.text.accent, W, H);
  const period = scene.pattern ? tilePeriodX(scene.pattern.star.tiling, scene.pattern.star.edge * scene.pattern.scale) : 0;
  const layers = {
    base: base.canvas,
    over: over.canvas,
    period,
    pattern: scene.pattern ? renderPatternLayer(scene, width, height, k, period) : null,
  };
  animCache = { scene, assets, width, height, layers };
  return layers;
}

/** Load everything the scene needs (photo, fonts). Safe to call repeatedly: results are cached. */
export async function prepareScene(scene: Scene): Promise<SceneAssets> {
  const fonts = [
    `400 ${scene.text.fontSize}px ${scene.text.fontFamily}`,
    `300 16px ${LATIN_STACK}`,
  ];
  const [image] = await Promise.all([
    scene.background.image ? loadImage(scene.background.image).catch(() => null) : null,
    loadFonts(fonts, scene.verse.arabic + scene.verse.translation),
  ]);
  return { image };
}

/** Draw the scene onto a canvas whose backing store is `ctx.canvas.width × height` pixels. */
export function drawScene(ctx: CanvasRenderingContext2D, scene: Scene, assets: SceneAssets, motion: Motion = STILL) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const k = unitScale(width, height);
  const W = width / k;
  const H = height / k;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.setTransform(k, 0, 0, k, 0, 0);

  if (motion === STILL) {
    drawBackground(ctx, scene, W, H, k, assets);
    drawPattern(ctx, scene, width, height, k);
    drawGrain(ctx, scene.grain, width, height, k);
    drawVignette(ctx, scene.vignette, W, H, k);
    drawBorder(ctx, scene.border, scene.text.accent, W, H);
  } else {
    // Animation: everything but the pattern's position and the text is the same every
    // frame, so it is drawn once and reused; only the composite happens per frame.
    const layers = animationLayers(scene, assets, width, height, k);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layers.base, 0, 0);
    ctx.restore();
    if (layers.pattern && scene.pattern) {
      const d = motion.drift * layers.period;
      const a = (scene.pattern.rotation * Math.PI) / 180;
      // Sliding along the pattern's own x axis is a plain translation on screen.
      compositePattern(ctx, scene, layers.pattern, (-layers.period + Math.cos(a) * d) * k, (-layers.period + Math.sin(a) * d) * k);
    }
    drawGrain(ctx, scene.grain, width, height, k);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layers.over, 0, 0);
    ctx.restore();
  }
  drawText(ctx, scene, W, H, k, motion);

  ctx.restore();
}

/** Prepare and draw in one step, onto a fresh canvas of the given size. */
export async function renderToCanvas(scene: Scene, width: number, height: number): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const assets = await prepareScene(scene);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  drawScene(ctx, scene, assets);
  return canvas;
}
