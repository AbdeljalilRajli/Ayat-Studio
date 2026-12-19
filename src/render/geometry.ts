/**
 * Islamic star patterns, built the way the craftsmen built them: Hankin's
 * "polygons in contact" method. Take a tiling of regular polygons, cast two rays
 * from the midpoint of every edge at a fixed contact angle, and stop each ray where
 * it meets its partner. Because every ray crosses its edge at the same angle on both
 * sides, the lines run unbroken from tile to tile, and stars form at the centres.
 *
 * Everything here is pure geometry in layout units, so patterns tessellate exactly
 * and stay sharp at any export size.
 */

export type Pt = [number, number];
/** An open polyline: midpoint, meeting point, next midpoint. */
export type Strand = [Pt, Pt, Pt];

export type TilingId = 'square' | 'hex' | 'trihex' | 'octagon' | 'dodecagon';

export interface Rect { x0: number; y0: number; x1: number; y1: number }

const TAU = Math.PI * 2;

function regular(cx: number, cy: number, n: number, circumradius: number, startAngle: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = startAngle + (i * TAU) / n;
    pts.push([cx + circumradius * Math.cos(t), cy + circumradius * Math.sin(t)]);
  }
  return pts;
}

/** Regular-polygon tilings with edge length `a`, covering `r` (with a margin). */
export function tile(tiling: TilingId, a: number, r: Rect): Pt[][] {
  const polys: Pt[][] = [];
  const m = a * 6;
  const x0 = r.x0 - m, y0 = r.y0 - m, x1 = r.x1 + m, y1 = r.y1 + m;
  const deg = Math.PI / 180;

  if (tiling === 'square') {
    for (let x = Math.floor(x0 / a) * a; x < x1; x += a)
      for (let y = Math.floor(y0 / a) * a; y < y1; y += a)
        polys.push([[x, y], [x + a, y], [x + a, y + a], [x, y + a]]);
  }

  if (tiling === 'hex') {
    // Flat-topped hexagons.
    const dx = 1.5 * a, dy = Math.sqrt(3) * a;
    for (let i = Math.floor(x0 / dx); i * dx < x1; i++)
      for (let j = Math.floor(y0 / dy) - 1; j * dy < y1; j++)
        polys.push(regular(i * dx, (j + (i & 1 ? 0.5 : 0)) * dy, 6, a, 0));
  }

  if (tiling === 'trihex') {
    // Hexagons on a triangular lattice of spacing 2a; triangles fill the gaps.
    const s = 2 * a, h = Math.sqrt(3) * a;
    const c = (i: number, j: number): Pt => [i * s + j * a, j * h];
    const mid = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const jMin = Math.floor(y0 / h) - 1, jMax = Math.ceil(y1 / h) + 1;
    for (let j = jMin; j <= jMax; j++) {
      const iMin = Math.floor((x0 - j * a) / s) - 1, iMax = Math.ceil((x1 - j * a) / s) + 1;
      for (let i = iMin; i <= iMax; i++) {
        const [cx, cy] = c(i, j);
        polys.push(regular(cx, cy, 6, a, 0));
        const A = c(i, j), B = c(i + 1, j), C = c(i, j + 1), D = c(i + 1, j - 1);
        polys.push([mid(A, B), mid(B, C), mid(C, A)]);
        polys.push([mid(A, D), mid(D, B), mid(B, A)]);
      }
    }
  }

  if (tiling === 'octagon') {
    // 4.8.8: octagons on a square lattice, small squares in the gaps.
    const s = a * (1 + Math.SQRT2);
    const R8 = a / (2 * Math.sin(Math.PI / 8));
    const R4 = a / Math.SQRT2;
    for (let x = Math.floor(x0 / s) * s; x < x1; x += s)
      for (let y = Math.floor(y0 / s) * s; y < y1; y += s) {
        polys.push(regular(x, y, 8, R8, 22.5 * deg));
        polys.push(regular(x + s / 2, y + s / 2, 4, R4, 0));
      }
  }

  if (tiling === 'dodecagon') {
    // 4.6.12: dodecagons on a triangular lattice, squares between neighbours, hexagons in the gaps.
    const d = a * (3 + Math.sqrt(3));
    const R12 = a / (2 * Math.sin(Math.PI / 12));
    const R4 = a / Math.SQRT2;
    const c = (i: number, j: number): Pt => [i * d + j * d / 2, j * d * Math.sqrt(3) / 2];
    const jMin = Math.floor(y0 / (d * 0.866)) - 1, jMax = Math.ceil(y1 / (d * 0.866)) + 1;
    for (let j = jMin; j <= jMax; j++) {
      const iMin = Math.floor((x0 - j * d / 2) / d) - 1, iMax = Math.ceil((x1 - j * d / 2) / d) + 1;
      for (let i = iMin; i <= iMax; i++) {
        const A = c(i, j);
        polys.push(regular(A[0], A[1], 12, R12, 15 * deg));
        // Three squares (to the E, NE-ish and SE-ish neighbours) and two hexagons per lattice point.
        for (const [di, dj] of [[1, 0], [0, 1], [-1, 1]]) {
          const B = c(i + di, j + dj);
          const phi = Math.atan2(B[1] - A[1], B[0] - A[0]);
          polys.push(regular((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 4, R4, phi + Math.PI / 4));
        }
        for (const [p, q] of [[c(i + 1, j), c(i, j + 1)], [c(i, j + 1), c(i - 1, j + 1)]]) {
          const g: Pt = [(A[0] + p[0] + q[0]) / 3, (A[1] + p[1] + q[1]) / 3];
          const phi = Math.atan2(A[1] - g[1], A[0] - g[0]);
          polys.push(regular(g[0], g[1], 6, a, phi + Math.PI / 6));
        }
      }
    }
  }

  return polys;
}

function intersect(p: Pt, d: Pt, q: Pt, e: Pt): Pt | null {
  const den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den;
  return [p[0] + d[0] * t, p[1] + d[1] * t];
}

/** Hankin's construction on one convex polygon: one strand per vertex. */
export function hankin(poly: Pt[], contactDeg: number): Strand[] {
  const n = poly.length;
  const cx = poly.reduce((s, p) => s + p[0], 0) / n;
  const cy = poly.reduce((s, p) => s + p[1], 0) / n;
  const th = (contactDeg * Math.PI) / 180;
  const edges = poly.map((p, i) => {
    const q = poly[(i + 1) % n];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const u: Pt = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    let nrm: Pt = [-u[1], u[0]];
    if ((cx - mid[0]) * nrm[0] + (cy - mid[1]) * nrm[1] < 0) nrm = [-nrm[0], -nrm[1]];
    return { u, mid, nrm };
  });
  const strands: Strand[] = [];
  for (let i = 0; i < n; i++) {
    const e1 = edges[i], e2 = edges[(i + 1) % n];
    // Ray from edge i leaning toward the shared vertex, and its mirror from edge i+1.
    const d1: Pt = [Math.cos(th) * e1.u[0] + Math.sin(th) * e1.nrm[0], Math.cos(th) * e1.u[1] + Math.sin(th) * e1.nrm[1]];
    const d2: Pt = [-Math.cos(th) * e2.u[0] + Math.sin(th) * e2.nrm[0], -Math.cos(th) * e2.u[1] + Math.sin(th) * e2.nrm[1]];
    // Collinear rays (e.g. a square grid at 45°) run straight from midpoint to midpoint.
    const p = intersect(e1.mid, d1, e2.mid, d2)
      ?? [(e1.mid[0] + e2.mid[0]) / 2, (e1.mid[1] + e2.mid[1]) / 2] as Pt;
    strands.push([e1.mid, p, e2.mid]);
  }
  return strands;
}

export interface StarPattern {
  tiling: TilingId;
  contact: number;
  /** Edge length of the tiling at scale 1, in layout units. */
  edge: number;
  /** Strapwork band width as a fraction of the edge; 0 draws plain lines. */
  band: number;
}

export function strands(p: StarPattern, edge: number, region: Rect): Strand[] {
  return tile(p.tiling, edge, region).flatMap(poly => hankin(poly, p.contact));
}

/**
 * Draw a star pattern in `color` over `region` (current transform, layout units).
 * Bands are drawn as strapwork: a wide stroke with its middle cut away, so every
 * line reads as a ribbon, the way it is carved in plaster or cut in zellige.
 */
export function drawStarPattern(
  ctx: CanvasRenderingContext2D, p: StarPattern, scale: number, region: Rect, color: string,
  /** Device pixels per unit, and the thinnest line in device pixels. Wallpapers pass no minimum,
   *  so every size draws the same geometry and the export matches the preview; small swatches pass 1. */
  k: number, minPx = 0,
) {
  const edge = p.edge * scale;
  const all = strands(p, edge, region);
  const path = new Path2D();
  for (const [a, b, c] of all) {
    path.moveTo(a[0], a[1]);
    path.lineTo(b[0], b[1]);
    path.lineTo(c[0], c[1]);
  }
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 6;
  ctx.lineCap = 'butt';
  const minLine = minPx / k;
  if (p.band > 0) {
    const band = Math.max(edge * p.band, minLine * 3);
    const outline = Math.max(band * 0.2, minLine);
    ctx.lineWidth = band;
    ctx.stroke(path);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = band - outline * 2;
    ctx.stroke(path);
  } else {
    ctx.lineWidth = Math.max(edge * 0.03, minLine);
    ctx.stroke(path);
  }
  ctx.restore();
}

/**
 * How far the tiling repeats along x, for a polygon edge `a`. Shifting a pattern by
 * exactly this much gives the same picture, which is what lets an animated pattern loop.
 */
export function tilePeriodX(tiling: TilingId, a: number): number {
  switch (tiling) {
    case 'square': return a;
    case 'hex': return 3 * a;
    case 'trihex': return 2 * a;
    case 'octagon': return a * (1 + Math.SQRT2);
    case 'dodecagon': return a * (3 + Math.sqrt(3));
  }
}
