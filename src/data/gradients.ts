import { gradientToCss, type Gradient } from '../render/gradient';

export interface GradientPreset {
  id: string;
  name: string;
  layers: Gradient;
  /** CSS equivalent, for swatches in the UI. */
  css: string;
}

const preset = (id: string, name: string, layers: Gradient): GradientPreset => ({
  id,
  name,
  layers,
  css: gradientToCss(layers),
});

export const gradients: GradientPreset[] = [
  preset('none', 'No Gradient', []),
  preset('emerald-night', 'Emerald Night', [
    { type: 'linear', angle: 135, stops: [{ color: '#052e2b', at: 0 }, { color: '#064e3b', at: 0.45 }, { color: '#0f172a', at: 1 }] },
  ]),
  preset('midnight-oasis', 'Midnight Oasis', [
    { type: 'radial', x: 0.2, y: 0.1, stops: [{ color: 'rgba(212,175,55,0.18)', at: 0 }, { color: 'rgba(212,175,55,0)', at: 0.4 }] },
    { type: 'linear', angle: 135, stops: [{ color: '#0b1220', at: 0 }, { color: '#064e3b', at: 0.55 }, { color: '#061a1a', at: 1 }] },
  ]),
  preset('golden-hour', 'Golden Hour', [
    { type: 'linear', angle: 135, stops: [{ color: '#0f172a', at: 0 }, { color: '#064e3b', at: 0.45 }, { color: '#d4af37', at: 1.4 }] },
  ]),
  preset('mosaic-dusk', 'Mosaic Dusk', [
    { type: 'linear', angle: 135, stops: [{ color: '#0f172a', at: 0 }, { color: '#1e293b', at: 0.35 }, { color: '#064e3b', at: 0.7 }, { color: '#0b1220', at: 1 }] },
  ]),
  preset('desert-slate', 'Desert Slate', [
    { type: 'linear', angle: 135, stops: [{ color: '#111827', at: 0 }, { color: '#1e293b', at: 0.45 }, { color: '#713f12', at: 1.1 }] },
  ]),
  preset('teal-minbar', 'Teal Minbar', [
    { type: 'radial', x: 0.8, y: 0, stops: [{ color: 'rgba(16,185,129,0.28)', at: 0 }, { color: 'rgba(16,185,129,0)', at: 0.55 }] },
    { type: 'linear', angle: 135, stops: [{ color: '#0b1220', at: 0 }, { color: '#134e4a', at: 0.55 }, { color: '#064e3b', at: 1 }] },
  ]),
];
