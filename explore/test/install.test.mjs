import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.location = { pathname: '/' }; globalThis.addEventListener = () => {};
const { steps, SITE } = await import('../src/install.js');
test('each browser gets the steps that exist on it', () => {
	assert.match(steps('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari', true), /Share/);
	assert.match(steps('Mozilla/5.0 (Macintosh) Safari', true), /Share/); // an iPad says it is a Mac
	assert.match(steps('Mozilla/5.0 (Linux; Android 11) Chrome/120', true), /three dots/);
	assert.match(steps('Mozilla/5.0 (Linux; Android 11; wv) Chrome/120', true), /inside another app/);
});
test('the manifest names the app and its icons exist at the sizes it gives', () => {
	const m = JSON.parse(fs.readFileSync(new URL('../public/manifest.webmanifest', import.meta.url)));
	assert.equal(m.name, 'grantedsystems'); assert.ok(m.icons.some((i) => i.purpose === 'maskable')); assert.ok(SITE.startsWith('https://grantedsystems.'));
	for (const i of m.icons) { const b = fs.readFileSync(new URL('../public/' + i.src, import.meta.url)); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes); }
});
