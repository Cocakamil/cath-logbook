/**
 * Backup file: one JSON record per line, so a logbook with hundreds of photos is written and read piece by piece.
 * header, then each case followed by its photos, then an end line that proves the file is whole.
 */
import { DEFAULT_SETTINGS, isVideo, normaliseCase, normaliseSettings, type Case, type Settings } from './model';
import type { Store } from './platform/types';
import { UserError } from './platform/types';

const FORMAT = 'cath-logbook-backup';
type Line =
  | { kind: 'header'; format: string; version: 1; made: string; cases: number }
  | { kind: 'settings'; settings: Settings }
  | { kind: 'case'; case: Case }
  /** a video is spread over several lines, numbered by `piece` */
  | { kind: 'photo'; ref: string; type: string; data: string; piece?: number; pieces?: number }
  | { kind: 'end'; cases: number; photos: number };

async function toBase64(b: Blob): Promise<string> {
  const bytes = new Uint8Array(await b.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromBase64(data: string, type: string): Blob {
  const s = atob(data);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return new Blob([bytes], { type });
}

const PIECE = 3 << 20;

export type Made = { file: Blob; cases: number; photos: number; videos: number; leftOut: number; unreadable: number };
export async function makeBackup(store: Pick<Store, 'readPhoto'>, cases: Case[], settings: Settings, onStep: (done: number, all: number) => void = () => {}, withVideos = true): Promise<Made> {
  const parts: Blob[] = [];
  const add = (l: Line) => parts.push(new Blob([JSON.stringify(l) + '\n']));
  add({ kind: 'header', format: FORMAT, version: 1, made: new Date().toISOString(), cases: cases.length });
  add({ kind: 'settings', settings });
  const wanted = (c: Case) => c.photos.filter((r) => withVideos || !isVideo(r));
  const all = cases.reduce((n, c) => n + wanted(c).length, 0);
  const leftOut = cases.reduce((n, c) => n + c.photos.length, 0) - all;
  let photos = 0, videos = 0, unreadable = 0;
  for (const c of cases) {
    add({ kind: 'case', case: c });
    for (const ref of wanted(c)) {
      try {
        const b = await store.readPhoto(ref);
        if (isVideo(ref)) {
          const pieces = Math.ceil(b.size / PIECE);
          for (let i = 0; i < pieces; i++) add({ kind: 'photo', ref, type: b.type, piece: i, pieces, data: await toBase64(b.slice(i * PIECE, (i + 1) * PIECE)) });
          videos++;
        } else { add({ kind: 'photo', ref, type: b.type, data: await toBase64(b) }); photos++; }
      } catch { unreadable++; }
      onStep(photos + videos + unreadable, all);
    }
  }
  add({ kind: 'end', cases: cases.length, photos: photos + videos });
  return { file: new Blob(parts, { type: 'application/json' }), cases: cases.length, photos, videos, leftOut, unreadable };
}

async function* lines(file: Blob): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let rest: string[] = [];
  const step = 1 << 20;
  for (let at = 0; at < file.size; at += step) {
    const text = decoder.decode(await file.slice(at, at + step).arrayBuffer(), { stream: true });
    const pieces = text.split('\n');
    for (let i = 0; i < pieces.length - 1; i++) { yield rest.join('') + pieces[i]; rest = []; }
    rest.push(pieces[pieces.length - 1]);
  }
  const last = rest.join('') + decoder.decode();
  if (last) yield last;
}

const okCase = (c: unknown): c is Case => {
  const x = c as Case;
  return !!x && typeof x.id === 'string' && /^[\w-]{1,80}$/.test(x.id) && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && Array.isArray(x.procedures) && x.procedures.every((p) => typeof p === 'string');
};

export type Restored = { added: number; updated: number; skipped: number; photos: number; videos: number; missing: number };
/** Adds what is missing. A case already here is replaced only by a newer version, so restoring twice does no harm. */
export async function restoreBackup(store: Pick<Store, 'writePhoto' | 'deletePhoto' | 'saveCase' | 'saveSettings' | 'canVideo'>, file: Blob, here: Case[], settings: Settings): Promise<Restored> {
  // First pass: is this a whole backup? Nothing is written before that is known.
  const notOurs = () => new UserError('This is not a Cath Logbook backup file.');
  let first = true, end: Extract<Line, { kind: 'end' }> | null = null, seen = 0;
  for await (const text of lines(file)) {
    if (first) {
      let h: Line; try { h = JSON.parse(text) as Line; } catch { throw notOurs(); }
      if (h.kind !== 'header' || h.format !== FORMAT) throw notOurs();
      if (h.version !== 1) throw new UserError('This backup was made by a newer version of the app. Update the app first.');
      first = false;
    } else if (text.startsWith('{"kind":"case"')) seen++;
    else if (text.startsWith('{"kind":"end"')) { try { end = JSON.parse(text) as typeof end; } catch { /* cut off */ } }
  }
  if (first) throw notOurs();
  const tail = end as Extract<Line, { kind: 'end' }> | null;
  if (!tail || tail.cases !== seen) throw new UserError('This backup file is incomplete. Make a new backup and try again. Nothing was changed.');

  const known = new Map(here.map((c) => [c.id, c]));
  const out: Restored = { added: 0, updated: 0, skipped: 0, photos: 0, videos: 0, missing: 0 };
  let film: Blob[] = [];
  let open: { record: Case; old: Case | undefined; refs: Map<string, string> } | null = null;
  const undo = async () => { if (open) await Promise.all([...open.refs.values()].map((r) => store.deletePhoto(r).catch(() => {}))); };
  const flush = async () => {
    if (!open) return;
    const { record, old, refs } = open;
    const photos = record.photos.map((r) => refs.get(r)).filter((r): r is string => !!r);
    out.missing += record.photos.length - photos.length;
    await store.saveCase({ ...record, photos });
    if (old) { out.updated++; await Promise.all(old.photos.map((r) => store.deletePhoto(r).catch(() => {}))); } else out.added++;
    const videos = [...refs].filter(([from]) => isVideo(from)).length;
    out.videos += videos; out.photos += photos.length - videos;
    open = null;
  };
  try {
    for await (const text of lines(file)) {
      const l = JSON.parse(text) as Line;
      if (l.kind === 'case') {
        await flush();
        if (!okCase(l.case)) { out.skipped++; continue; }
        const record = normaliseCase(l.case);
        const old = known.get(record.id);
        if (old && old.updatedAt >= record.updatedAt) { out.skipped++; continue; }
        open = { record, old, refs: new Map() };
      } else if (l.kind === 'photo') {
        if (open && l.pieces && store.canVideo && /^video\//.test(l.type) && open.record.photos.includes(l.ref)) {
          if (l.piece === 0) film = [];
          if (l.piece === film.length) film.push(fromBase64(l.data, ''));
          if (film.length === l.pieces) { const whole = new Blob(film, { type: l.type }); film = []; open.refs.set(l.ref, await store.writePhoto(whole)); }
        } else if (open && /^image\//.test(l.type) && open.record.photos.includes(l.ref)) open.refs.set(l.ref, await store.writePhoto(fromBase64(l.data, l.type)));
      } else if (l.kind === 'settings' && !here.length && JSON.stringify(settings) === JSON.stringify(DEFAULT_SETTINGS)) {
        await store.saveSettings({ ...normaliseSettings(l.settings), lock: false });
      } else if (l.kind === 'end') await flush();
    }
  } catch (e) {
    await undo();
    const n = out.added + out.updated;
    throw new UserError(`${e instanceof UserError ? e.message : 'The restore stopped early.'} ${n ? `${n} ${n === 1 ? 'case was' : 'cases were'} restored before that. ` : ''}You can run it again safely.`);
  }
  return out;
}
