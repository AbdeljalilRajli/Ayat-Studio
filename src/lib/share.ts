import { loadQuran, parseReference } from '../data/quran';
import { defaultSettings, withDefaults, type WallpaperSettings } from '../state/settings';

/*
 * A design travels inside the link itself, after the #, so sharing needs no server and
 * nothing is uploaded. Only what differs from the defaults is stored; a Quran verse is
 * stored as its reference and looked up again on the other side. Photos stay on the
 * device that added them: they would make the link megabytes long.
 */

const KEY = 'd';

type Shared = Partial<Record<keyof WallpaperSettings, unknown>> & { ref?: string };

function toBase64Url(bytes: Uint8Array) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string) {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

const canCompress = typeof CompressionStream !== 'undefined';

export async function encodeDesign(settings: WallpaperSettings): Promise<string> {
  const shared: Shared = {};
  for (const key of Object.keys(settings) as (keyof WallpaperSettings)[]) {
    if (key === 'backgroundImage' || key === 'verse') continue;
    if (key === 'customVerse' && settings.verseMode !== 'custom') continue;
    if (JSON.stringify(settings[key]) !== JSON.stringify(defaultSettings[key])) shared[key] = settings[key];
  }
  if (settings.verseMode === 'quran') shared.ref = settings.verse.reference;

  const json = new TextEncoder().encode(JSON.stringify(shared));
  // A leading digit says how the rest is packed: 1 deflate, 0 plain.
  return canCompress
    ? '1' + toBase64Url(await pipe(json, new CompressionStream('deflate-raw')))
    : '0' + toBase64Url(json);
}

export async function decodeDesign(code: string): Promise<WallpaperSettings> {
  const bytes = fromBase64Url(code.slice(1));
  const json = code[0] === '1' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
  const { ref, ...rest } = JSON.parse(new TextDecoder().decode(json)) as Shared;

  const settings = withDefaults(rest as Partial<WallpaperSettings>);
  if (ref) {
    const r = parseReference(ref);
    const verse = r && (await loadQuran()).passage(r.surah, r.from, r.to);
    if (verse) settings.verse = verse;
  }
  return settings;
}

export async function shareUrl(settings: WallpaperSettings) {
  const url = new URL(window.location.href);
  url.hash = `${KEY}=${await encodeDesign(settings)}`;
  return url.toString();
}

/** The design in the current address, if any. */
export function sharedCode(): string | null {
  const m = window.location.hash.match(new RegExp(`^#${KEY}=([01][\\w-]+)$`));
  return m ? m[1] : null;
}

export function clearSharedCode() {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}
