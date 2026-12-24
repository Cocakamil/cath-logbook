/** iPhone storage: SQLite for records, the app's documents folder for photos. Nothing leaves the device. */
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Sharing from 'expo-sharing';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { newId, normaliseCase, normaliseDraft, normaliseSettings, type Case, type Settings } from '../model';
import { UserError, type Draft, type Loaded, type Store } from './types';

let dbPromise: Promise<SQLiteDatabase> | null = null;
function db() {
  dbPromise ??= (async () => {
    const d = await openDatabaseAsync('cathlog.db');
    await d.execAsync(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY NOT NULL, date TEXT NOT NULL, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);`);
    return d;
  })().catch((e) => { dbPromise = null; throw e; });
  return dbPromise;
}
async function readMeta<T>(key: string): Promise<T | null> {
  const row = await (await db()).getFirstAsync<{ body: string }>('SELECT body FROM meta WHERE key = ?', key);
  return row ? (JSON.parse(row.body) as T) : null;
}
async function writeMeta(key: string, value: unknown) {
  await (await db()).runAsync('INSERT OR REPLACE INTO meta (key, body) VALUES (?, ?)', key, JSON.stringify(value));
}
/** Photos are stored by file name because the app's folder path changes when the app is updated. */
function photoDir() {
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

let notify: (d: Loaded) => void = () => {};
async function reload() {
  const rows = await (await db()).getAllAsync<{ body: string }>('SELECT body FROM cases ORDER BY date DESC');
  const settings = normaliseSettings(await readMeta<Partial<Settings>>('settings'));
  notify({ cases: rows.map((r) => normaliseCase(JSON.parse(r.body))), settings, confirmed: true });
}

export const store: Store = {
  persistent: true,
  canLock: true,
  // the iPhone's own backup covers the installed app
  canBackup: false,
  canVideo: false,
  posterUri: async () => null,
  backupReminder: false,
  installed: true,
  place: 'Cases and photos are stored only on this iPhone. They are included in your iPhone backup if backups are on.',
  open(onData, onError) {
    notify = onData;
    reload().catch(() => onError('The logbook could not be opened. Close the app and open it again.'));
    return () => { notify = () => {}; };
  },
  async saveCase(c: Case) {
    await (await db()).runAsync('INSERT OR REPLACE INTO cases (id, date, body) VALUES (?, ?, ?)', c.id, c.date, JSON.stringify(c));
    await reload();
  },
  async deleteCase(id) {
    await (await db()).runAsync('DELETE FROM cases WHERE id = ?', id);
    await reload();
  },
  async saveSettings(s) {
    await writeMeta('settings', s);
    await reload();
  },
  async addPhotos(source) {
    let result: ImagePicker.ImagePickerResult;
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) throw new UserError('Camera access is off. Turn it on in iPhone Settings, under this app, or choose a photo from your library.');
      result = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.7, exif: false });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.7, exif: false, allowsMultipleSelection: true });
    }
    if (result.canceled) return [];
    const names: string[] = [];
    for (const asset of result.assets) {
      const ext = /\.(\w{3,4})$/.exec(asset.uri)?.[1]?.toLowerCase() ?? 'jpg';
      const name = `${newId()}.${ext}`;
      await new File(asset.uri).copy(new File(photoDir(), name));
      names.push(name);
    }
    return names;
  },
  photoUri: (ref) => new File(photoDir(), ref).uri,
  async deletePhoto(ref) {
    const f = new File(photoDir(), ref);
    if (f.exists) f.delete();
  },
  async readPhoto() { throw new Error('not used on the installed app'); },
  async writePhoto() { throw new Error('not used on the installed app'); },
  pickBackup: async () => null,
  async saveFile(filename, data) {
    const f = new File(Paths.cache, filename);
    if (f.exists) f.delete();
    f.create();
    await f.write(String(data));
    try {
      await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
    } finally {
      if (f.exists) f.delete();
    }
    return true;
  },
  loadDraft: async () => normaliseDraft(await readMeta<Draft>('draft')),
  saveDraft: (d) => writeMeta('draft', d),
  async unlock() {
    if ((await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE) return true;
    return (await LocalAuthentication.authenticateAsync({ promptMessage: 'Open your logbook' })).success;
  },
};
