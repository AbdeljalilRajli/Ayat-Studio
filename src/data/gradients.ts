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
  // The sky before sunrise: night still at the top, first light along the horizon.
  preset('fajr', 'Fajr', [
    { type: 'radial', x: 0.5, y: 1.05, stops: [{ color: 'rgba(255,196,140,0.55)', at: 0 }, { color: 'rgba(255,196,140,0)', at: 0.6 }] },
    { type: 'linear', angle: 180, stops: [{ color: '#141833', at: 0 }, { color: '#3b2f55', at: 0.45 }, { color: '#9a5d6c', at: 0.8 }, { color: '#d99474', at: 1 }] },
  ]),
  // Just after sunset: rose fading into violet.
  preset('maghrib', 'Maghrib', [
    { type: 'linear', angle: 180, stops: [{ color: '#2a1838', at: 0 }, { color: '#5c2d4f', at: 0.5 }, { color: '#a24f52', at: 0.85 }, { color: '#c8704f', at: 1 }] },
  ]),
  // A clear night with a moon glow in the upper corner.
  preset('night-sky', 'Night Sky', [
    { type: 'radial', x: 0.78, y: 0.1, stops: [{ color: 'rgba(214,226,255,0.22)', at: 0 }, { color: 'rgba(214,226,255,0)', at: 0.38 }] },
    { type: 'linear', angle: 180, stops: [{ color: '#070b1a', at: 0 }, { color: '#111a35', at: 0.6 }, { color: '#0a0f22', at: 1 }] },
  ]),
];
