/** Home Screen app: cases and photos live in this phone's own storage (IndexedDB). Nothing is sent anywhere. */
import { DEFAULT_SETTINGS, isVideo, newId, normaliseCase, type Case, type Settings } from '../model';
import { checkVideo, choose, chooseFile, drafts, isVideoFile, posterOf, shrink } from './browser';
import { UserError, type Loaded, type Store } from './types';

let opening: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('cath-logbook', 1);
    r.onupgradeneeded = () => { for (const s of ['cases', 'meta', 'photos']) r.result.createObjectStore(s); };
    r.onsuccess = () => {
      // iPhone may close the connection while the app sleeps: the next call opens it again
      r.result.onclose = () => { opening = null; };
      r.result.onversionchange = () => { r.result.close(); opening = null; };
      resolve(r.result);
    };
    r.onerror = () => { opening = null; reject(r.error); };
  });
  return opening;
}
type Name = 'cases' | 'meta' | 'photos';
async function run<T>(name: Name, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const once = async () => {
    const tx = (await db()).transaction(name, mode, mode === 'readwrite' ? { durability: 'strict' } : undefined);
    return new Promise<T>((resolve, reject) => {
      const q = f(tx.objectStore(name));
      // a write counts only when its transaction has finished, not when the request returns
      tx.oncomplete = () => resolve(q.result);
      tx.onabort = () => reject(tx.error ?? q.error);
      tx.onerror = () => reject(tx.error ?? q.error);
    });
  };
  try { return await once(); } catch (e) {
    const kind = (e as DOMException | null)?.name;
    if (kind === 'QuotaExceededError') throw new UserError('This iPhone is out of space for the logbook. Free some space, then save again.');
    if (kind === 'InvalidStateError' || kind === 'UnknownError') { opening = null; try { return await once(); } catch { /* reported below */ } }
    throw new UserError(mode === 'readonly' ? 'The logbook could not be read. Close the app and open it again.' : 'This could not be saved on the iPhone. Try again.');
  }
}
const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

let notify: (d: Loaded) => void = () => {};
async function reload() {
  const [rows, saved] = await Promise.all([
    run<Case[]>('cases', 'readonly', (s) => s.getAll()),
    run<Partial<Settings> | undefined>('meta', 'readonly', (s) => s.get('settings')),
  ]);
  notify({ cases: rows.map((c) => normaliseCase(c)), settings: { ...DEFAULT_SETTINGS, ...(saved ?? {}) }, confirmed: true });
}
const urls = new Map<string, string>();
/** A photo is one row. A video is a head row and its pieces under `ref#0`, `ref#1`..., so the phone never holds all of it at once. */
type Row = { type: string; data: ArrayBuffer } | { type: string; pieces: number; poster: ArrayBuffer | null };
const PIECE = 4 << 20;

const standalone = () => typeof window !== 'undefined'
  && ((navigator as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches);

export const phoneStore: Store = {
  persistent: true,
  canLock: false,
  canBackup: true,
  canVideo: true,
  backupReminder: true,
  get installed() { return standalone(); },
  place: 'Cases, photos and videos are stored only on this iPhone. Removing the app from the Home Screen deletes them, so keep a recent backup.',
  open(onData, onError) {
    notify = onData;
    navigator.storage?.persist?.().catch(() => {});
    const load = () => reload().catch((e) => onError(e instanceof UserError ? e.message : 'The logbook could not be opened. Close the app and open it again.'));
    void load();
    return () => { notify = () => {}; };
  },
  async saveCase(c) { await run('cases', 'readwrite', (s) => s.put(plain(c), c.id)); await reload(); },
  async deleteCase(id) { await run('cases', 'readwrite', (s) => s.delete(id)); await reload(); },
  async saveSettings(v) { await run('meta', 'readwrite', (s) => s.put(plain(v), 'settings')); await reload(); },
  async addPhotos(source) {
    const refs: string[] = [];
    const files = await choose(source, true);
    try {
      for (const f of files) {
        if (isVideoFile(f)) { checkVideo(f); refs.push(await phoneStore.writePhoto(f.type ? f : new Blob([f], { type: 'video/quicktime' }))); }
        else refs.push(await phoneStore.writePhoto(await shrink(f)));
      }
    } catch (e) {
      await Promise.all(refs.map((r) => phoneStore.deletePhoto(r).catch(() => {})));
      throw e;
    }
    return refs;
  },
  photoUri(ref) {
    const known = urls.get(ref);
    if (known) return known;
    return phoneStore.readPhoto(ref).then((b) => { const u = urls.get(ref) ?? URL.createObjectURL(b); urls.set(ref, u); return u; });
  },
  async readPhoto(ref) {
    const row = await run<Row | undefined>('photos', 'readonly', (s) => s.get(ref));
    if (!row) throw new Error('missing photo');
    if ('data' in row) return new Blob([row.data], { type: row.type });
    const pieces: Blob[] = [];
    for (let i = 0; i < row.pieces; i++) {
      const piece = await run<ArrayBuffer | undefined>('photos', 'readonly', (s) => s.get(`${ref}#${i}`));
      if (!piece) throw new Error('missing piece');
      pieces.push(new Blob([piece]));
    }
    return new Blob(pieces, { type: row.type });
  },
  async posterUri(ref) {
    const known = urls.get(ref);
    if (known) return known;
    const row = await run<Row | undefined>('photos', 'readonly', (s) => s.get(ref));
    if (!row || 'data' in row || !row.poster) return null;
    const u = urls.get(ref) ?? URL.createObjectURL(new Blob([row.poster], { type: 'image/jpeg' }));
    urls.set(ref, u);
    return u;
  },
  async writePhoto(blob) {
    if (blob.type.startsWith('video/')) {
      const ref = `v-${newId()}`;
      const poster = await posterOf(blob);
      const pieces = Math.ceil(blob.size / PIECE);
      try {
        for (let i = 0; i < pieces; i++) {
          const piece = await blob.slice(i * PIECE, (i + 1) * PIECE).arrayBuffer();
          await run('photos', 'readwrite', (s) => s.put(piece, `${ref}#${i}`));
        }
        const head: Row = { type: blob.type, pieces, poster: poster ? await poster.arrayBuffer() : null };
        await run('photos', 'readwrite', (s) => s.put(head, ref));
      } catch (e) { await phoneStore.deletePhoto(ref).catch(() => {}); throw e; }
      return ref;
    }
    const ref = newId();
    const row = { type: blob.type, data: await blob.arrayBuffer() };
    await run('photos', 'readwrite', (s) => s.put(row, ref));
    return ref;
  },
  async deletePhoto(ref) {
    await run('photos', 'readwrite', (s) => s.delete(isVideo(ref) ? IDBKeyRange.bound(ref, `${ref}#\uffff`) : ref));
    const u = urls.get(ref);
    if (u) { URL.revokeObjectURL(u); urls.delete(ref); }
  },
  async saveFile(filename, data) {
    const type = filename.endsWith('.csv') ? 'text/csv' : filename.endsWith('.pdf') ? 'application/pdf' : 'application/json';
    const file = new File([data], filename, { type });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; } catch (e) {
        if ((e as DOMException).name === 'AbortError') return false;
        throw new UserError('The file could not be saved. Try again.');
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return true;
  },
  pickBackup: () => chooseFile('.json,application/json'),
  ...drafts,
  unlock: async () => true,
};
