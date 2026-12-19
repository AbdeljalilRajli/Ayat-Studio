import { useLayoutEffect, useRef, useState } from 'react';
import type { Scene } from '../state/settings';
import type { OutputFormat } from '../data/formats';
import { WallpaperCanvas } from './WallpaperCanvas';

/*
 * The wallpaper is the one bright thing on screen, so it is shown where it will live:
 * on a phone, on a monitor, or as a post. Every frame measurement is a fraction of
 * the screen width, so the device keeps its proportions at any size.
 */

/*
 * Phone proportions, as fractions of the screen width, taken from the real devices.
 * iPhone 15 Pro: 393 pt wide screen, 55 pt corner radius, a 126 × 37 pt Dynamic Island
 * 11 pt from the top, about 1.6 mm of black border and 0.8 mm of titanium band.
 */
const IPHONE = {
  frame: 0.012, bezel: 0.026, radius: 0.14,
  island: { w: 0.322, h: 0.095, top: 0.029 },
  button: 0.011,
  // Buttons, as [top, length] in fractions of the device height.
  left: [[0.16, 0.045], [0.235, 0.078], [0.335, 0.078]] as [number, number][],
  right: [[0.255, 0.115]] as [number, number][],
  metal: 'linear-gradient(90deg, #8c8882 0%, #57534e 1.5%, #2f2d2a 5%, #26241f 50%, #2f2d2a 95%, #57534e 98.5%, #8c8882 100%)',
};
/** A Pixel-style Android phone: squarer corners, a punch-hole camera, buttons on the right. */
const ANDROID = {
  frame: 0.01, bezel: 0.03, radius: 0.085,
  hole: { d: 0.034, top: 0.034 },
  button: 0.01,
  left: [] as [number, number][],
  right: [[0.2, 0.07], [0.31, 0.14]] as [number, number][],
  metal: 'linear-gradient(90deg, #4a4a4c 0%, #2a2a2c 2%, #1c1c1e 6%, #1c1c1e 94%, #2a2a2c 98%, #4a4a4c 100%)',
};
type PhoneSpec = typeof IPHONE | typeof ANDROID;
const phoneSpec = (format: OutputFormat): PhoneSpec => (format.id === 'android' ? ANDROID : IPHONE);
const MONITOR = { bezel: 0.014, chin: 0.03, neck: { w: 0.1, h: 0.06 }, foot: { w: 0.28, h: 0.014 } };

type Kind = 'phone' | 'monitor' | 'post';

function frameKind(format: OutputFormat): Kind {
  return format.group === 'phone' ? 'phone' : format.group === 'desktop' ? 'monitor' : 'post';
}

/** Outer size of the framed device, per unit of screen width. */
function outerPerWidth(kind: Kind, ratio: number, phone: PhoneSpec) {
  if (kind === 'phone') {
    const edge = phone.frame + phone.bezel;
    return { w: 1 + edge * 2 + phone.button * 2, h: ratio + edge * 2 };
  }
  if (kind === 'monitor') {
    return { w: 1 + MONITOR.bezel * 2, h: ratio + MONITOR.bezel + MONITOR.chin + MONITOR.neck.h + MONITOR.foot.h };
  }
  return { w: 1, h: ratio };
}

const today = new Date();
const lockDate = today.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

/** Offset a piece travels when the screen furniture appears, and when it starts. */
const slide = (from: string, delay = 0) => ({ '--from': from, '--delay': `${delay}ms` }) as React.CSSProperties;

