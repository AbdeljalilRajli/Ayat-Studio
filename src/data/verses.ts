export interface Verse {
  /** `q:<surah>:<verse>` or `q:<surah>:<from>-<to>` for Quran text, `custom` for the user's own. */
  id: string;
  arabic: string;
  translation: string;
  /** Surah name in English transliteration, or the user's own label. */
  surah: string;
  /** `2:255` or `94:5-6`. */
  reference: string;
}
