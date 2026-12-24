/** The private database and file store of the Claude page this build is published to. */
import { DEFAULT_SETTINGS, newId, normaliseCase, normaliseSettings, type Case, type Settings } from '../model';
import { choose, chooseFile, drafts, shrink } from './browser';
import { UserError, type Loaded, type Store } from './types';

type Snap = { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } };
type Doc = { set(d: object): Promise<void>; delete(): Promise<void>; onSnapshot(n: (s: Snap) => void, e: (x: { code: string }) => void): () => void };
type DB = {
  doc(p: string): Doc;
  collection(p: string): { onSnapshot(n: (s: { docs: Snap[]; metadata: { fromCache: boolean } }) => void, e: (x: { code: string }) => void): () => void };
};
type Assets = { upload(b: Blob): Promise<{ id: string }>; delete(id: string): Promise<void> };
type Downloads = { save(r: { filename: string; data: string | Blob }): Promise<unknown> };
type Claude = { use(name: string): Promise<unknown> };
const claude = (globalThis as { claude?: Claude }).claude;

let db: DB | null = null;
let assets: Assets | null = null;
let downloads: Downloads | null = null;
let ready = false;
const memory = { cases: new Map<string, Case>(), settings: DEFAULT_SETTINGS, photos: new Map<string, string>() };
let emit: () => void = () => {};

const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

function readable(e: unknown): Error {
  const code = (e as { code?: string })?.code;
  if (code === 'quota_exceeded') return new UserError('Storage for this logbook is full. Export your cases, then remove some photos.');
  if (code === 'resource_exhausted') return new UserError('Too many changes at once. Wait a moment and try again.');
  return new UserError('This could not be saved. Check your connection and try again.');
}
/** One retry on a passing fault, as the store asks. */
async function attempt<T>(f: () => Promise<T>): Promise<T> {
  try { return await f(); } catch (e) {
    if ((e as { code?: string })?.code !== 'unavailable') throw readable(e);
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 600));
    try { return await f(); } catch (again) { throw readable(again); }
  }
}

export const pageStore: Store = {
  installed: true,
  backupReminder: false,
  canBackup: true,
  canVideo: false,
  posterUri: async () => null,
  get persistent() { return !ready || db !== null; },
  canLock: false,
  place: 'Cases and photos are stored in this private page in your Claude account. Only you can open it unless you share it.',
  open(onData, onError) {
    let live = true;
    const offs: (() => void)[] = [];
    let cases: Case[] | null = null;
    let settings: Settings | null = null;
    let confirmed = false;
    const push = () => { if (live && cases && settings) onData({ cases, settings, confirmed } satisfies Loaded); };
    const slow = setTimeout(() => { if (live && !confirmed && !(ready && !db)) onError('Still trying to reach your logbook. What you see may be out of date.'); }, 10000);
    (async () => {
      const use = async (n: string) => { try { return (await claude?.use(n)) ?? null; } catch { return null; } };
      const [a, b, c] = await Promise.all([use('db'), use('assets'), use('downloads')]);
      db = a as DB | null; assets = b as Assets | null; downloads = c as Downloads | null;
      ready = true;
      if (!live) return;
      if (!db) {
        clearTimeout(slow);
        emit = () => { cases = [...memory.cases.values()]; settings = memory.settings; confirmed = true; push(); };
        emit();
        return;
      }
      const fail = () => { clearTimeout(slow); if (live) onError('The connection to your logbook was lost. Close this page and open it again.'); };
      offs.push(db.collection('cases').onSnapshot((s) => {
        confirmed = !s.metadata.fromCache;
        if (confirmed) clearTimeout(slow);
        cases = s.docs.map((d) => normaliseCase({ ...(plain(d.data()) as Partial<Case>), id: d.id }));
        push();
      }, fail));
      offs.push(db.doc('meta/settings').onSnapshot((s) => {
        settings = normaliseSettings((s.exists ? plain(s.data()) : {}) as Partial<Settings>);
        push();
      }, fail));
    })();
    return () => { live = false; clearTimeout(slow); offs.forEach((f) => f()); };
  },
  async saveCase(c) {
    if (!db) { memory.cases.set(c.id, plain(c)); emit(); return; }
    await attempt(() => db!.doc(`cases/${c.id}`).set(plain(c)));
  },
  async deleteCase(id) {
    if (!db) { memory.cases.delete(id); emit(); return; }
    await attempt(() => db!.doc(`cases/${id}`).delete());
  },
  async saveSettings(s) {
    if (!db) { memory.settings = s; emit(); return; }
    await attempt(() => db!.doc('meta/settings').set(plain(s)));
  },
  async addPhotos(source) {
    const refs: string[] = [];
    const files = await choose(source);
    try {
      for (const file of files) {
        const blob = await shrink(file);
        if (assets) refs.push((await attempt(() => assets!.upload(blob))).id);
        else if (db) throw new UserError('Photos cannot be saved in this view. Open the logbook in the Claude app.');
        else { const id = newId(); memory.photos.set(id, URL.createObjectURL(blob)); refs.push(id); }
      }
    } catch (e) {
      // all or nothing: a half-finished upload would leave photos no case points to
      await Promise.all(refs.map((r) => pageStore.deletePhoto(r).catch(() => {})));
      throw e;
    }
    return refs;
  },
  photoUri: (ref) => memory.photos.get(ref) ?? `/_blob/${ref}`,
  async readPhoto(ref) {
    const url = memory.photos.get(ref) ?? `/_blob/${ref}`;
    try {
      const r = await fetch(url);
      const blob = await r.blob();
      if (r.ok && blob.type.startsWith('image/')) return blob;
    } catch { /* fall through: the frame may allow pictures but not fetch */ }
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
    if (!blob) throw new Error('unreadable photo');
    return blob;
  },
  async writePhoto(blob) {
    if (assets) return (await attempt(() => assets!.upload(blob))).id;
    if (db) throw new UserError('Photos cannot be saved in this view. Open the logbook in the Claude app.');
    const id = newId(); memory.photos.set(id, URL.createObjectURL(blob)); return id;
  },
  async saveFile(filename, data) {
    if (!downloads) throw new UserError('Files cannot be saved in this view. Open the logbook in the Claude app or a browser.');
    try { await downloads.save({ filename, data }); return true; } catch (e) {
      if ((e as { code?: string })?.code === 'declined') return false;
      throw new UserError('The file could not be saved here. Try again, or open the logbook in a browser.');
    }
  },
  pickBackup: () => chooseFile('.json,application/json'),
  async deletePhoto(ref) { if (assets) await attempt(() => assets!.delete(ref)); else memory.photos.delete(ref); },
  ...drafts,
  unlock: async () => true,
};
