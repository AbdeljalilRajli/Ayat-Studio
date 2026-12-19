import { useLayoutEffect, useRef, useState } from 'react';
import type { Scene } from '../state/settings';
import type { OutputFormat } from '../data/formats';
import { WallpaperCanvas } from './WallpaperCanvas';

/*
 * The wallpaper is the one bright thing on screen, so it is shown where it will live:
 * on a phone, on a monitor, or as a post. Every frame measurement is a fraction of
 * the screen width, so the device keeps its proportions at any size.
 */

const PHONE = { bezel: 0.032, radius: 0.13, island: { w: 0.28, h: 0.08, top: 0.03 } };
const MONITOR = { bezel: 0.014, chin: 0.03, neck: { w: 0.1, h: 0.06 }, foot: { w: 0.28, h: 0.014 } };

type Kind = 'phone' | 'monitor' | 'post';

function frameKind(format: OutputFormat): Kind {
  return format.group === 'phone' ? 'phone' : format.group === 'desktop' ? 'monitor' : 'post';
}

/** Outer size of the framed device, per unit of screen width. */
function outerPerWidth(kind: Kind, ratio: number) {
  if (kind === 'phone') return { w: 1 + PHONE.bezel * 2, h: ratio + PHONE.bezel * 2 };
  if (kind === 'monitor') {
    return { w: 1 + MONITOR.bezel * 2, h: ratio + MONITOR.bezel + MONITOR.chin + MONITOR.neck.h + MONITOR.foot.h };
  }
  return { w: 1, h: ratio };
}

export function DeviceStage({ scene, format }: { scene: Scene; format: OutputFormat }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [screenW, setScreenW] = useState(0);
  const kind = frameKind(format);
  const ratio = format.height / format.width;

  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const fit = () => {
      const { width, height } = area.getBoundingClientRect();
      const outer = outerPerWidth(kind, ratio);
      setScreenW(Math.max(0, Math.floor(Math.min(width / outer.w, height / outer.h))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(area);
    return () => ro.disconnect();
  }, [kind, ratio]);

  const w = screenW;
  const h = Math.round(w * ratio);
  const label = `Wallpaper preview, ${format.label}, ${format.width} by ${format.height}`;

  return (
    <div ref={areaRef} className="relative flex-1 min-h-0 w-full flex items-center justify-center">
      {w > 0 && kind === 'phone' && (
        <div
          key={kind}
          className="relative bg-[#0b0a09] ring-1 ring-fg/10 shadow-[0_24px_64px_rgba(0,0,0,0.5)] animate-[settle_400ms_var(--ease-calm)]"
          style={{ padding: w * PHONE.bezel, borderRadius: w * (PHONE.radius + PHONE.bezel) }}
        >
          <WallpaperCanvas
            scene={scene}
            width={w}
            height={h}
            label={label}
            style={{ borderRadius: w * PHONE.radius }}
          />
          <div
            aria-hidden
            className="absolute left-1/2 -translate-x-1/2 rounded-full bg-black"
            style={{
              top: w * (PHONE.bezel + PHONE.island.top),
              width: w * PHONE.island.w,
              height: w * PHONE.island.h,
            }}
          />
        </div>
      )}

      {w > 0 && kind === 'monitor' && (
        <div key={kind} className="flex flex-col items-center animate-[settle_400ms_var(--ease-calm)]">
          <div
            className="bg-[#0b0a09] ring-1 ring-fg/10 shadow-[0_24px_64px_rgba(0,0,0,0.45)]"
            style={{
              padding: `${w * MONITOR.bezel}px ${w * MONITOR.bezel}px ${w * MONITOR.chin}px`,
              borderRadius: Math.max(6, w * 0.01),
            }}
          >
            <WallpaperCanvas scene={scene} width={w} height={h} label={label} style={{ borderRadius: 2 }} />
          </div>
          <div
            aria-hidden
            className="bg-gradient-to-b from-[#1f1d1a] to-[#181614]"
            style={{ width: w * MONITOR.neck.w, height: w * MONITOR.neck.h }}
          />
          <div
            aria-hidden
            className="bg-[#22201d] ring-1 ring-fg/8"
            style={{ width: w * MONITOR.foot.w, height: w * MONITOR.foot.h, borderRadius: w * MONITOR.foot.h }}
          />
        </div>
      )}

      {w > 0 && kind === 'post' && (
        <WallpaperCanvas
          key={kind}
          scene={scene}
          width={w}
          height={h}
          label={label}
          className="ring-1 ring-fg/10 shadow-[0_24px_64px_rgba(0,0,0,0.45)] animate-[settle_400ms_var(--ease-calm)]"
          style={{ borderRadius: 6 }}
        />
      )}
    </div>
  );
}
