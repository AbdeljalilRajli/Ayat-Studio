/**
 * Gradients are stored as data so the same definition can be drawn on a canvas
 * and shown as a CSS swatch. The canvas maths follows the CSS spec, so a
 * gradient looks the same in a UI swatch and in the rendered wallpaper.
 */

export interface GradientStop {
  color: string;
  /** Position along the gradient: 0 = start, 1 = end. May go beyond 0–1, like CSS percentages. */
  at: number;
}

export type GradientLayer =
  | { type: 'linear'; angle: number; stops: GradientStop[] }
  | { type: 'radial'; x: number; y: number; stops: GradientStop[] };

/** Layers are listed top-most first, like CSS `background-image`. */
export type Gradient = GradientLayer[];

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;

export function gradientToCss(gradient: Gradient): string {
  if (gradient.length === 0) return 'none';
  return gradient
    .map(layer => {
      const stops = layer.stops.map(s => `${s.color} ${pct(s.at)}`).join(', ');
      return layer.type === 'linear'
        ? `linear-gradient(${layer.angle}deg, ${stops})`
        : `radial-gradient(circle at ${pct(layer.x)} ${pct(layer.y)}, ${stops})`;
    })
    .join(', ');
}

/** Canvas offsets must lie in 0–1; stretch the line so out-of-range CSS stops still land where CSS puts them. */
function normalizeStops(stops: GradientStop[]) {
  const min = Math.min(0, ...stops.map(s => s.at));
  const max = Math.max(1, ...stops.map(s => s.at));
  const span = max - min || 1;
  return { min, max, stops: stops.map(s => ({ color: s.color, at: (s.at - min) / span })) };
}

export function createCanvasGradient(
  ctx: CanvasRenderingContext2D,
  layer: GradientLayer,
  x: number,
  y: number,
  w: number,
  h: number,
): CanvasGradient {
  const { min, max, stops } = normalizeStops(layer.stops);
  let g: CanvasGradient;

  if (layer.type === 'linear') {
    // CSS: 0deg points up, angles go clockwise; the gradient line is long enough to reach the corners.
    const rad = (layer.angle * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = -Math.cos(rad);
    const len = Math.abs(w * dx) + Math.abs(h * dy);
    const cx = x + w / 2;
    const cy = y + h / 2;
    const sx = cx - (dx * len) / 2;
    const sy = cy - (dy * len) / 2;
    g = ctx.createLinearGradient(sx + dx * len * min, sy + dy * len * min, sx + dx * len * max, sy + dy * len * max);
  } else {
    // CSS `circle at X Y` defaults to farthest-corner.
    const cx = x + layer.x * w;
    const cy = y + layer.y * h;
    const r = Math.max(
      Math.hypot(cx - x, cy - y),
      Math.hypot(x + w - cx, cy - y),
      Math.hypot(cx - x, y + h - cy),
      Math.hypot(x + w - cx, y + h - cy),
    );
    g = ctx.createRadialGradient(cx, cy, r * Math.max(0, min), cx, cy, r * max);
  }

  for (const s of stops) g.addColorStop(Math.min(1, Math.max(0, s.at)), s.color);
  return g;
}
