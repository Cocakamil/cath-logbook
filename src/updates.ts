/** Version checks for the Home Screen build. The new files are fetched in the background and used after a reload. */
export const BUILD = process.env.EXPO_PUBLIC_BUILD ?? '';
export const VERSION = process.env.EXPO_PUBLIC_VERSION ?? '';
export const selfUpdating = process.env.EXPO_PUBLIC_TARGET === 'phone' && typeof navigator !== 'undefined' && !!navigator.serviceWorker;

let ready = false;
const watchers = new Set<() => void>();
export const watchReady = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
export const isReady = () => ready;
let registration: Promise<ServiceWorkerRegistration> | null = null;

if (selfUpdating) {
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) { ready = true; watchers.forEach((f) => f()); }
    controlled = true; // the first change is the first install, every later one is an update
  });
  registration = navigator.serviceWorker.register('./sw.js');
  registration.then((r) => {
    // iPhone keeps the app asleep for days, so look for a new version each time it comes back
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); });
  }).catch(() => {});
}

export type Status = 'current' | 'ready' | 'soon' | 'offline';
export async function checkForUpdate(): Promise<Status> {
  if (ready) return 'ready';
  let latest: string;
  try {
    const r = await fetch(`./version.json?at=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!r.ok) return 'offline';
    latest = String(((await r.json()) as { build?: unknown }).build);
  } catch { return 'offline'; }
  if (latest === BUILD) return 'current';
  await (await registration)?.update().catch(() => {});
  // the download is about 1 MB: give it half a minute before saying "soon"
  await new Promise<void>((done) => {
    if (ready) return done();
    const stop = watchReady(() => { stop(); clearTimeout(timer); done(); });
    const timer = setTimeout(() => { stop(); done(); }, 30000);
  });
  return ready ? 'ready' : 'soon';
}
