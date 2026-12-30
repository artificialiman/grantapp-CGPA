// Builds the models for Engineer Path: one page (models.html) and a folder (models/) that open from a phone's own files, with no server and no network.
// node tools/path-app.mjs [output folder]
import { build } from 'vite'; import fs from 'node:fs'; import path from 'node:path';
const out = path.resolve(process.argv[2] || 'dist-path'), dir = out + '/models', tmp = out + '/.tmp'; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(dir + '/m', { recursive: true });
await build({ configFile: false, logLevel: 'error', publicDir: false, define: { __PATH__: true, __DATA__: '""', __SIZES__: '{}', 'import.meta.env.PROD': 'true' }, build: { target: 'es2020', outDir: tmp, assetsInlineLimit: 0, cssCodeSplit: false, chunkSizeWarningLimit: 3000, rollupOptions: { input: 'src/main.js', output: { format: 'iife', inlineDynamicImports: true, entryFileNames: 'app.js', assetFileNames: 'app[extname]' } } } });
// the look is Engineer Path's: its typeface in place of both of ours, then its colours on top
const face = `@font-face{font-family:S3;src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2').toString('base64')}) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}`;
const css = fs.readFileSync(tmp + '/app.css', 'utf8').replace(/@font-face\{[^}]*\}/g, '').replace(/\bG,\s*(Georgia,)?\s*serif/g, 'S3,system-ui,sans-serif') + fs.readFileSync('src/path.css', 'utf8') + face;
if (css.includes('/fonts/') || /\bG,/.test(css)) throw new Error('a font of the other app was left in');
const block = 'M232 170H792a52 52 0 0 1 52 52V462a52 52 0 0 1-52 52H600a88 88 0 0 1-176 0H232a52 52 0 0 1-52-52V222a52 52 0 0 1 52-52zM232 538H402a112 112 0 0 0 220 0H792a52 52 0 0 1 52 52V802a52 52 0 0 1-52 52H232a52 52 0 0 1-52-52V590a52 52 0 0 1 52-52z';
fs.copyFileSync(tmp + '/app.js', dir + '/app.js'); fs.writeFileSync(dir + '/app.css', css); 
fs.writeFileSync(dir + '/pictures.js', 'self.__pic=' + JSON.stringify(Object.fromEntries(fs.readdirSync('tools/clear').map((f) => [f.replace('.webp', ''), 'data:image/webp;base64,' + fs.readFileSync('tools/clear/' + f).toString('base64')]))));
for (const f of fs.readdirSync('public/m')) { const n = f.replace('.bin', ''); fs.writeFileSync(`${dir}/m/${n}.js`, `self.__scan=self.__scan||{};self.__scan["${n}"]="${fs.readFileSync('public/m/' + f).toString('base64')}"`); }
fs.writeFileSync(out + '/models.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Models</title><meta name="claude:search" content="Three-dimensional models of engines, machines, structures, the body, money and more. Turn, cut and take apart, then be tested. Opens inside Engineer Path.">
<script>// light or dark follows the page around this one, or the phone
(function(){var r=document.documentElement;function t(){try{var d=parent.document.documentElement.dataset.theme;if(d)r.dataset.theme=d;else delete r.dataset.theme}catch(e){}}t();try{new MutationObserver(t).observe(parent.document.documentElement,{attributes:true,attributeFilter:['data-theme']})}catch(e){}})()</script>
<link rel="stylesheet" href="models/app.css"></head>
<body><div id="wm" aria-hidden="true"><svg class="s" viewBox="150 140 724 744"><path fill="none" stroke="currentColor" stroke-width="16" d="${block}"/></svg><svg class="m" viewBox="150 140 724 744"><path fill="currentColor" d="${block}"/></svg></div><div id="app"><p class="boot">Opening the models</p></div>
<script>addEventListener('error',function(e){var b=document.querySelector('.boot');if(b)b.innerHTML='The models did not start on this phone. Your path still works. Updating Chrome or Android System WebView usually fixes it.<br><small>'+String(e.message||'A file did not open.').replace(/</g,'&lt;')+'</small>'},true)</script>
<script src="models/pictures.js"></script><script src="models/app.js"></script></body></html>
`); fs.rmSync(tmp, { recursive: true }); console.log(fs.readdirSync(dir));
