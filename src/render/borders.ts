/**
 * Frames, drawn in layout units. Every size is a multiple of `s` (short edge / 540),
 * so a frame keeps its proportions on any format and in the small panel thumbnails.
 *
 * The arches use their real constructions: a two-centred pointed arch for the mihrab,
 * a horseshoe arch inside its rectangular alfiz for Córdoba, and a pointed arch with
 * scalloped lobes for the polylobed arch.
 */
import { drawStarPattern, type StarPattern } from './geometry';

type Ctx = CanvasRenderingContext2D;
type P = [number, number];

export interface FrameOptions {
  /** Multiplies stroke widths, for small thumbnails. */
  weight?: number;
}

/** Where text may go inside a frame, as insets in layout units. */
export interface SafeArea { side: number; top: number; bottom: number }

const KHATAM: StarPattern = { tiling: 'octagon', contact: 67.5, edge: 30, band: 0.18 };

// ---------------------------------------------------------------- helpers

/** Draw on a separate layer and composite it, so strapwork can cut its bands without erasing the wallpaper. */
function withLayer(ctx: Ctx, alpha: number, draw: (l: Ctx) => void) {
  const c = document.createElement('canvas');
  c.width = ctx.canvas.width;
  c.height = ctx.canvas.height;
  const l = c.getContext('2d');
  if (!l) return;
  l.setTransform(ctx.getTransform());
  draw(l);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}

/** An eight-pointed star polygon. */
function star8(cx: number, cy: number, r: number, inner = 0.62, rot = 0): Path2D {
  const p = new Path2D();
  for (let i = 0; i < 16; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 8;
    const rr = i % 2 ? r * inner : r;
    const x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
    if (i) p.lineTo(x, y); else p.moveTo(x, y);
  }
  p.closePath();
  return p;
}

function rect(x: number, y: number, w: number, h: number): Path2D {
  const p = new Path2D();
  p.rect(x, y, w, h);
  return p;
}

/** One circular arc of the left half of an arch; the last one runs on to the axis. */
interface ArcSeg { x: number; y: number; r: number; a0: number; a1?: number }

interface Arch { cx: number; ys: number; segs: ArcSeg[] }

/**
 * A pointed arch of span `w` and rise `h`, springing at `ys`.
 * Tall arches are two-centred. Low ones, which a two-centred arch cannot make without
 * bulging, are four-centred like a Persian iwan: a tight curve at each haunch and a
 * long flat curve up to the point, meeting with a smooth tangent.
 */
function pointedArch(cx: number, ys: number, w: number, h: number): Arch {
  if (h >= w * 0.55) {
    const e = (h * h - (w * w) / 4) / w; // centre offset from the axis
    return { cx, ys, segs: [{ x: cx + e, y: ys, r: w / 2 + e, a0: Math.PI }] };
  }
  const x0 = cx - w / 2;
  const r1 = h * 0.62;
  const phi = (52 * Math.PI) / 180;
  const c1: P = [x0 + r1, ys];
  const u: P = [Math.cos(Math.PI + phi), Math.sin(Math.PI + phi)];
  const J: P = [c1[0] + r1 * u[0], c1[1] + r1 * u[1]];
  const A: P = [cx, ys - h];
  const jx = J[0] - A[0], jy = J[1] - A[1];
  // Second centre on the line through c1 and J, at the distance that reaches the apex.
  const r2 = (jx * jx + jy * jy) / (2 * (u[0] * jx + u[1] * jy));
  const c2: P = [J[0] - r2 * u[0], J[1] - r2 * u[1]];
  return {
    cx, ys,
    segs: [
      { x: c1[0], y: c1[1], r: r1, a0: Math.PI, a1: Math.PI + phi },
      { x: c2[0], y: c2[1], r: r2, a0: Math.PI + phi },
    ],
  };
}

/** The left half's arcs offset inward by d, each with its end angle resolved. */
function leftArcs(a: Arch, d: number) {
  return a.segs.map(sg => {
    const r = sg.r - d;
    const a1 = sg.a1 ?? Math.PI * 2 - Math.acos(Math.max(-1, Math.min(1, (a.cx - sg.x) / r)));
    return { x: sg.x, y: sg.y, r, a0: sg.a0, a1 };
  });
}

