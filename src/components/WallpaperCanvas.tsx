import { useEffect, useRef } from 'react';
import type { Scene } from '../state/settings';
import { drawScene, prepareScene } from '../render/renderWallpaper';
import { DURATION, EASE, prefersReducedMotion } from '../lib/motion';

interface WallpaperCanvasProps {
  scene: Scene;
  /** CSS size of the canvas. The backing store follows the device pixel ratio. */
  width: number;
  height: number;
  label: string;
  className?: string;
  style?: React.CSSProperties;
}

/** Paints closer together than this are a drag or typing: draw straight through, no crossfade. */
const CONTINUOUS_MS = 250;

/**
 * Live preview, drawn with the same renderer the export uses.
 *
 * A discrete change (a new verse, a preset, undo) crossfades from the previous frame,
 * so the eye can follow what changed. Continuous changes like a slider drag paint
 * directly, because a fade there would only feel like lag.
 */
export function WallpaperCanvas({ scene, width, height, label, className, style }: WallpaperCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ghostRef = useRef<HTMLCanvasElement>(null);
  const renderId = useRef(0);
  const lastPaint = useRef(0);
  const fade = useRef<Animation | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width || !height) return;
    const id = ++renderId.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const pw = Math.round(width * dpr);
    const ph = Math.round(height * dpr);
    const requestedAt = performance.now();

    // Stale async renders are dropped, so fast slider drags never paint out of order.
    prepareScene(scene).then(assets => {
      if (id !== renderId.current) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sameSize = canvas.width === pw && canvas.height === ph;
      const discrete = requestedAt - lastPaint.current > CONTINUOUS_MS;
      const ghost = ghostRef.current;
      const crossfade = sameSize && discrete && lastPaint.current > 0 && ghost && !prefersReducedMotion();

      // The first tick of a drag looks discrete; once a second paint follows quickly, drop the fade.
      if (!discrete) fade.current?.cancel();

      if (crossfade) {
        // Freeze the current frame on top, paint the new one underneath, then let the old one go.
        fade.current?.cancel();
        ghost.width = pw;
        ghost.height = ph;
        ghost.getContext('2d')?.drawImage(canvas, 0, 0);
        const anim = ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: DURATION.crossfade,
          // A ground change, not a landing: a soft S-curve, as colour ramps are in film.
          easing: EASE.softInOut,
          fill: 'forwards',
        });
        fade.current = anim;
        // Never leave a stale frame on top, even if the animation can't start (hidden tab).
        window.setTimeout(() => anim.cancel(), DURATION.crossfade + 200);
      }

      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      drawScene(ctx, scene, assets);
      lastPaint.current = performance.now();
    });
  }, [scene, width, height]);

  return (
    <div className={`relative overflow-hidden ${className ?? ''}`} style={{ width, height, ...style }}>
      <canvas ref={canvasRef} role="img" aria-label={label} className="block size-full" />
      <canvas ref={ghostRef} aria-hidden className="absolute inset-0 size-full pointer-events-none opacity-0" />
    </div>
  );
}
