import { useCallback, useEffect, useRef, useState } from 'react';

const LIMIT = 100;
/** Changes to the same fields within this window merge into one undo step (a slider drag, typing). */
const MERGE_MS = 600;

interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

export function useHistory<T extends object>(initial: () => T) {
  const [h, setH] = useState<History<T>>(() => ({ past: [], present: initial(), future: [] }));
  const last = useRef<{ at: number; keys: string }>({ at: 0, keys: '' });

  /** Apply a change. Rapid changes to the same fields become a single undo step. */
  const update = useCallback((patch: Partial<T>) => {
    const keys = Object.keys(patch).sort().join(',');
    const now = performance.now();
    const merge = keys === last.current.keys && now - last.current.at < MERGE_MS;
    last.current = { at: now, keys };
    setH(prev => {
      const next = { ...prev.present, ...patch };
      return {
        past: merge ? prev.past : [...prev.past, prev.present].slice(-LIMIT),
        present: next,
        future: [],
      };
    });
  }, []);

  /** Replace the whole state as one step, e.g. loading a saved design. */
  const replace = useCallback((next: T) => {
    last.current = { at: 0, keys: '' };
    setH(prev => ({ past: [...prev.past, prev.present].slice(-LIMIT), present: next, future: [] }));
  }, []);

  const undo = useCallback(() => {
    last.current = { at: 0, keys: '' };
    setH(prev => prev.past.length
      ? { past: prev.past.slice(0, -1), present: prev.past[prev.past.length - 1], future: [prev.present, ...prev.future] }
      : prev);
  }, []);

  const redo = useCallback(() => {
    last.current = { at: 0, keys: '' };
    setH(prev => prev.future.length
      ? { past: [...prev.past, prev.present], present: prev.future[0], future: prev.future.slice(1) }
      : prev);
  }, []);

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z (or Ctrl+Y). Text fields keep their own undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' && (t as HTMLInputElement).type === 'text' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((key === 'z' && e.shiftKey) || key === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  return {
    state: h.present,
    update,
    replace,
    undo,
    redo,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
  };
}
