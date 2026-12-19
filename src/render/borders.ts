/**
 * Decorative frames, drawn in layout units (short edge = 540).
 * Each stroke sits inside its box like a CSS border, so line widths never spill outward.
 */

type Ctx = CanvasRenderingContext2D;

const INSET = 32;

function box(ctx: Ctx, inset: number, lw: number, alpha: number, W: number, H: number) {
  ctx.globalAlpha = alpha;
  ctx.lineWidth = lw;
  ctx.strokeRect(inset + lw / 2, inset + lw / 2, W - inset * 2 - lw, H - inset * 2 - lw);
}

/** An L-shaped bracket whose outer corner is at (x, y); sx/sy point into the frame. */
function bracket(ctx: Ctx, x: number, y: number, size: number, lw: number, sx: number, sy: number) {
  const h = lw / 2;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x + sx * h, y + sy * size);
  ctx.lineTo(x + sx * h, y + sy * h);
  ctx.lineTo(x + sx * size, y + sy * h);
  ctx.stroke();
}

/** An eight-pointed star made of two overlapping squares, centred on (cx, cy). */
function star(ctx: Ctx, cx: number, cy: number, size: number, lw: number) {
  const s = size - lw;
  ctx.lineWidth = lw;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.restore();
}

function diamond(ctx: Ctx, cx: number, cy: number, size: number, lw: number) {
  const s = size - lw;
  ctx.lineWidth = lw;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.restore();
}

function triangle(ctx: Ctx, ax: number, ay: number, bx: number, by: number, cx: number, cy: number) {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();
}

/** An arch open at the bottom: straight sides, elliptical top. (cx, top) is the outer apex. */
function arch(ctx: Ctx, cx: number, top: number, width: number, height: number, rx: number, ry: number, lw: number) {
  const h = lw / 2;
  const left = cx - width / 2 + h;
  const right = cx + width / 2 - h;
  const bottom = top + height;
  const shoulder = top + ry;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, shoulder);
  ctx.ellipse(cx, shoulder, rx - h, ry - h, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(right, bottom);
  ctx.stroke();
}

export function drawBorder(ctx: Ctx, type: string, color: string, W: number, H: number) {
  if (type === 'none') return;

  const I = INSET;
  const cx = W / 2;
  const cy = H / 2;
  const L = I;
  const R = W - I;
  const T = I;
  const B = H - I;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';

  switch (type) {
    case 'simple':
      box(ctx, I, 1, 0.6, W, H);
      break;

    case 'double':
      box(ctx, I, 2, 0.6, W, H);
      box(ctx, I + 4, 1, 0.4, W, H);
      break;

    case 'ornate-corners':
      box(ctx, I, 2, 0.6, W, H);
      ctx.globalAlpha = 0.8;
      bracket(ctx, L - 12, T - 12, 32, 3, 1, 1);
      bracket(ctx, R + 12, T - 12, 32, 3, -1, 1);
      bracket(ctx, L - 12, B + 12, 32, 3, 1, -1);
      bracket(ctx, R + 12, B + 12, 32, 3, -1, -1);
      break;

    case 'geometric':
      box(ctx, I, 2, 0.5, W, H);
      ctx.globalAlpha = 0.7;
      triangle(ctx, cx, T - 8, cx - 8, T, cx + 8, T);
      triangle(ctx, cx, B + 8, cx - 8, B, cx + 8, B);
      triangle(ctx, L - 8, cy, L, cy - 8, L, cy + 8);
      triangle(ctx, R + 8, cy, R, cy - 8, R, cy + 8);
      break;

    case 'mosque':
      box(ctx, I, 2, 0.6, W, H);
      ctx.globalAlpha = 0.7;
      arch(ctx, cx, T - 24, 128, 64, 64, 64, 3);
      break;

    case 'andalusian': {
      box(ctx, I, 2, 0.5, W, H);
      ctx.globalAlpha = 0.6;
      const span = R - L;
      for (const f of [0.25, 0.5, 0.75]) arch(ctx, L + span * f, T - 24, 64, 40, 32, 20, 2);
      ctx.globalAlpha = 0.7;
      bracket(ctx, L - 8, T - 8, 40, 3, 1, 1);
      bracket(ctx, R + 8, T - 8, 40, 3, -1, 1);
      bracket(ctx, L - 8, B + 8, 40, 3, 1, -1);
      bracket(ctx, R + 8, B + 8, 40, 3, -1, -1);
      break;
    }

    case 'moroccan':
      box(ctx, I, 3, 0.6, W, H);
      box(ctx, I + 8, 2, 0.4, W, H);
      ctx.globalAlpha = 0.8;
      for (const [x, y] of [[L, T], [R, T], [L, B], [R, B]]) diamond(ctx, x, y, 24, 2);
      ctx.globalAlpha = 0.7;
      triangle(ctx, L - 4, cy, L + 2, cy - 6, L + 2, cy + 6);
      triangle(ctx, R + 4, cy, R - 2, cy - 6, R - 2, cy + 6);
      break;

    case 'islamic-lattice':
      box(ctx, I, 2, 0.5, W, H);
      ctx.globalAlpha = 0.7;
      for (const [x, y] of [[L, T], [R, T], [L, B], [R, B]]) star(ctx, x, y, 32, 2);
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 24, T - 7); ctx.lineTo(cx + 24, T - 7);
      ctx.moveTo(cx - 24, B + 7); ctx.lineTo(cx + 24, B + 7);
      ctx.moveTo(L - 7, cy - 24); ctx.lineTo(L - 7, cy + 24);
      ctx.moveTo(R + 7, cy - 24); ctx.lineTo(R + 7, cy + 24);
      ctx.stroke();
      break;

    case 'mihrab-frame':
      box(ctx, I, 2, 0.55, W, H);
      box(ctx, I + 8, 1, 0.3, W, H);
      ctx.globalAlpha = 0.75;
      arch(ctx, cx, T - 24, 112, 56, 56, 56, 3);
      ctx.globalAlpha = 0.55;
      ctx.fillRect(L - 4, T + 32, 8, 80);
      ctx.fillRect(R - 4, T + 32, 8, 80);
      break;

    case 'safavid-stars':
      box(ctx, I, 3, 0.55, W, H);
      box(ctx, I + 12, 1, 0.28, W, H);
      ctx.globalAlpha = 0.75;
      for (const [x, y] of [[cx, T], [cx, B], [L, cy], [R, cy]]) star(ctx, x, y, 32, 2);
      break;

    case 'crescent-chain': {
      box(ctx, I, 2, 0.52, W, H);
      box(ctx, I + 8, 1, 0.28, W, H);
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 2;
      const ring = (x: number, y: number) => {
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.stroke();
      };
      ring(cx, T - 6); ring(cx + 4, T - 6);
      ring(cx, B + 6); ring(cx - 4, B + 6);
      ring(L - 6, cy); ring(L - 6, cy + 4);
      ring(R + 6, cy); ring(R + 6, cy - 4);
      break;
    }

    default:
      box(ctx, I, 2, 0.6, W, H);
  }

  ctx.restore();
}
