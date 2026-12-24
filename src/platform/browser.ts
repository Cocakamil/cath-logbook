/** Browser helpers shared by the Claude page and the Home Screen app. */
import { normaliseDraft } from '../model';
import type { Draft, PhotoSource } from './types';
import { UserError } from './types';

/** Shrinks to 1800 px JPEG. Redrawing also drops location and other hidden photo data. */
export async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { throw new UserError('That photo could not be read. Try a JPEG or PNG, or a screenshot of it.'); }
    const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
    if (!blob) throw new UserError('That photo could not be read. Try another one.');
    return blob;
  } finally { URL.revokeObjectURL(url); }
}
const VIDEO_LIMIT = 100e6;
export const isVideoFile = (f: File) => f.type.startsWith('video/') || (!f.type && /\.(mov|mp4|m4v)$/i.test(f.name));
export function checkVideo(f: File) {
  if (f.size > VIDEO_LIMIT) throw new UserError(`That video is ${Math.round(f.size / 1e6)} MB. The limit is ${VIDEO_LIMIT / 1e6} MB. Shorten it in the Photos app, then add it again.`);
}
/** A still from the start of the video. Null when the phone gives none in time: the video is kept all the same. */
export async function posterOf(video: Blob): Promise<Blob | null> {
  const url = URL.createObjectURL(video);
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  try {
    const drawn = new Promise<Blob | null>((resolve) => {
      v.onloadeddata = () => { v.currentTime = Math.min(0.1, (v.duration || 1) / 2); };
      v.onseeked = () => {
        const k = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight, 1));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k));
        c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
        c.toBlob(resolve, 'image/jpeg', 0.8);
      };
      v.onerror = () => resolve(null);
    });
    v.src = url; v.load();
    return await Promise.race([drawn, new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
  } catch { return null; } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
export function choose(source: PhotoSource, videos = false): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = source === 'video' ? 'video/*' : source === 'library' && videos ? 'image/*,video/*' : 'image/*';
    if (source !== 'library') input.setAttribute('capture', 'environment');
    else input.multiple = true;
    input.style.display = 'none';
    const done = (files: File[]) => { input.remove(); resolve(files); };
    input.addEventListener('change', () => done([...(input.files ?? [])]));
    input.addEventListener('cancel', () => done([]));
    document.body.appendChild(input);
    input.click();
  });
}

/** Opens the file chooser for one file. */
export function chooseFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    const done = (f: File | null) => { input.remove(); resolve(f); };
    input.addEventListener('change', () => done(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => done(null));
    document.body.appendChild(input);
    input.click();
  });
}

const DRAFT = 'cathlog-draft';
export const drafts = {
  async loadDraft() { try { return normaliseDraft(JSON.parse(localStorage.getItem(DRAFT) ?? 'null') as Draft | null); } catch { return null; } },
  async saveDraft(d: Draft | null) { try { if (d) localStorage.setItem(DRAFT, JSON.stringify(d)); else localStorage.removeItem(DRAFT); } catch { /* the draft is only a convenience */ } },
};
