/*
 * The animated wallpaper's timeline. A scene is drawn at any moment from these few
 * numbers, so the preview and the exported video run the same frames.
 *
 * Intro (optional): the verse writes itself in from the right, line by line, the way
 * Arabic is written; then the translation and reference settle in under it.
 * Loop: the pattern drifts by exactly one tile and a band of light crosses the verse
 * once, so the end of the loop is the same picture as its start.
 */

export interface Motion {
  /** 0–1: how much of the Arabic has been written. */
  reveal: number;
  /** 0–1: the translation, divider and reference arriving. */
  rest: number;
  /** Position of the light band across the verse, 0–1, or null when it is off screen. */
  sheen: number | null;
  /** 0–1: how far the pattern has drifted through one tile. */
  drift: number;
}

/** Seconds. */
export const INTRO_SECONDS = 2.6;
export const LOOP_SECONDS = 8;
const SHEEN_SECONDS = 2.2;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const softInOut = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const softLand = (t: number) => 1 - (1 - t) ** 3;

export const STILL: Motion = { reveal: 1, rest: 1, sheen: null, drift: 0 };

/** The scene's motion `t` seconds in. With an intro, the loop starts once the verse is written. */
export function motionAt(t: number, intro: boolean): Motion {
  const reveal = intro ? clamp(t / 1.8) : 1;
  const rest = intro ? softLand(clamp((t - 1.5) / 1.1)) : 1;
  const u = intro ? t - INTRO_SECONDS : t;
  const loop = ((u % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
  // The light crosses once near the start of each loop, after a beat of stillness.
  const s = (loop - 0.6) / SHEEN_SECONDS;
  return {
    reveal,
    rest,
    sheen: u >= 0 && s >= 0 && s <= 1 ? softInOut(s) : null,
    // Drift runs from the very first frame, so the intro and the loop join smoothly.
    drift: (((t % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS) / LOOP_SECONDS,
  };
}

/** Per-line writing progress: each line starts before the one above has finished. */
export function lineReveal(reveal: number, index: number, count: number) {
  const span = 1 / (1 + (count - 1) * 0.45);
  const start = index * span * 0.45;
  return softInOut(clamp((reveal - start) / span));
}
