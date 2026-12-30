import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.__PATH__ = true; const { words } = await import('../src/offline.js');
test('the line on the home screen says what is saved', () => {
	assert.match(words({ saved: 29, total: 29, over: true }, 67), /All 67 models are on this phone/); assert.match(words({ saved: 3, total: 29, over: false }, 67), /3 of 29/);
	assert.match(words({ saved: 3, total: 29, over: true, why: 'network' }, 67), /when the network is back/); assert.match(words({ saved: 3, total: 29, over: true, why: 'space' }, 67), /out of space/); assert.equal(words(null, 67), '');
});
test('the code is one file, and the build can fill in the worker', () => {
	assert.match(fs.readFileSync('vite.config.js', 'utf8'), /inlineDynamicImports: true/); const sw = fs.readFileSync('public/sw.js', 'utf8'); for (const s of ["'explore-shell-1'", "'explore-data-1'", 'SCANS = []']) assert.ok(sw.includes(s), s);
});
