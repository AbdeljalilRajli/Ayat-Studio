import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';

interface ColorPickerProps {
  label: string;
  color: string;
  onChange: (color: string) => void;
}

const presetColors = [
  '#064e3b', '#0f172a', '#1e293b', '#312e81', '#4c1d95', '#701a75',
  '#831843', '#881337', '#450a0a', '#451a03', '#713f12', '#365314',
  '#14532d', '#134e4a', '#164e63', '#0c4a6e', '#1e3a8a', '#172554',
  '#d4af37', '#efe9de', '#000000', '#ffffff',
];

const POPOVER_WIDTH = 240;

export function ColorPicker({ label, color, onChange }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      const left = Math.min(Math.max(r.left, 8), window.innerWidth - POPOVER_WIDTH - 8);
      const below = r.bottom + 8;
      const height = popoverRef.current?.offsetHeight ?? 220;
      const top = below + height > window.innerHeight - 8 ? r.top - height - 8 : below;
      setPos({ top, left });
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!triggerRef.current?.contains(t) && !popoverRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    place();
    requestAnimationFrame(place);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${color}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 h-9 w-full px-2 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 hover:ring-fg/16 transition-[box-shadow] duration-150 ease-calm"
      >
        <span className="size-5 rounded-md ring-1 ring-inset ring-fg/12" style={{ backgroundColor: color }} />
        <span className="flex-1 text-start font-mono text-xs text-fg-2 uppercase">{color}</span>
        <ChevronDown className={`size-4 text-fg-3 transition-transform duration-150 ease-calm ${open ? 'rotate-180' : ''}`} strokeWidth={1.5} />
      </button>

      {open && createPortal(
        <div
          ref={popoverRef}
          id={id}
          role="dialog"
          aria-label={label}
          className="fixed z-50 p-3 rounded-xl bg-ink-850 ring-1 ring-fg/10 shadow-[0_12px_32px_rgba(0,0,0,0.45)] animate-[pop_180ms_var(--ease-calm)]"
          style={{ top: pos.top, left: pos.left, width: POPOVER_WIDTH }}
        >
          <div className="grid grid-cols-6 gap-2">
            {presetColors.map(c => {
              const selected = c.toLowerCase() === color.toLowerCase();
              return (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  aria-pressed={selected}
                  onClick={() => onChange(c)}
                  className={`aspect-square rounded-md transition-[box-shadow] duration-150 ease-calm ${selected
                    ? 'ring-[1.5px] ring-gold ring-offset-2 ring-offset-ink-850'
                    : 'ring-1 ring-inset ring-fg/12 hover:ring-fg/30'
                    }`}
                  style={{ backgroundColor: c }}
                />
              );
            })}
          </div>
          <div className="flex gap-2 mt-3 pt-3 border-t border-fg/8">
            <label className="relative size-8 shrink-0 rounded-md overflow-hidden ring-1 ring-inset ring-fg/12 cursor-pointer" style={{ backgroundColor: color }}>
              <span className="sr-only">Pick any colour</span>
              <input
                type="color"
                value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#000000'}
                onChange={e => onChange(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
            <input
              type="text"
              aria-label="Hex colour"
              defaultValue={color}
              key={color}
              onBlur={e => /^#[0-9a-f]{3,8}$/i.test(e.target.value) && onChange(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              spellCheck={false}
              className="flex-1 min-w-0 h-8 px-2 rounded-md bg-ink-800 ring-1 ring-fg/8 font-mono text-xs text-fg uppercase focus:outline-none focus:ring-gold/60"
            />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