/** The phone's lock screen on top of the wallpaper, to check the verse clears the clock. Preview only. */
function LockScreen({ w, show }: { w: number; show: boolean }) {
  return (
    <div aria-hidden data-show={show} className="screen-ui absolute inset-0 pointer-events-none text-white select-none" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* The time lands first; the date follows two frames later. */}
      <div className="absolute inset-x-0 text-center" style={{ top: w * 0.17 }}>
        <div className="slide" style={{ fontSize: w * 0.05, fontWeight: 500, opacity: 0.9, ...slide('-12px', 66) }}>{lockDate}</div>
        <div className="slide" style={{ fontSize: w * 0.24, fontWeight: 600, lineHeight: 1, letterSpacing: '-0.02em', opacity: 0.92, ...slide('-18px') }}>9:41</div>
      </div>
      <div className="slide absolute inset-x-0 flex justify-between" style={{ bottom: w * 0.1, paddingInline: w * 0.035, ...slide('14px', 100) }}>
        {[0, 1].map(i => (
          <span key={i} className="rounded-full bg-black/35 backdrop-blur-sm" style={{ width: w * 0.13, height: w * 0.13 }} />
        ))}
      </div>
      <div className="slide absolute inset-x-0 flex justify-center" style={{ bottom: w * 0.03, ...slide('8px', 133) }}>
        <span className="rounded-full bg-white/85" style={{ width: w * 0.35, height: w * 0.012 }} />
      </div>
    </div>
  );
}

