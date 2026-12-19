import { gradientToCss, type Gradient, type GradientStop } from '../render/gradient';

export interface TextGradientPreset {
  id: string;
  name: string;
  layers: Gradient;
  /** CSS equivalent, for swatches in the UI. */
  css: string;
}

const preset = (id: string, name: string, stops: GradientStop[]): TextGradientPreset => {
  const layers: Gradient = [{ type: 'linear', angle: 135, stops }];
  return { id, name, layers, css: gradientToCss(layers) };
};

const even = (...colors: string[]): GradientStop[] =>
  colors.map((color, i) => ({ color, at: i / (colors.length - 1) }));

export const textGradients: TextGradientPreset[] = [
  preset('gold', 'Gold', even('#b8860b', '#d4af37', '#ffd700', '#f0e68c', '#d4af37')),
  preset('silver', 'Silver', even('#9ca3af', '#d1d5db', '#f3f4f6', '#e5e7eb', '#9ca3af')),
  preset('rose-gold', 'Rose Gold', even('#b76e79', '#e0bfb8', '#ffdfd4', '#e0bfb8', '#b76e79')),
  preset('midnight', 'Midnight', even('#312e81', '#4f46e5', '#818cf8')),
  preset('dawn', 'Dawn', even('#f59e0b', '#ef4444', '#7c3aed')),
  preset('emerald', 'Emerald', even('#064e3b', '#10b981', '#34d399')),
  preset('ocean', 'Ocean', even('#1e3a8a', '#3b82f6', '#60a5fa')),
  preset('saffron', 'Saffron', [
    { color: '#92400e', at: 0 },
    { color: '#f59e0b', at: 0.35 },
    { color: '#fde68a', at: 0.65 },
    { color: '#d97706', at: 1 },
  ]),
];
