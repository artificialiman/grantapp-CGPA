// Builds the models for Engineer Path: one page (models.html) and a folder (models/) that open from a phone's own files, with no server and no network.
// node tools/path-app.mjs [output folder]
import { build } from 'vite'; import fs from 'node:fs'; import path from 'node:path';
const out = path.resolve(process.argv[2] || 'dist-path'), dir = out + '/models', tmp = out + '/.tmp'; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(dir + '/m', { recursive: true });
await build({ configFile: false, logLevel: 'error', publicDir: false, define: { __PATH__: true, __DATA__: '""', __SIZES__: '{}', 'import.meta.env.PROD': 'true' }, build: { target: 'es2020', outDir: tmp, assetsInlineLimit: 0, cssCodeSplit: false, chunkSizeWarningLimit: 3000, rollupOptions: { input: 'src/main.js', output: { format: 'iife', inlineDynamicImports: true, entryFileNames: 'app.js', assetFileNames: 'app[extname]' } } } });
const font = (f) => fs.readFileSync(`public/fonts/${f}.woff2`).toString('base64'), css = fs.readFileSync(tmp + '/app.css', 'utf8').replace(/url\((["']?)\/fonts\/(\w+)\.woff2\1\)/g, (_, q, f) => `url(data:font/woff2;base64,${font(f)})`);
if (css.includes('/fonts/')) throw new Error('a font was left outside');
fs.copyFileSync(tmp + '/app.js', dir + '/app.js'); fs.writeFileSync(dir + '/app.css', css); 
fs.writeFileSync(dir + '/pictures.js', 'self.__pic=' + JSON.stringify(Object.fromEntries(fs.readdirSync('public/t').map((f) => [f.replace('.webp', ''), 'data:image/webp;base64,' + fs.readFileSync('public/t/' + f).toString('base64')]))));
for (const f of fs.readdirSync('public/m')) { const n = f.replace('.bin', ''); fs.writeFileSync(`${dir}/m/${n}.js`, `(self.__scan||={})["${n}"]="${fs.readFileSync('public/m/' + f).toString('base64')}"`); }
fs.writeFileSync(out + '/models.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Models</title><meta name="claude:search" content="Three-dimensional models of engines, machines, structures, the body, money and more. Turn, cut and take apart, then be tested. Opens inside Engineer Path.">
<link rel="stylesheet" href="models/app.css"></head>
<body><div id="app"><p class="boot">Opening the models</p></div>
<script>addEventListener('error',function(e){var b=document.querySelector('.boot');if(b)b.innerHTML='The models did not start on this phone. Your path still works. Updating Chrome or Android System WebView usually fixes it.<br><small>'+String(e.message||'A file did not open.').replace(/</g,'&lt;')+'</small>'},true)</script>
<script src="models/pictures.js"></script><script src="models/app.js"></script></body></html>
`); fs.rmSync(tmp, { recursive: true }); console.log(fs.readdirSync(dir));
