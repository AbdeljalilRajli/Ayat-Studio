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

const today = new Date();
const lockDate = today.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

/** The phone's lock screen on top of the wallpaper, to check the verse clears the clock. Preview only. */
function LockScreen({ w, show }: { w: number; show: boolean }) {
  return (
    <div aria-hidden className={`absolute inset-0 pointer-events-none text-white select-none transition-opacity duration-200 ease-calm ${show ? 'opacity-100' : 'opacity-0'}`} style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div className="absolute inset-x-0 text-center" style={{ top: w * 0.17 }}>
        <div style={{ fontSize: w * 0.05, fontWeight: 500, opacity: 0.9 }}>{lockDate}</div>
        <div style={{ fontSize: w * 0.24, fontWeight: 600, lineHeight: 1, letterSpacing: '-0.02em', opacity: 0.92 }}>9:41</div>
      </div>
      {[0.1, 0.9].map(x => (
        <div
          key={x}
          className="absolute rounded-full bg-black/35 backdrop-blur-sm"
          style={{ width: w * 0.13, height: w * 0.13, left: `calc(${x * 100}% - ${w * 0.065}px)`, bottom: w * 0.1 }}
        />
      ))}
      <div className="absolute left-1/2 -translate-x-1/2 rounded-full bg-white/85" style={{ width: w * 0.35, height: w * 0.012, bottom: w * 0.03 }} />
    </div>
  );
}

/** A menu bar and dock on top of the wallpaper, to check nothing important hides behind them. Preview only. */
function DesktopUi({ w, show }: { w: number; show: boolean }) {
  const bar = Math.max(8, w * 0.018);
  return (
    <div aria-hidden className={`absolute inset-0 pointer-events-none select-none transition-opacity duration-200 ease-calm ${show ? 'opacity-100' : 'opacity-0'}`}>
      <div className="absolute inset-x-0 top-0 bg-black/30 backdrop-blur-sm flex items-center gap-[1.2%] px-[1%]" style={{ height: bar }}>
        {[0.9, 2.2, 1.4, 1.6, 1.2].map((len, i) => (
          <span key={i} className="rounded-full bg-white/70" style={{ width: bar * len, height: bar * 0.3 }} />
        ))}
        <span className="ms-auto rounded-full bg-white/70" style={{ width: bar * 2.6, height: bar * 0.3 }} />
      </div>
      <div
        className="absolute left-1/2 -translate-x-1/2 flex items-center bg-white/20 backdrop-blur-md ring-1 ring-white/20"
        style={{ bottom: w * 0.008, height: w * 0.05, padding: w * 0.006, gap: w * 0.006, borderRadius: w * 0.014 }}
      >
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="h-full aspect-square bg-white/35" style={{ borderRadius: w * 0.009 }} />
        ))}
      </div>
    </div>
  );
}

export function DeviceStage({ scene, format, showScreenUi = false }: { scene: Scene; format: OutputFormat; showScreenUi?: boolean }) {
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
          key={format.id}
          className="relative bg-[#0b0a09] ring-1 ring-fg/10 shadow-[0_24px_64px_rgba(0,0,0,0.5)] animate-[settle_400ms_var(--ease-calm)]"
          style={{ padding: w * PHONE.bezel, borderRadius: w * (PHONE.radius + PHONE.bezel) }}
        >
          <div className="relative overflow-hidden" style={{ borderRadius: w * PHONE.radius }}>
            <WallpaperCanvas scene={scene} width={w} height={h} label={label} />
            <LockScreen w={w} show={showScreenUi} />
          </div>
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
        <div key={format.id} className="flex flex-col items-center animate-[settle_400ms_var(--ease-calm)]">
          <div
            className="bg-[#0b0a09] ring-1 ring-fg/10 shadow-[0_24px_64px_rgba(0,0,0,0.45)]"
            style={{
              padding: `${w * MONITOR.bezel}px ${w * MONITOR.bezel}px ${w * MONITOR.chin}px`,
              borderRadius: Math.max(6, w * 0.01),
            }}
          >
            <div className="relative overflow-hidden" style={{ borderRadius: 2 }}>
              <WallpaperCanvas scene={scene} width={w} height={h} label={label} />
              <DesktopUi w={w} show={showScreenUi} />
            </div>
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
          key={format.id}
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
