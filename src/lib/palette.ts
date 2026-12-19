/*
 * Text colours taken from a photo. The photo is reduced to a handful of colour clusters;
 * each cluster's hue becomes a candidate, its lightness pushed until it reads clearly
 * against the photo as it will appear (after dimming), the way a designer would pull
 * a colour from the picture and then fix its contrast.
 */

type RGB = [number, number, number];

const lum = ([r, g, b]: RGB) => {
  const ch = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
};

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

function toHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function toRgb(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

const hex = (c: RGB) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

/** Pixels of the photo, shrunk to about 64 on the long side. */
async function samplePixels(src: string): Promise<RGB[]> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const scale = 64 / Math.max(img.naturalWidth, img.naturalHeight);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale));
  c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const px: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) px.push([data[i], data[i + 1], data[i + 2]]);
  return px;
}

/** k-means with a fixed spread-out start, so the same photo always gives the same colours. */
function clusters(px: RGB[], k: number) {
  const sorted = [...px].sort((a, b) => lum(a) - lum(b));
  let centres: RGB[] = Array.from({ length: k }, (_, i) => [...sorted[Math.floor(((i + 0.5) / k) * sorted.length)]] as RGB);
  let counts = new Array(k).fill(0);
  for (let iter = 0; iter < 10; iter++) {
    const sums = centres.map(() => [0, 0, 0]);
    counts = new Array(k).fill(0);
    for (const p of px) {
      let best = 0, bestD = Infinity;
      centres.forEach((c, i) => {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      });
      sums[best][0] += p[0]; sums[best][1] += p[1]; sums[best][2] += p[2];
      counts[best]++;
    }
    centres = centres.map((c, i) => (counts[i] ? [sums[i][0] / counts[i], sums[i][1] / counts[i], sums[i][2] / counts[i]] : c));
  }
  return centres.map((c, i) => ({ colour: c, share: counts[i] / px.length }));
}

/**
 * Up to five text colours that come from the photo and read clearly on it.
 * `dim` is the 0–1 black layer the wallpaper puts over the photo.
 */
export async function photoTextColours(src: string, dim: number): Promise<string[]> {
  const px = await samplePixels(src);
  // The text sits over the middle of the picture, so judge contrast against the centre.
  const avg = px.reduce<RGB>((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]).map(v => (v / px.length) * (1 - dim)) as RGB;
  const bg = lum(avg);
  const light = bg < 0.18;

  const found: { colour: string; hue: number; score: number }[] = [];
  for (const { colour, share } of clusters(px, 7)) {
    const [h, s0] = toHsl(colour);
    // Keep the photo's hue but give it enough colour to read as chosen, not as grey.
    const s = s0 < 0.08 ? s0 : Math.min(0.75, Math.max(0.3, s0 * 1.15));
    // Push lightness away from the background until the contrast is comfortable.
    let l = light ? 0.62 : 0.32;
    for (let i = 0; i < 30 && contrast(lum(toRgb(h, s, l)), bg) < 4.8; i++) l += light ? 0.012 : -0.012;
    l = Math.max(0.08, Math.min(0.95, l));
    const rgb = toRgb(h, s, l);
    if (contrast(lum(rgb), bg) < 3.5) continue;
    // Prefer colours with a clear hue that the photo has plenty of.
    found.push({ colour: hex(rgb), hue: h, score: share * (0.3 + s0) });
  }

  // One swatch per hue family.
  const picked: typeof found = [];
  for (const f of found.sort((a, b) => b.score - a.score)) {
    if (picked.every(p => Math.min(Math.abs(p.hue - f.hue), 360 - Math.abs(p.hue - f.hue)) > 24)) picked.push(f);
  }
  const colours = picked.slice(0, 4).map(p => p.colour);
  // Always offer a soft neutral that suits the photo: paper on dark pictures, ink on light ones.
  colours.push(light ? '#f4efe6' : '#1c1a18');
  return colours;
}
