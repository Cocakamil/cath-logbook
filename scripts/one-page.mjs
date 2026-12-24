// Folds the web export into one HTML file that can be published as a private Claude page.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dir = 'dist/_expo/static/js/web/';
const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
if (files.length !== 1) throw new Error(`Expected one script, found ${files.length}`);
const js = readFileSync(dir + files[0], 'utf8').replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Cath Logbook</title>
<meta name="claude:search" content="A private logbook app for interventional cardiology. A person registers coronary angiography, PCI, valve, structural, peripheral and circulatory support cases, marks narrowings on a coronary diagram, adds photos, searches cases, follows training targets and exports a spreadsheet. Looks like an iPhone app, with Cases, Totals and Settings tabs. Also called a cath lab logbook, procedure log or case registry.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>
html,body,#root{height:100%}
body{margin:0;overflow:hidden;background:light-dark(#F7F1E7,#1D1A1A);font-family:system-ui,-apple-system,sans-serif}
:root{color-scheme:light dark}:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
#root{display:flex}
input:focus-visible,textarea:focus-visible{outline:none}
:is(button,a,[role],input[type=date]):focus-visible{outline:3px solid light-dark(#6B1E2E,#D8C3A0);outline-offset:2px}
</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`;
writeFileSync('dist/logbook.html', html);
console.log(`dist/logbook.html ${(html.length / 1e6).toFixed(2)} MB`);
