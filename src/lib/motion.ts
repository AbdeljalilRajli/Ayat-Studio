/*
 * Motion tokens, shared by CSS (index.css) and script-driven animation.
 *
 * One curve for everything that arrives or responds (fast out, long settle),
 * and one for things that travel between two resting places.
 */
export const EASE_CALM = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const EASE_TRAVEL = 'cubic-bezier(0.65, 0, 0.35, 1)';

export const DURATION = {
  /** Hover, press, toggles. */
  feedback: 150,
  /** An indicator sliding between options. */
  travel: 220,
  /** The preview dissolving from one design to the next. */
  crossfade: 240,
  /** Panels and devices arriving. */
  enter: 400,
} as const;

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
