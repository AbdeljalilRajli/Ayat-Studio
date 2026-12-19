import { useEffect, useRef } from 'react';
import type { Scene } from '../state/settings';
import { drawScene, prepareScene } from '../render/renderWallpaper';

interface WallpaperCanvasProps {
  scene: Scene;
  /** CSS size of the canvas. The backing store follows the device pixel ratio. */
  width: number;
  height: number;
  label: string;
  className?: string;
  style?: React.CSSProperties;
}

/** Live preview, drawn with the same renderer the export uses. */
export function WallpaperCanvas({ scene, width, height, label, className, style }: WallpaperCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderId = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width || !height) return;
    const id = ++renderId.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const pw = Math.round(width * dpr);
    const ph = Math.round(height * dpr);

    // Stale async renders are dropped, so fast slider drags never paint out of order.
    prepareScene(scene, pw, ph).then(assets => {
      if (id !== renderId.current) return;
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      const ctx = canvas.getContext('2d');
      if (ctx) drawScene(ctx, scene, assets);
    });
  }, [scene, width, height]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className={`block ${className ?? ''}`}
      style={{ width, height, ...style }}
    />
  );
}
