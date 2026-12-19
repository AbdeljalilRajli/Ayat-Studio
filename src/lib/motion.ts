/*
 * Motion tokens for script-driven animation; the CSS side lives in index.css.
 *
 * Curves and timings follow motionmaxxing's measurements of professional motion work:
 * landings decelerate, exits accelerate, colour changes ramp with a soft S-curve.
 * Durations are frames at 30 fps (1 f = 33 ms).
 */
export const EASE = {
  softLand: 'cubic-bezier(0.33, 1, 0.68, 1)',
  snap: 'cubic-bezier(0.16, 1, 0.3, 1)',
  glide: 'cubic-bezier(0.5, 1, 0.89, 1)',
  softInOut: 'cubic-bezier(0.37, 0, 0.63, 1)',
  accelExit: 'cubic-bezier(0.32, 0, 0.67, 0)',
} as const;

export const DURATION = {
  /** Hover, press, toggles: 4-5 f. */
  feedback: 150,
  /** An indicator gliding between options: 7 f. */
  travel: 230,
  /** The preview's ground changing from one design to the next: 8 f on softInOut. */
  crossfade: 260,
} as const;

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
