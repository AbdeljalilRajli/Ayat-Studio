import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, PenLine, Plus, Minus, Search, X } from 'lucide-react';
import type { Verse } from '../data/verses';
import { featuredVerses } from '../data/featured';
import { loadQuran, parseReference, type Quran } from '../data/quran';
import type { WallpaperSettings } from '../state/settings';
import { Field } from './ui';

interface VersePickerProps {
  settings: WallpaperSettings;
  onChange: (patch: Partial<WallpaperSettings>) => void;
}

const ICON = { className: 'size-4', strokeWidth: 1.5 } as const;

/** The signature: verse references carry the end-of-verse marker, as in a mushaf. */
export function VerseRef({ surah, reference }: { surah: string; reference: string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5 min-w-0">
      <span className="truncate">{surah}</span>
      {reference && (
        <>
          <span lang="ar" aria-hidden className="font-quran text-gold/80 text-sm leading-none">۝</span>
          <span className="font-mono tabular-nums">{reference}</span>
        </>
      )}
    </span>
  );
}

function useQuran() {
  const [quran, setQuran] = useState<Quran | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const load = () => {
    if (quran || loading) return;
    setLoading(true);
    loadQuran()
      .then(q => { setQuran(q); setError(null); })
      .catch(() => setError('The Quran text could not be loaded. Check your connection and try again.'))
      .finally(() => setLoading(false));
  };
  return { quran, error, loading, load };
}

