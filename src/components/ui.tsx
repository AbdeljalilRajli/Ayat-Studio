import type { ReactNode } from 'react';

/** A group of controls in the panel. Groups are separated by hairlines, not cards. */
export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="px-4 py-5 border-b border-fg/8 last:border-b-0">
      <header className="flex items-center justify-between h-5 mb-3">
        <h2 className="text-[13px] font-medium text-fg">{title}</h2>
        {aside}
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

/** A label above a control, with the current value at the end of the row. */
export function Field({ label, value, htmlFor, children }: { label: string; value?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between h-4 text-xs">
        <label htmlFor={htmlFor} className="text-fg-2">{label}</label>
        {value !== undefined && <span className="font-mono text-fg-3 tabular-nums">{value}</span>}
      </div>
      {children}
    </div>
  );
}

interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; disabled?: boolean; title?: string }[];
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
}

/**
 * Options in a track. One indicator slides to the chosen option, so the eye sees
 * where the choice moved from, not just where it landed.
 */
export function Segmented<T extends string | number>({ label, value, options, onChange, size = 'md' }: SegmentedProps<T>) {
  const index = options.findIndex(o => o.value === value);
  return (
    <div role="radiogroup" aria-label={label} className="relative flex p-0.5 rounded-[10px] bg-ink-800">
      {index >= 0 && (
        <span
          aria-hidden
          className="absolute top-0.5 bottom-0.5 left-0.5 rounded-lg bg-ink-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-transform duration-[220ms] ease-travel"
          style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
        />
      )}
      {options.map(o => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={o.disabled}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`relative flex-1 flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 ease-calm disabled:opacity-35 disabled:cursor-not-allowed ${size === 'sm' ? 'h-7 px-2 text-xs' : 'h-8 px-3 text-[13px]'} ${active ? 'text-fg' : 'text-fg-3 hover:text-fg-2'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function Slider({ id, label, value, min, max, unit = '', onChange }: SliderProps) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <Field label={label} value={`${value}${unit}`} htmlFor={id}>
      <input
        id={id}
        type="range"
        className="slider"
        min={min}
        max={max}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ '--fill': `${fill}%` } as React.CSSProperties}
      />
    </Field>
  );
}

export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-4 cursor-pointer">
      <span className="flex flex-col">
        <span className="text-[13px] text-fg">{label}</span>
        {hint && <span className="text-xs text-fg-3">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={e => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="w-8 h-5 rounded-full bg-ink-700 transition-colors duration-150 ease-calm peer-checked:bg-gold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold/70" />
        <span className="absolute top-0.5 left-0.5 size-4 rounded-full bg-fg transition-transform duration-150 ease-calm peer-checked:translate-x-3 peer-checked:bg-ink-950" />
      </span>
    </label>
  );
}

/** A selectable tile in a swatch grid. The selected tile gets a gold ring; that's the only gold in the grid. */
export function Tile({ selected, label, onClick, className = '', children }: { selected: boolean; label: string; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`relative overflow-hidden rounded-lg transition-[box-shadow,background-color,transform] duration-150 ease-calm active:scale-[0.97] ${selected
        ? 'ring-[1.5px] ring-gold ring-offset-2 ring-offset-ink-950'
        : 'ring-1 ring-fg/8 hover:ring-fg/20'
        } ${className}`}
    >
      {children}
    </button>
  );
}
