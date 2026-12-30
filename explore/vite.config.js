import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
const hash = (names) => names.reduce((q, f) => q.update(fs.readFileSync(f)), createHash('sha256')).digest('hex').slice(0, 10);
const DATA = 'explore-data-' + hash(fs.readdirSync('public/m').sort().map((f) => 'public/m/' + f));
/** Lists the built files for the service worker, and names the caches after their contents so a release replaces the old one. */
const offline = { name: 'offline', closeBundle() {
	const d = 'dist/', a = fs.readdirSync(d + 'assets').map((f) => './assets/' + f), t = fs.readdirSync(d + 't').map((f) => './t/' + f), f = fs.readdirSync(d + 'fonts').map((x) => './fonts/' + x), list = [...a, ...t, ...f, './cap.webp', './icon-192.png', './manifest.webmanifest', './ATTRIBUTION.txt'];
	fs.writeFileSync(d + 'files.json', JSON.stringify(list)); const shell = hash([d + 'index.html', ...list.map((f) => d + f.slice(2))]);
	const sw = fs.readFileSync(d + 'sw.js', 'utf8'); fs.writeFileSync(d + 'sw.js', sw.replace('explore-shell-1', 'explore-shell-' + shell).replace('explore-data-1', DATA).replace('SCANS = []', 'SCANS = ' + JSON.stringify(fs.readdirSync('public/m').map((x) => './m/' + x))));
} };
const sizes = Object.fromEntries(fs.readdirSync('public/m').map((f) => [f.replace('.bin', ''), fs.statSync('public/m/' + f).size]));
export default defineConfig({ base: './', define: { __PATH__: false, __DATA__: JSON.stringify(DATA), __SIZES__: JSON.stringify(sizes) }, plugins: [offline], build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000,
	// One code file. In pieces, a page still open when a release went out asked for pieces the server no longer had, and the built models did not open.
	rollupOptions: { output: { inlineDynamicImports: true } } } });
