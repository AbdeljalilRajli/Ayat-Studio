import { withDefaults, type WallpaperSettings } from './settings';

/*
 * Saved designs live in IndexedDB, which has room for uploaded photos.
 * The design in progress is autosaved to localStorage so a reload picks up where you left off.
 */

export interface SavedDesign {
  id: string;
  createdAt: number;
  settings: WallpaperSettings;
  /** Small JPEG of the design, for the list. */
  thumbnail: string;
}

const DB = 'ayat-studio';
const STORE = 'designs';
const LAST_KEY = 'ayat-studio:last';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).finally(() => db.close()) as Promise<T>;
}

export async function listDesigns(): Promise<SavedDesign[]> {
  const all = await tx<SavedDesign[]>('readonly', s => s.getAll());
  return all
    .map(d => ({ ...d, settings: withDefaults(d.settings) }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveDesign(settings: WallpaperSettings, thumbnail: string): Promise<SavedDesign> {
  const design: SavedDesign = { id: crypto.randomUUID(), createdAt: Date.now(), settings, thumbnail };
  await tx('readwrite', s => s.put(design));
  return design;
}

export async function deleteDesign(id: string): Promise<void> {
  await tx('readwrite', s => s.delete(id));
}

export function loadLastSettings(): WallpaperSettings | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    return raw ? withDefaults(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Large photos can exceed the localStorage quota; then the design is kept without its photo. */
export function storeLastSettings(settings: WallpaperSettings) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(settings));
  } catch {
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({ ...settings, backgroundImage: null }));
    } catch {
      // Storage unavailable (private mode); nothing to do.
    }
  }
}
