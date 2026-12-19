import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Scene } from '../state/settings';
import type { OutputFormat } from '../data/formats';
import { drawScene, prepareScene } from '../render/renderWallpaper';

interface WallpaperCanvasProps {
  scene: Scene;
  format: OutputFormat;
  className?: string;
}

/**
 * Live preview. Fills its parent while keeping the output format's exact aspect
 * ratio, and draws with the same renderer the export uses.
 */
export function WallpaperCanvas({ scene, format, className }: WallpaperCanvasProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  // Fit the format's aspect ratio inside the available space.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const fit = () => {
      const { width: aw, height: ah } = frame.getBoundingClientRect();
      if (!aw || !ah) return;
      const ratio = format.width / format.height;
      const width = Math.min(aw, ah * ratio);
      setBox({ width: Math.floor(width), height: Math.floor(width / ratio) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(frame);
    return () => ro.disconnect();
  }, [format.width, format.height]);

  // Redraw whenever the scene or size changes. Stale async renders are dropped.
  const renderId = useRef(0);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !box.width) return;
    const id = ++renderId.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.round(box.width * dpr);
    const height = Math.round(box.height * dpr);

    prepareScene(scene, width, height).then(assets => {
      if (id !== renderId.current) return;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) drawScene(ctx, scene, assets);
    });
  }, [scene, box.width, box.height]);

  return (
    <div ref={frameRef} className={`relative flex items-center justify-center ${className ?? ''}`}>
      <canvas
        ref={canvasRef}
        aria-label={`Wallpaper preview, ${format.label}`}
        role="img"
        className="block shadow-2xl ring-1 ring-white/10"
        style={{ width: box.width, height: box.height }}
      />
    </div>
  );
}
