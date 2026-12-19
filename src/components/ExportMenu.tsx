import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Download, Loader2 } from 'lucide-react';
import type { OutputFormat } from '../data/formats';
import { exportSize, fileTypes, isScaleSupported, scales, type ExportOptions } from '../lib/exportWallpaper';
import { Segmented } from './ui';

interface ExportMenuProps {
  format: OutputFormat;
  options: ExportOptions;
  onOptionsChange: (options: ExportOptions) => void;
  /** Resolves true once the file has been handed to the browser. */
  onExport: () => Promise<boolean>;
  isExporting: boolean;
}

/** The one primary action, with its file options one click away. */
export function ExportMenu({ format, options, onOptionsChange, onExport, isExporting }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(savedTimer.current), []);

  const download = async () => {
    window.clearTimeout(savedTimer.current);
    setSaved(false);
    if (await onExport()) {
      setSaved(true);
      savedTimer.current = window.setTimeout(() => setSaved(false), 1800);
    }
  };
  const state = isExporting ? 'rendering' : saved ? 'saved' : 'idle';
  const rootRef = useRef<HTMLDivElement>(null);
  const size = exportSize(format, options.scale);
  const typeLabel = fileTypes.find(t => t.id === options.fileType)?.label ?? 'PNG';

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative flex items-center gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 h-9 ps-3 pe-2 rounded-[10px] text-xs text-fg-2 hover:text-fg hover:bg-ink-800 transition-colors duration-150 ease-calm"
      >
        <span className="font-mono tabular-nums whitespace-nowrap">{typeLabel}<span className="hidden xl:inline"> · {size.width}×{size.height}</span></span>
        <ChevronDown className={`size-4 text-fg-3 transition-transform duration-150 ease-calm ${open ? 'rotate-180' : ''}`} strokeWidth={1.5} />
      </button>

      <button
        type="button"
        onClick={download}
        disabled={isExporting}
        aria-live="polite"
        className="flex items-center justify-center gap-2 min-w-[118px] h-9 px-4 rounded-[10px] bg-gold text-ink-950 text-[13px] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] hover:bg-gold-hover active:scale-[0.98] transition-[background-color,transform] duration-150 ease-calm disabled:opacity-70 disabled:cursor-wait"
      >
        {/* Keyed so each state rises in, instead of the label silently swapping. */}
        <span key={state} className="flex items-center gap-2 motion-rise">
          {state === 'rendering' && <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />}
          {/* The app's one overshoot: the file is saved. */}
          {state === 'saved' && <Check className="size-4 motion-lean" strokeWidth={2} />}
          {state === 'idle' && <Download className="size-4" strokeWidth={1.75} />}
          {state === 'rendering' ? 'Rendering' : state === 'saved' ? 'Saved' : 'Download'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Export options"
          className="absolute end-0 top-full mt-2 z-40 w-64 p-3 rounded-xl bg-ink-850 ring-1 ring-fg/10 shadow-[0_12px_32px_rgba(0,0,0,0.45)] flex flex-col gap-3 motion-pop"
        >
          <div className="flex flex-col gap-2">
            <span className="text-xs text-fg-2">File type</span>
            <Segmented
              label="File type"
              size="sm"
              value={options.fileType}
              onChange={v => onOptionsChange({ ...options, fileType: v })}
              options={fileTypes.map(t => ({ value: t.id, label: t.label }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-fg-2">Resolution</span>
            <Segmented
              label="Resolution"
              size="sm"
              value={options.scale}
              onChange={v => onOptionsChange({ ...options, scale: v })}
              options={scales.map(s => ({
                value: s,
                label: `${s}×`,
                disabled: !isScaleSupported(format, s),
                title: isScaleSupported(format, s) ? undefined : 'Too large for the browser to render',
              }))}
            />
          </div>
          <p className="text-xs text-fg-3">
            {format.label}, <span className="font-mono tabular-nums">{size.width}×{size.height}</span> pixels.
            JPG files are smallest; PNG keeps every detail.
          </p>
        </div>
      )}
    </div>
  );
}
