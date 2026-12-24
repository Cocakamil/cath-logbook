// Writes docs/ and the same files at the top of the repository: the static files for the Home Screen app. They hold the app only, never a case.
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const dir = 'dist-phone/_expo/static/js/web/';
const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
if (files.length !== 1) throw new Error(`Expected one script, found ${files.length}`);
rmSync('docs', { recursive: true, force: true });
mkdirSync('docs');
copyFileSync(dir + files[0], 'docs/app.js');
for (const n of [180, 512]) copyFileSync(`assets/icon-${n}.png`, `docs/icon-${n}.png`);
// connect-src 'self' means the browser itself refuses to send anything to another address
writeFileSync('docs/index.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' blob: data:; media-src blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; form-action 'none'; base-uri 'none'">
<title>Cath Logbook</title>
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Cath Logbook">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#F7F1E7">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1D1A1A">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-180.png">
<style>
html,body,#root{height:100%}
body{margin:0;overflow:hidden;background:light-dark(#F7F1E7,#1D1A1A);font-family:system-ui,-apple-system,sans-serif}
:root{color-scheme:light dark}
#root{display:flex}
/* iPhone (iOS 26 and later) blurs the top of an installed web app, down over the first line of text, unless a solid, full-width
   fixed box is found 4 px below the top edge. The box must be taller than 10 px for its colour to be read. It cannot be sized by
   the safe area alone: with the default status bar the page starts below the clock and that inset is 0.
   https://github.com/rexdotsh/ios-pwa-top-blur */
#top{position:fixed;top:0;left:0;right:0;height:max(12px,env(safe-area-inset-top));background-color:light-dark(#F7F1E7,#1D1A1A);z-index:2147483647;pointer-events:none}
input:focus-visible,textarea:focus-visible{outline:none}
:is(button,a,[role],input[type=date]):focus-visible{outline:3px solid light-dark(#6B1E2E,#D8C3A0);outline-offset:2px}
</style>
</head>
<body>
<div id="top"></div>
<div id="root"></div>
<script src="app.js"></script>
</body>
</html>
`);
writeFileSync('docs/manifest.webmanifest', JSON.stringify({
  name: 'Cath Logbook', short_name: 'Cath Logbook', id: './', start_url: './', scope: './', display: 'standalone', background_color: '#F7F1E7', theme_color: '#F7F1E7',
  icons: [{ src: 'icon-180.png', sizes: '180x180', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }],
}, null, 2));
writeFileSync('docs/.nojekyll', '');
writeFileSync('docs/version.json', JSON.stringify({ version: process.env.EXPO_PUBLIC_VERSION, build: process.env.EXPO_PUBLIC_BUILD }));
const assets = ['index.html', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
const version = createHash('sha256').update(assets.map((f) => createHash('sha256').update(readFileSync('docs/' + f)).digest('hex')).join()).digest('hex').slice(0, 12);
// A new build changes this file, which is what makes installed phones fetch the update.
writeFileSync('docs/sw.js', `const CACHE = 'cath-logbook-${version}';
const FILES = ${JSON.stringify(['./', ...assets.slice(1)])};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('cath-logbook-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.includes('version.json')) return;
  const wanted = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(wanted, { ignoreSearch: true })).then((hit) => hit ?? fetch(e.request)));
});
`);
// GitHub Pages can serve either docs/ or the top folder. The same files in both keep one address working whichever is chosen.
for (const f of readdirSync('docs')) copyFileSync('docs/' + f, f);
console.log('docs/ and top folder', version);
