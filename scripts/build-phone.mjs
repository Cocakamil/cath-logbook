// Builds the Home Screen app into docs/, the folder GitHub Pages serves.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const env = { ...process.env, EXPO_PUBLIC_TARGET: 'phone', EXPO_PUBLIC_VERSION: JSON.parse(readFileSync('app.json', 'utf8')).expo.version, EXPO_PUBLIC_BUILD: new Date().toISOString() };
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--clear', '--output-dir', 'dist-phone'], { stdio: 'inherit', env });
execFileSync('node', ['scripts/phone-site.mjs'], { stdio: 'inherit', env });