/** Path of an arch offset inward by d: left arcs, apex, right arcs (spring to spring). */
function archPath(a: Arch, d: number, path: Path2D = new Path2D(), move = true) {
  const arcs = leftArcs(a, d);
  const first = arcs[0];
  if (move) path.moveTo(first.x + first.r * Math.cos(first.a0), first.y + first.r * Math.sin(first.a0));
  for (const g of arcs) path.arc(g.x, g.y, g.r, g.a0, g.a1, false);
  // Right half: mirror each arc in the axis and walk back down.
  for (let i = arcs.length - 1; i >= 0; i--) {
    const g = arcs[i];
    path.arc(2 * a.cx - g.x, g.y, g.r, 3 * Math.PI - g.a1, 3 * Math.PI - g.a0, false);
  }
  return path;
}

/** Point on an offset arch at parameter t along its length (0 spring, 1 apex), on the left (1) or right (-1). */
function archPoint(a: Arch, d: number, t: number, side: 1 | -1): P {
  const arcs = leftArcs(a, d);
  const total = arcs.reduce((sum, g) => sum + g.r * (g.a1 - g.a0), 0);
  let left = t * total;
  for (const g of arcs) {
    const len = g.r * (g.a1 - g.a0);
    if (left <= len || g === arcs[arcs.length - 1]) {
      const ang = g.a0 + Math.min(left, len) / g.r;
      const x = g.x + g.r * Math.cos(ang), y = g.y + g.r * Math.sin(ang);
      return side === 1 ? [x, y] : [2 * a.cx - x, y];
    }
    left -= len;
  }
  return [a.cx, a.ys];
}

/** Length of the arch's left half, for spacing ornaments along it. */
function archLength(a: Arch, d: number) {
  return leftArcs(a, d).reduce((sum, g) => sum + g.r * (g.a1 - g.a0), 0);
}

