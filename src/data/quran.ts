import type { Verse } from './verses';

/**
 * The full Quran, bundled as static JSON (built by scripts/build-quran.mjs) and
 * fetched only when it's first needed, so the editor opens instantly.
 */

interface RawSurah {
  n: number;
  ar: string;
  en: string;
  meaning: string;
  verses: [arabic: string, english: string][];
}

export interface Surah {
  number: number;
  arabicName: string;
  name: string;
  meaning: string;
  verseCount: number;
}

export interface Quran {
  source: string;
  surahs: Surah[];
  /** Verses `from..to` (1-based, inclusive) of a surah, joined into one passage. */
  passage: (surah: number, from: number, to?: number) => Verse | null;
  search: (query: string, limit?: number) => Verse[];
}

let loading: Promise<Quran> | null = null;

export function loadQuran(): Promise<Quran> {
  loading ??= fetch('/quran/quran.json')
    .then(r => {
      if (!r.ok) throw new Error(`Could not load the Quran text (${r.status})`);
      return r.json() as Promise<{ source: string; surahs: RawSurah[] }>;
    })
    .then(build)
    .catch(err => {
      loading = null;
      throw err;
    });
  return loading;
}

export function parseReference(reference: string): { surah: number; from: number; to: number } | null {
  const m = reference.match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?$/);
  if (!m) return null;
  const surah = Number(m[1]);
  const from = Number(m[2]);
  const to = m[3] ? Number(m[3]) : from;
  return { surah, from: Math.min(from, to), to: Math.max(from, to) };
}

/** Arabic without vowel marks, Quranic annotation signs or letter variants, for matching what people type. */
function normalizeArabic(text: string) {
  return text
    .normalize('NFC')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Transliterations vary (Baqara, Baqarah, al-Baqarah), so compare a loose skeleton. */
function normalizeName(text: string) {
  return text
    .toLowerCase()
    .replace(/^(surah|sura|surat)\s+/, '')
    .replace(/[^a-z]/g, '')
    .replace(/^(al|an|ar|as|ash|at|az|ad|adh)(?=[a-z]{3})/, '')
    // Long vowels are spelled many ways: Yaseen / Yasin, Ibraaheem / Ibrahim.
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/(.)\1+/g, '$1')
    .replace(/h$/, '');
}

const hasArabic = (s: string) => /[\u0600-\u06FF]/.test(s);

function build(data: { source: string; surahs: RawSurah[] }): Quran {
  const raw = data.surahs;
  const surahs: Surah[] = raw.map(s => ({
    number: s.n,
    arabicName: s.ar,
    name: s.en,
    meaning: s.meaning,
    verseCount: s.verses.length,
  }));

  // Built once, on the first search.
  let index: { surah: number; verse: number; ar: string; en: string }[] | null = null;
  const getIndex = () =>
    (index ??= raw.flatMap(s =>
      s.verses.map(([a, e], i) => ({ surah: s.n, verse: i + 1, ar: normalizeArabic(a), en: e.toLowerCase() })),
    ));
  const surahKeys = raw.map(s => ({ n: s.n, key: normalizeName(s.en), meaning: s.meaning.toLowerCase() }));

  const passage = (surahNumber: number, from: number, to = from): Verse | null => {
    const s = raw[surahNumber - 1];
    if (!s || from < 1 || to > s.verses.length || from > to) return null;
    const picked = s.verses.slice(from - 1, to);
    const reference = from === to ? `${s.n}:${from}` : `${s.n}:${from}-${to}`;
    return {
      id: `q:${reference}`,
      arabic: picked.map(v => v[0]).join(' '),
      translation: picked.map(v => v[1]).join(' '),
      surah: s.en,
      reference,
    };
  };

  const search = (query: string, limit = 60): Verse[] => {
    const q = query.trim();
    if (!q) return [];

    // "2:255", "2 255", "94:5-6"
    const ref = parseReference(q);
    if (ref) {
      const exact = passage(ref.surah, ref.from, ref.to);
      return exact ? [exact] : [];
    }

    // A surah number on its own lists that surah.
    if (/^\d{1,3}$/.test(q)) {
      const s = raw[Number(q) - 1];
      return s ? s.verses.slice(0, limit).map((_, i) => passage(s.n, i + 1)!) : [];
    }

    const results: Verse[] = [];
    if (hasArabic(q)) {
      const needle = normalizeArabic(q);
      for (const v of getIndex()) {
        if (v.ar.includes(needle)) results.push(passage(v.surah, v.verse)!);
        if (results.length >= limit) break;
      }
      return results;
    }

    // A surah name ("baqarah", "the cow") lists that surah's verses first.
    const nameKey = normalizeName(q);
    const lower = q.toLowerCase();
    const named = nameKey.length >= 3
      ? surahKeys.filter(s => s.key.startsWith(nameKey) || s.meaning === lower || s.meaning === `the ${lower}`)
      : [];
    for (const s of named) {
      for (let i = 1; i <= raw[s.n - 1].verses.length && results.length < limit; i++) results.push(passage(s.n, i)!);
    }

    // Every word of the query must appear in the translation.
    const words = lower.split(/\s+/).filter(w => w.length > 1);
    if (words.length) {
      for (const v of getIndex()) {
        if (results.length >= limit) break;
        if (words.every(w => v.en.includes(w)) && !named.some(s => s.n === v.surah)) {
          results.push(passage(v.surah, v.verse)!);
        }
      }
    }
    return results;
  };

  return { source: data.source, surahs, passage, search };
}