/** A menu bar and dock on top of the wallpaper, to check nothing important hides behind them. Preview only. */
function DesktopUi({ w, show }: { w: number; show: boolean }) {
  const bar = Math.max(8, w * 0.018);
  return (
    <div aria-hidden data-show={show} className="screen-ui absolute inset-0 pointer-events-none select-none">
      <div className="slide absolute inset-x-0 top-0 bg-black/30 backdrop-blur-sm flex items-center gap-[1.2%] px-[1%]" style={{ height: bar, ...slide('-100%') }}>
        {[0.9, 2.2, 1.4, 1.6, 1.2].map((len, i) => (
          <span key={i} className="rounded-full bg-white/70" style={{ width: bar * len, height: bar * 0.3 }} />
        ))}
        <span className="ms-auto rounded-full bg-white/70" style={{ width: bar * 2.6, height: bar * 0.3 }} />
      </div>
      {/* The dock rises from below the edge, three frames after the menu bar. */}
      <div className="slide absolute inset-x-0 flex justify-center" style={{ bottom: w * 0.008, ...slide('150%', 100) }}>
        <div
          className="flex items-center bg-white/20 backdrop-blur-md ring-1 ring-white/20"
          style={{ height: w * 0.05, padding: w * 0.006, gap: w * 0.006, borderRadius: w * 0.014 }}
        >
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="h-full aspect-square bg-white/35" style={{ borderRadius: w * 0.009 }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * A phone built in layers like the real thing: a metal band with side buttons, a black
 * border, the screen with its corner radius, the camera cut-out, and a faint glass sheen.
 */
function Phone({ spec, w, h, children }: { spec: PhoneSpec; w: number; h: number; children: React.ReactNode }) {
  const f = w * spec.frame, b = w * spec.bezel, r = w * spec.radius;
  const devH = h + 2 * (f + b);
  const btn = Math.max(2, w * spec.button);
  const button = (side: 'left' | 'right', [top, len]: [number, number], i: number) => (
    <span
      key={side + i}
      aria-hidden
      className="absolute"
      style={{
        [side]: -btn + 1,
        top: devH * top,
        width: btn,
        height: devH * len,
        borderRadius: side === 'left' ? `${btn}px 0 0 ${btn}px` : `0 ${btn}px ${btn}px 0`,
        background: side === 'left'
          ? 'linear-gradient(90deg, #55524c, #8c8882 55%, #5e5a55)'
          : 'linear-gradient(90deg, #5e5a55, #8c8882 45%, #55524c)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15), inset 0 -1px 0 rgba(0,0,0,0.4)',
      }}
    />
  );
  return (
    <div className="relative motion-arrive" style={{ marginInline: btn }}>
      {spec.left.map((p, i) => button('left', p, i))}
      {spec.right.map((p, i) => button('right', p, i))}
      {/* Metal band */}
      <div
        className="relative"
        style={{
          padding: f,
          borderRadius: r + b + f,
          background: spec.metal,
          boxShadow: [
            '0 0 0 1px rgba(0,0,0,0.65)',
            'inset 0 0 0 1px rgba(255,255,255,0.14)',
            '0 40px 80px -24px rgba(0,0,0,0.75)',
            '0 16px 32px -12px rgba(0,0,0,0.6)',
          ].join(', '),
        }}
      >
        {/* Black border around the display */}
        <div style={{ padding: b, borderRadius: r + b, background: '#050505', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.05)' }}>
          {/* Screen */}
          <div className="relative overflow-hidden" style={{ width: w, height: h, borderRadius: r, boxShadow: '0 0 0 1px rgba(0,0,0,0.8)' }}>
            {children}
            {'island' in spec ? (
              <div
                aria-hidden
                className="absolute left-1/2 -translate-x-1/2 bg-black"
                style={{ top: w * spec.island.top, width: w * spec.island.w, height: w * spec.island.h, borderRadius: w }}
              >
                <span
                  className="absolute rounded-full"
                  style={{
                    right: w * spec.island.h * 0.28,
                    top: '50%',
                    width: w * spec.island.h * 0.42,
                    height: w * spec.island.h * 0.42,
                    transform: 'translateY(-50%)',
                    background: 'radial-gradient(circle at 35% 35%, #2b3a4d 0%, #0d141c 45%, #000 75%)',
                  }}
                />
              </div>
            ) : (
              <div
                aria-hidden
                className="absolute left-1/2 -translate-x-1/2 rounded-full"
                style={{
                  top: w * spec.hole.top,
                  width: w * spec.hole.d,
                  height: w * spec.hole.d,
                  background: 'radial-gradient(circle at 35% 35%, #2b3a4d 0%, #0d141c 40%, #000 70%)',
                  boxShadow: '0 0 0 1.5px #000',
                }}
              />
            )}
            {/* Glass: a faint sheen across the top-left, like light on the cover glass. */}
            <div
              aria-hidden
              className="absolute inset-0 pointer-events-none"
              style={{ background: 'linear-gradient(125deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.025) 22%, transparent 40%)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeviceStage({ scene, format, showScreenUi = false, playing = false }: { scene: Scene; format: OutputFormat; showScreenUi?: boolean; playing?: boolean }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [screenW, setScreenW] = useState(0);
  const kind = frameKind(format);
  const ratio = format.height / format.width;
  const phone = phoneSpec(format);

  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const fit = () => {
      const { width, height } = area.getBoundingClientRect();
      const outer = outerPerWidth(kind, ratio, phone);
      setScreenW(Math.max(0, Math.floor(Math.min(width / outer.w, height / outer.h))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(area);
    return () => ro.disconnect();
  }, [kind, ratio, phone]);

  const w = screenW;
  const h = Math.round(w * ratio);
  const label = `Wallpaper preview, ${format.label}, ${format.width} by ${format.height}`;

  return (
    <div ref={areaRef} className="relative flex-1 min-h-0 w-full flex items-center justify-center">
      {w > 0 && kind === 'phone' && (
        <Phone key={format.id} spec={phone} w={w} h={h}>
          <WallpaperCanvas scene={scene} width={w} height={h} label={label} playing={playing} />
          <LockScreen w={w} show={showScreenUi} />
        </Phone>
      )}

      {w > 0 && kind === 'monitor' && (
        <div key={format.id} className="flex flex-col items-center motion-arrive">
          <div
            className="bg-[#0b0a09] ring-1 ring-fg/10 shadow-[0_24px_64px_rgba(0,0,0,0.45)]"
            style={{
              padding: `${w * MONITOR.bezel}px ${w * MONITOR.bezel}px ${w * MONITOR.chin}px`,
              borderRadius: Math.max(6, w * 0.01),
            }}
          >
            <div className="relative overflow-hidden" style={{ borderRadius: 2 }}>
              <WallpaperCanvas scene={scene} width={w} height={h} label={label} playing={playing} />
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
          playing={playing}
          scene={scene}
          width={w}
          height={h}
          label={label}
          className="ring-1 ring-fg/10 shadow-[0_24px_64px_rgba(0,0,0,0.45)] motion-arrive"
          style={{ borderRadius: 6 }}
        />
      )}
    </div>
  );
}