/** A circular arc from p1 to p2 that passes through the side `bulge` points to. */
function arcThrough(path: Path2D, p1: P, p2: P, bulge: P) {
  // Circle through three points.
  const [ax, ay] = p1, [bx, by] = bulge, [cx, cy] = p2;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-9) { path.lineTo(cx, cy); return; }
  const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
  const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
  const r = Math.hypot(ax - ux, ay - uy);
  const a1 = Math.atan2(ay - uy, ax - ux), a2 = Math.atan2(cy - uy, cx - ux), am = Math.atan2(by - uy, bx - ux);
  const norm = (x: number) => ((x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  // Clockwise (increasing angle) if the bulge lies on the way from a1 to a2.
  const cw = norm(am - a1) < norm(a2 - a1);
  path.arc(ux, uy, r, a1, a2, !cw);
}

// ---------------------------------------------------------------- layout of the arch frames

function archLayout(W: number, H: number, s: number) {
  const I = 32 * s;
  const x0 = I + 14 * s, x1 = W - I - 14 * s;
  const yt = I + 14 * s, yb = H - I - 14 * s;
  const w = x1 - x0;
  // A rise above half the span makes the arch visibly pointed; low formats cap it by height.
  const h = Math.min(w * 0.68, (yb - yt) * 0.36);
  // A little space above the point, where the crown star sits.
  const gap = 14 * s;
  // Keep the arch's rise at least about a third of its span; on wide formats the arch
  // becomes a niche in a tiled wall instead of a flattened curve across the screen.
  const aw = Math.min(w, h / 0.32);
  const cx = W / 2;
  return { I, x0, x1, yt, yb, w, h, gap, ys: yt + gap + h, cx, aw, ax0: cx - aw / 2, ax1: cx + aw / 2 };
}

function horseshoeLayout(W: number, H: number, s: number) {
  const L = archLayout(W, H, s);
  const m = 12 * s;
  // Horseshoe arches stay close to round; on wide formats the arch sits in a tiled wall.
  const ryMax = (L.yb - L.yt) * (L.w > L.yb - L.yt ? 0.42 : 0.3);
  const rx = Math.min(L.w / 2 - m, ryMax * 1.5);
  const ry = Math.min(rx, ryMax);
  const cy = L.yt + m + ry;
  const beta = (18 * Math.PI) / 180; // how far the arc turns in below its centre
  const jx = rx * Math.cos(beta);
  const jy = cy + ry * Math.sin(beta);
  return { ...L, m, rx, ry, cy, beta, jx, jy };
}

export function frameSafeArea(type: string, W: number, H: number): SafeArea {
  const s = Math.min(W, H) / 540;
  switch (frameAlias(type)) {
    case 'none': return { side: 40, top: 40, bottom: 40 };
    case 'band': return { side: 84 * s, top: 92 * s, bottom: 92 * s };
    case 'mihrab':
    case 'lobed': {
      const L = archLayout(W, H, s);
      return { side: Math.max(68 * s, L.ax0 + 22 * s), top: L.ys - L.h * 0.12, bottom: 76 * s };
    }
    case 'horseshoe': {
      const L = horseshoeLayout(W, H, s);
      return { side: W / 2 - L.jx + 16 * s, top: L.cy - L.ry * 0.3, bottom: 76 * s };
    }
    default: return { side: 64 * s, top: 72 * s, bottom: 72 * s };
  }
}

/** Ids from earlier versions, so saved designs keep a frame. */
const legacy: Record<string, string> = {
  simple: 'rule', 'ornate-corners': 'corners', geometric: 'corners', mosque: 'mihrab', 'mihrab-frame': 'mihrab',
  andalusian: 'horseshoe', moroccan: 'band', 'islamic-lattice': 'band', 'safavid-stars': 'medallion',
  'crescent-chain': 'medallion', default: 'rule',
};
export function frameAlias(id: string) {
  return legacy[id] ?? id;
}

// ---------------------------------------------------------------- drawing

export function drawBorder(ctx: Ctx, type: string, color: string, W: number, H: number, opts: FrameOptions = {}) {
  const id = frameAlias(type);
  if (id === 'none') return;
  const s = Math.min(W, H) / 540;
  const wt = opts.weight ?? 1;
  const main = 2 * s * wt;
  const fine = 1 * s * wt;
  const I = 32 * s;
  const k = ctx.getTransform().a;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineJoin = 'miter';

  const stroke = (p: Path2D, lw: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.stroke(p);
  };
  const fill = (p: Path2D, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.fill(p);
  };
  /** Strapwork clipped to a region, on its own layer. */
  const lattice = (clip: Path2D, edge: number, alpha: number) =>
    withLayer(ctx, alpha, l => {
      l.clip(clip, 'evenodd');
      drawStarPattern(l, KHATAM, edge / KHATAM.edge, { x0: 0, y0: 0, x1: W, y1: H }, color, k, wt > 1 ? 1 : 0);
    });

  switch (id) {
    case 'rule': {
      stroke(rect(I, I, W - 2 * I, H - 2 * I), main * 0.75, 0.85);
      break;
    }

    case 'double': {
      stroke(rect(I, I, W - 2 * I, H - 2 * I), main, 0.9);
      const d = 8 * s;
      stroke(rect(I + d, I + d, W - 2 * (I + d), H - 2 * (I + d)), fine, 0.6);
      for (const [x, y] of [[I, I], [W - I, I], [I, H - I], [W - I, H - I]] as P[]) {
        const cx = x + (x < W / 2 ? d / 2 : -d / 2), cy = y + (y < H / 2 ? d / 2 : -d / 2);
        fill(star8(cx, cy, 9 * s), 0.95);
      }
      break;
    }

    case 'corners': {
      const r = 15 * s;
      const len = 64 * s;
      const gap = r + 5 * s;
      const pts: P[] = [[I, I], [W - I, I], [W - I, H - I], [I, H - I]];
      // Hairline sides, broken around each corner star.
      const side = new Path2D();
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % 4];
        const ux = Math.sign(bx - ax), uy = Math.sign(by - ay);
        side.moveTo(ax + ux * gap, ay + uy * gap);
        side.lineTo(bx - ux * gap, by - uy * gap);
      }
      stroke(side, fine, 0.5);
      // Heavier double strokes running out of each corner.
      const arms = new Path2D();
      for (const [x, y] of pts) {
        const sx = x < W / 2 ? 1 : -1, sy = y < H / 2 ? 1 : -1;
        for (const o of [0, 5 * s]) {
          arms.moveTo(x + sx * gap, y + sy * o);
          arms.lineTo(x + sx * (gap + len - o * 2), y + sy * o);
          arms.moveTo(x + sx * o, y + sy * gap);
          arms.lineTo(x + sx * o, y + sy * (gap + len - o * 2));
        }
        stroke(star8(x, y, r, 0.6, Math.PI / 8), main, 0.95);
        stroke(star8(x, y, r * 0.55, 0.6, Math.PI / 8), fine, 0.7);
      }
      stroke(arms, fine * 1.2, 0.85);
      break;
    }

    case 'medallion': {
      const d = 7 * s;
      const R = 26 * s;
      const cx = W / 2;
      const gap = R + 8 * s;
      // Double rule, open at the top and bottom centre for the medallions.
      for (const [inset, lw, alpha] of [[I, main, 0.9], [I + d, fine, 0.6]] as const) {
        const p = new Path2D();
        const l = inset, r = W - inset, t = inset, b = H - inset;
        p.moveTo(cx - gap, t); p.lineTo(l, t); p.lineTo(l, b); p.lineTo(cx - gap, b);
        p.moveTo(cx + gap, t); p.lineTo(r, t); p.lineTo(r, b); p.lineTo(cx + gap, b);
        stroke(p, lw, alpha);
      }
      for (const y of [I + d / 2, H - I - d / 2]) {
        stroke(star8(cx, y, R, 0.68), main, 0.95);
        stroke(star8(cx, y, R * 0.78, 0.68, Math.PI / 8), fine, 0.7);
        const ring = new Path2D();
        ring.arc(cx, y, R * 0.32, 0, Math.PI * 2);
        stroke(ring, fine, 0.85);
        fill(star8(cx, y, R * 0.16), 0.95);
      }
      // Quarter rosettes in the corners.
      for (const [x, y] of [[I + d, I + d], [W - I - d, I + d], [I + d, H - I - d], [W - I - d, H - I - d]] as P[]) {
        const sx = x < W / 2 ? 1 : -1, sy = y < H / 2 ? 1 : -1;
        const q = new Path2D();
        const rr = 18 * s;
        q.moveTo(x + sx * rr, y);
        q.quadraticCurveTo(x + sx * rr, y + sy * rr, x, y + sy * rr);
        stroke(q, fine, 0.8);
        fill(star8(x + sx * 7 * s, y + sy * 7 * s, 5 * s), 0.9);
      }
      break;
    }

    case 'band': {
      const bw = 22 * s;
      const outer = rect(I, I, W - 2 * I, H - 2 * I);
      const inner = rect(I + bw, I + bw, W - 2 * (I + bw), H - 2 * (I + bw));
      const corners: P[] = [[I, I], [W - I - bw, I], [I, H - I - bw], [W - I - bw, H - I - bw]];
      const region = new Path2D();
      region.addPath(outer);
      region.addPath(inner);
      for (const [x, y] of corners) region.rect(x, y, bw, bw);
      lattice(region, 8 * s, 0.75);
      stroke(outer, main, 0.95);
      stroke(inner, main, 0.95);
      stroke(rect(I - 6 * s, I - 6 * s, W - 2 * (I - 6 * s), H - 2 * (I - 6 * s)), fine, 0.45);
      for (const [x, y] of corners) {
        stroke(rect(x, y, bw, bw), fine, 0.9);
        stroke(star8(x + bw / 2, y + bw / 2, bw * 0.42, 0.55), fine * 1.2, 0.95);
      }
      break;
    }

    case 'mihrab':
    case 'lobed': {
      const L = archLayout(W, H, s);
      const arch = pointedArch(L.cx, L.ys, L.aw, L.h);
      // Everything in the panel outside the opening (spandrels, and walls on wide formats) is strapwork.
      const wall = new Path2D();
      wall.rect(L.x0, L.yt, L.w, L.yb - L.yt);
      const opening = archPath(arch, 0);
      opening.lineTo(L.ax1, L.yb);
      opening.lineTo(L.ax0, L.yb);
      opening.closePath();
      wall.addPath(opening);
      // Spandrels alone carry more pattern; a whole wall of it stays quieter.
      lattice(wall, 9 * s, L.aw < L.w ? 0.38 : 0.55);

      stroke(rect(I, I, W - 2 * I, H - 2 * I), fine, 0.45);
      stroke(rect(L.x0, L.yt, L.w, L.yb - L.yt), main, 0.95);
      const outline = archPath(arch, 0);
      if (L.aw < L.w) {
        outline.lineTo(L.ax1, L.yb);
        outline.moveTo(L.ax0, L.ys);
        outline.lineTo(L.ax0, L.yb);
      }
      stroke(outline, main, 0.95);

      const d = 9 * s;
      if (id === 'mihrab') {
        const inner = new Path2D();
        inner.moveTo(L.ax0 + d, L.yb - d);
        inner.lineTo(L.ax0 + d, L.ys);
        archPath(arch, d, inner, false);
        inner.lineTo(L.ax1 - d, L.yb - d);
        inner.closePath();
        stroke(inner, fine, 0.75);
      } else {
        // Polylobed intrados: cusps on an inner arch, lobes bulging back toward the outer one.
        const cusp = 22 * s, crown = 7 * s;
        const n = Math.max(3, Math.round(archLength(arch, cusp) / (56 * s)));
        const lobes = new Path2D();
        lobes.moveTo(L.ax0 + d, L.yb - d);
        lobes.lineTo(L.ax0 + d, L.ys);
        const pts: P[] = [];
        for (let i = 0; i <= n; i++) pts.push(archPoint(arch, cusp, i / n, 1));
        for (let i = n - 1; i >= 0; i--) pts.push(archPoint(arch, cusp, i / n, -1));
        lobes.lineTo(pts[0][0], pts[0][1]);
        for (let i = 0; i < pts.length - 1; i++) {
          const side = i < n ? 1 : -1;
          const t = (side === 1 ? i + 0.5 : pts.length - 1.5 - i) / n;
          arcThrough(lobes, pts[i], pts[i + 1], archPoint(arch, crown, Math.min(1, t), side));
        }
        lobes.lineTo(L.ax1 - d, L.ys);
        lobes.lineTo(L.ax1 - d, L.yb - d);
        lobes.closePath();
        stroke(lobes, fine * 1.2, 0.85);
      }
      // A small star at the crown.
      fill(star8(L.cx, L.yt + L.gap / 2, 6 * s), 0.9);
      break;
    }

    case 'horseshoe': {
      const L = horseshoeLayout(W, H, s);
      const start = Math.PI - L.beta, end = Math.PI * 2 + L.beta;
      // Strapwork everywhere in the panel outside the doorway.
      const wall = new Path2D();
      wall.rect(L.x0, L.yt, L.w, L.yb - L.yt);
      const opening = new Path2D();
      opening.ellipse(L.cx, L.cy, L.rx, L.ry, 0, start, end);
      opening.lineTo(L.cx + L.jx, L.yb);
      opening.lineTo(L.cx - L.jx, L.yb);
      opening.closePath();
      wall.addPath(opening);
      lattice(wall, 9 * s, 0.42);

      stroke(rect(I, I, W - 2 * I, H - 2 * I), fine, 0.45);
      stroke(rect(L.x0, L.yt, L.w, L.yb - L.yt), main, 0.95);
      // Alfiz: the rectangle framing the arch, down to the imposts.
      const ax = L.rx + L.m;
      const alfiz = new Path2D();
      alfiz.moveTo(L.cx - ax, L.jy);
      alfiz.lineTo(L.cx - ax, L.cy - L.ry - L.m);
      alfiz.lineTo(L.cx + ax, L.cy - L.ry - L.m);
      alfiz.lineTo(L.cx + ax, L.jy);
      stroke(alfiz, fine * 1.4, 0.9);

      // Arch with voussoirs: radial joints between the outer and inner arcs.
      const band = 16 * s;
      const archOuter = new Path2D();
      archOuter.ellipse(L.cx, L.cy, L.rx, L.ry, 0, start, end);
      stroke(archOuter, main, 0.95);
      const archInner = new Path2D();
      archInner.ellipse(L.cx, L.cy, L.rx - band, L.ry - band, 0, start, end);
      stroke(archInner, fine, 0.8);
      const joints = new Path2D();
      const count = 19;
      for (let i = 0; i <= count; i++) {
        const a = start + ((end - start) * i) / count;
        joints.moveTo(L.cx + L.rx * Math.cos(a), L.cy + L.ry * Math.sin(a));
        joints.lineTo(L.cx + (L.rx - band) * Math.cos(a), L.cy + (L.ry - band) * Math.sin(a));
      }
      stroke(joints, fine, 0.7);

      // Jambs from the arch down to the base.
      const jambs = new Path2D();
      for (const sx of [-1, 1]) {
        jambs.moveTo(L.cx + sx * L.jx, L.jy);
        jambs.lineTo(L.cx + sx * L.jx, L.yb);
        jambs.moveTo(L.cx + sx * (L.jx - band * Math.cos(L.beta)), L.cy + (L.ry - band) * Math.sin(L.beta));
        jambs.lineTo(L.cx + sx * (L.jx - band * Math.cos(L.beta)), L.yb);
      }
      stroke(jambs, main * 0.8, 0.9);
      // Imposts: the small blocks where the arch springs.
      for (const sx of [-1, 1]) {
        const x = L.cx + sx * L.jx;
        fill(rect(x - (sx > 0 ? band : 0) - 2 * s, L.jy - 3 * s, band + 4 * s, 6 * s), 0.9);
      }
      break;
    }
  }
  ctx.restore();
}
