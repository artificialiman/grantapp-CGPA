import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
/** Lists the built files for the service worker, and names the caches after their contents so a release replaces the old one. */
const offline = { name: 'offline', closeBundle() {
	const d = 'dist/', a = fs.readdirSync(d + 'assets').map((f) => './assets/' + f), t = fs.readdirSync(d + 't').map((f) => './t/' + f), list = [...a, ...t, './cap.webp', './icon-192.png', './manifest.webmanifest'];
	fs.writeFileSync(d + 'files.json', JSON.stringify(list)); const h = (fs2) => fs2.reduce((q, f) => q.update(fs.readFileSync(f)), createHash('sha256')).digest('hex').slice(0, 10), shell = h([d + 'index.html', ...list.map((f) => d + f.slice(2))]), data = h(fs.readdirSync(d + 'm').map((f) => d + 'm/' + f));
	const sw = fs.readFileSync(d + 'sw.js', 'utf8'); fs.writeFileSync(d + 'sw.js', sw.replace('explore-shell-1', 'explore-shell-' + shell).replace('explore-data-1', 'explore-data-' + data));
} };
export default defineConfig({ base: './', plugins: [offline], build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 1000 } });
