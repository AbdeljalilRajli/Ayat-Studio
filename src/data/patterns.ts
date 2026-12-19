import type { StarPattern } from '../render/geometry';

export interface Pattern {
  id: string;
  name: string;
  /** Null for "none". */
  star: StarPattern | null;
}

/*
 * Classic star patterns, each a tiling plus the contact angle of Hankin's method.
 * The names are the ones craftsmen and pattern books commonly use.
 */
export const patterns: Pattern[] = [
  { id: 'none', name: 'None', star: null },
  { id: 'khatam', name: 'Khatam', star: { tiling: 'octagon', contact: 67.5, edge: 30, band: 0.15 } },
  { id: 'zellige', name: 'Zellige cross', star: { tiling: 'octagon', contact: 45, edge: 30, band: 0.15 } },
  { id: 'rosette', name: 'Twelve-point rosette', star: { tiling: 'dodecagon', contact: 70, edge: 20, band: 0.08 } },
  { id: 'six-stars', name: 'Six-point stars', star: { tiling: 'trihex', contact: 60, edge: 30, band: 0.17 } },
  { id: 'hexagram', name: 'Hexagram', star: { tiling: 'hex', contact: 60, edge: 30, band: 0.13 } },
  { id: 'star-net', name: 'Star net', star: { tiling: 'hex', contact: 70, edge: 30, band: 0.11 } },
  { id: 'lace', name: 'Lace', star: { tiling: 'trihex', contact: 75, edge: 30, band: 0.13 } },
  { id: 'rings', name: 'Interlaced rings', star: { tiling: 'square', contact: 67.5, edge: 44, band: 0.12 } },
  { id: 'trellis', name: 'Trellis', star: { tiling: 'square', contact: 45, edge: 40, band: 0.16 } },
];

/** Earlier versions used drawn motifs; map their ids to the closest star pattern so saved designs still open. */
const legacy: Record<string, string> = {
  frame: 'khatam', geometry: 'zellige', islam: 'rosette', 'islamic-1': 'six-stars', islamic: 'khatam',
  'pattern-1': 'hexagram', 'pattern-2': 'star-net', pattern: 'lace', patterns: 'zellige',
  window: 'trellis', ramadan: 'six-stars', mosaic: 'rings',
};

export function getPattern(id: string): Pattern {
  return patterns.find(p => p.id === (legacy[id] ?? id)) ?? patterns[0];
}