export function VersePicker({ settings, onChange }: VersePickerProps) {
  const { quran, error, loading, load } = useQuran();
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const isCustom = settings.verseMode === 'custom';
  const custom = settings.customVerse;
  const setCustom = (patch: Partial<Verse>) => onChange({ customVerse: { ...custom, ...patch } });

  const results = useMemo(() => (quran && query.trim() ? quran.search(query) : null), [quran, query]);
  const rows = results ?? featuredVerses;
  const englishQuery = !!query.trim() && !/[\u0600-\u06FF]/.test(query) && !parseReference(query.trim());

  // Keep the selected verse in view when the panel opens.
  useEffect(() => {
    listRef.current?.querySelector('[aria-checked="true"]')?.scrollIntoView({ block: 'nearest' });
  }, []);

  const pick = (verse: Verse) => onChange({ verse, verseMode: 'quran' });

  // Step through the Quran from the verse in use.
  const ref = parseReference(settings.verse.reference);
  const surahInfo = quran && ref ? quran.surahs[ref.surah - 1] : null;
  const step = (kind: 'prev' | 'next' | 'extend' | 'shrink') => {
    if (!quran || !ref || !surahInfo) return;
    const next =
      kind === 'prev' ? quran.passage(ref.surah, ref.from - 1)
        : kind === 'next' ? quran.passage(ref.surah, ref.to + 1)
          : kind === 'extend' ? quran.passage(ref.surah, ref.from, ref.to + 1)
            : quran.passage(ref.surah, ref.from, ref.to - 1);
    if (next) pick(next);
  };
  const stepButton = 'grid place-items-center size-8 rounded-lg text-fg-3 hover:text-fg hover:bg-ink-800 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-fg-3 transition-colors duration-150 ease-calm';

  const row = (selected: boolean) =>
    `relative w-full text-start px-3 py-2 rounded-lg transition-colors duration-150 ease-calm ${selected ? 'bg-ink-700' : 'hover:bg-ink-800'}`;

  return (
    <>
      <div className="relative">
        <Search aria-hidden {...ICON} className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-fg-3 pointer-events-none" />
        <input
          type="text"
          role="searchbox"
          aria-label="Search the Quran"
          placeholder="Reference, surah or word"
          value={query}
          onFocus={load}
          onChange={e => { setQuery(e.target.value); load(); }}
          onKeyDown={e => {
            if (e.key === 'Enter' && results?.[0]) pick(results[0]);
            if (e.key === 'Escape') setQuery('');
          }}
          className="w-full h-9 ps-9 pe-9 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 text-[13px] text-fg placeholder:text-fg-3 focus:outline-none focus:ring-gold/60 transition-[box-shadow] duration-150 ease-calm"
        />
        {loading && <Loader2 aria-label="Loading" className="absolute end-3 top-1/2 -translate-y-1/2 size-4 text-fg-3 animate-spin" strokeWidth={1.5} />}
        {!loading && query && (
          <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute end-1.5 top-1/2 -translate-y-1/2 grid place-items-center size-6 rounded-md text-fg-3 hover:text-fg">
            <X className="size-3.5" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {error && <p role="alert" className="text-xs text-fg-2">{error}</p>}

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between h-4 text-xs text-fg-3">
          <span>{results ? (results.length ? `${results.length === 60 ? 'First 60' : results.length} ${results.length === 1 ? 'verse' : 'verses'}` : 'No verses found') : 'Featured'}</span>
        </div>
        <div
          ref={listRef}
          role="radiogroup"
          aria-label="Verse"
          className="flex flex-col gap-0.5 max-h-72 overflow-y-auto p-1 -mx-1 rounded-xl bg-ink-850 ring-1 ring-fg/8"
        >
          {rows.map(v => {
            const selected = !isCustom && settings.verse.id === v.id;
            return (
              <button key={v.id} type="button" role="radio" aria-checked={selected} onClick={() => pick(v)} className={row(selected)}>
                {selected && <span aria-hidden className="absolute start-0 top-2 bottom-2 w-0.5 rounded-full bg-gold" />}
                <span lang="ar" dir="rtl" className="block font-quran text-lg leading-8 text-fg truncate">{v.arabic}</span>
                {englishQuery && <span className="block text-xs text-fg-2 truncate">{v.translation}</span>}
                <span className="flex text-xs text-fg-3"><VerseRef surah={v.surah} reference={v.reference} /></span>
              </button>
            );
          })}
          <button type="button" role="radio" aria-checked={isCustom} onClick={() => onChange({ verseMode: 'custom' })} className={`${row(isCustom)} flex items-center gap-2 h-10 text-[13px] ${isCustom ? 'text-fg' : 'text-fg-2'}`}>
            {isCustom && <span aria-hidden className="absolute start-0 top-2 bottom-2 w-0.5 rounded-full bg-gold" />}
            <PenLine {...ICON} className="size-4 text-fg-3" />
            Your own text
          </button>
        </div>
      </div>

      {!isCustom && ref && (
        <div className="flex items-center gap-1 -my-1" onMouseEnter={load} onFocus={load}>
          <button type="button" className={stepButton} aria-label="Previous verse" disabled={!quran || ref.from <= 1} onClick={() => step('prev')}>
            <ChevronLeft {...ICON} />
          </button>
          <button type="button" className={stepButton} aria-label="Next verse" disabled={!quran || !surahInfo || ref.to >= surahInfo.verseCount} onClick={() => step('next')}>
            <ChevronRight {...ICON} />
          </button>
          <span className="flex-1 text-center text-xs text-fg-3 tabular-nums">
            {surahInfo ? <>{ref.from === ref.to ? `Verse ${ref.from}` : `Verses ${ref.from}–${ref.to}`} of {surahInfo.verseCount}</> : ' '}
          </span>
          <button type="button" className={stepButton} aria-label="Remove the last verse" title="Remove the last verse" disabled={!quran || ref.to <= ref.from} onClick={() => step('shrink')}>
            <Minus {...ICON} />
          </button>
          <button type="button" className={stepButton} aria-label="Add the next verse" title="Add the next verse" disabled={!quran || !surahInfo || ref.to >= surahInfo.verseCount} onClick={() => step('extend')}>
            <Plus {...ICON} />
          </button>
        </div>
      )}

      {isCustom && (
        <div className="flex flex-col gap-3 animate-[pop_220ms_var(--ease-calm)]">
          <Field label="Arabic" htmlFor="custom-arabic">
            <textarea
              id="custom-arabic"
              lang="ar"
              dir="rtl"
              rows={3}
              value={custom.arabic}
              onChange={e => setCustom({ arabic: e.target.value })}
              className="w-full px-3 py-2 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 font-quran text-lg leading-8 text-fg resize-none focus:outline-none focus:ring-gold/60"
            />
          </Field>
          <Field label="Translation" htmlFor="custom-translation">
            <textarea
              id="custom-translation"
              rows={2}
              value={custom.translation}
              onChange={e => setCustom({ translation: e.target.value })}
              className="w-full px-3 py-2 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 text-[13px] text-fg resize-none focus:outline-none focus:ring-gold/60"
            />
          </Field>
          <div className="grid grid-cols-[1fr_96px] gap-2">
            <Field label="Source" htmlFor="custom-surah">
              <input id="custom-surah" type="text" value={custom.surah} onChange={e => setCustom({ surah: e.target.value })} className="h-9 px-3 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 text-[13px] text-fg focus:outline-none focus:ring-gold/60" />
            </Field>
            <Field label="Reference" htmlFor="custom-ref">
              <input id="custom-ref" type="text" value={custom.reference} placeholder="2:255" onChange={e => setCustom({ reference: e.target.value })} className="h-9 px-3 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 font-mono text-xs text-fg placeholder:text-fg-3 focus:outline-none focus:ring-gold/60" />
            </Field>
          </div>
        </div>
      )}
    </>
  );
}
