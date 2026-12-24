import type { Case, Settings } from '../model';
export type Loaded = { cases: Case[]; settings: Settings; confirmed: boolean };
export type Draft = { value: Case; isNew: boolean; added: string[]; removed: string[] };
export type PhotoSource = 'camera' | 'library';
export class UserError extends Error {}
export interface Store {
  /** false when nothing typed here will be kept */
  readonly persistent: boolean;
  readonly canLock: boolean;
  /** backup files hold cases, settings and photos */
  readonly canBackup: boolean;
  /** true where this device holds the only copy */
  readonly backupReminder: boolean;
  /** false when opened in a browser tab, whose storage the Home Screen app would not see */
  readonly installed: boolean;
  /** where the records live, in words shown in Settings */
  readonly place: string;
  open(onData: (d: Loaded) => void, onError: (message: string) => void): () => void;
  saveCase(c: Case): Promise<void>;
  deleteCase(id: string): Promise<void>;
  saveSettings(s: Settings): Promise<void>;
  addPhotos(source: PhotoSource): Promise<string[]>;
  photoUri(ref: string): string | Promise<string>;
  readPhoto(ref: string): Promise<Blob>;
  writePhoto(blob: Blob): Promise<string>;
  saveFile(filename: string, data: string | Blob): Promise<boolean>;
  pickBackup(): Promise<Blob | null>;
  deletePhoto(ref: string): Promise<void>;
  loadDraft(): Promise<Draft | null>;
  saveDraft(d: Draft | null): Promise<void>;
  unlock(): Promise<boolean>;
}
