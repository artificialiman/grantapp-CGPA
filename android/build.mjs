// Builds the Android app: node android/build.mjs        (see android/README.md)
//   1. the website (npm run build), its bare page and its files, into android/out/apk/assets/www
//   2. the Java code, packed, aligned and signed, into android/out/Grant-App-CGPA-<version>.apk
// --web stops after step 1. --no-site reuses the last website build.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as esbuild } from 'esbuild';
import { stringify } from 'devalue';

const has = (f) => process.argv.includes(f);
const run = (c, a, o = {}) => execFileSync(c, a, { stdio: ['ignore', 'inherit', 'inherit'], ...o });
const stop = (why) => { console.error('STOPPED: ' + why); process.exit(1); };
process.chdir(path.join(import.meta.dirname, '..'));
const { versionCode, versionName } = JSON.parse(fs.readFileSync('android/version.json', 'utf8'));
const OUT = 'android/out', APK = `${OUT}/apk`, WWW = `${APK}/assets/www`;

// Both are public: every browser that opens the website receives them. The page will not start without them.
if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) stop('set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (the public key), as on Vercel');
if (!has('--no-site')) run('npm', ['run', 'build']);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(APK + '/assets', { recursive: true });

// ---- 1. the website ------------------------------------------------------------------------
fs.cpSync('.svelte-kit/output/client', WWW, { recursive: true });
for (const f of ['service-worker.js', '.vite', 'explore/sw.js', 'explore/rescue.js']) fs.rmSync(`${WWW}/${f}`, { recursive: true, force: true }); // not used in the app
for (const f of fs.readdirSync(WWW, { recursive: true })) if (/\.(woff|gz|br|map)$/.test(f)) fs.rmSync(`${WWW}/${f}`);

const at = (f) => import(pathToFileURL(path.resolve('.svelte-kit/output/server', f)).href);
const { Server } = await at('index.js');
const site = new Server((await at('manifest-full.js')).manifest);
await site.init({ env: { VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY } });
const page = await site.respond(new Request('https://grantapp-cgpa.vercel.app/offline'), { getClientAddress: () => '127.0.0.1' });
if (page.status !== 200) stop('the bare page answered ' + page.status);
fs.writeFileSync(`${WWW}/offline.html`, await page.text());
// The layout's data with no session, the same as madeUp() in src/service-worker.ts.
const guest = { session: null, student: null, user: null, devAuthBypass: false, offline: true };
fs.writeFileSync(`${WWW}/guest.json`, JSON.stringify({ type: 'data', nodes: [{ type: 'data', data: JSON.parse(stringify(guest)), uses: {} }, null] }));

await esbuild({ entryPoints: ['android/js/native.js'], bundle: true, minify: true, format: 'iife', target: 'chrome90', outfile: `${WWW}/phone.js`, logLevel: 'warning' });
for (const f of ['offline.html', 'explore/index.html', 'lesson-player/index.html']) {
	const html = fs.readFileSync(`${WWW}/${f}`, 'utf8'), n = html.match(/<head[^>]*>|<meta charset[^>]*>/i);
	if (!n) stop(f + ' has no place for the phone code');
	fs.writeFileSync(`${WWW}/${f}`, html.replace(n[0], n[0] + '<script src="/phone.js"></script>'));
}
if (has('--web')) process.exit(0);

// ---- 2. the app ----------------------------------------------------------------------------
const JAR = process.env.ANDROID_JAR || '/usr/lib/android-sdk/platforms/android-23/android.jar';
if (!fs.existsSync(JAR)) stop('no Android library at ' + JAR + '. See android/README.md.');
const key = process.env.CGPA_KEYSTORE, pass = process.env.CGPA_KEYSTORE_PASS;
if (!key || !pass) stop('set CGPA_KEYSTORE and CGPA_KEYSTORE_PASS. An app signed with another key will not install over this one.');
const list = (dir) => fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.java')).map((f) => `${dir}/${f}`);
const aapt = (...a) => run('aapt', ['package', '-f', '-M', 'android/AndroidManifest.xml', '-S', 'android/res', '-I', JAR, '--min-sdk-version', '24', '--target-sdk-version', '34', '--version-code', String(versionCode), '--version-name', versionName, '--ignore-assets', '!.DS_Store', ...a]);
fs.mkdirSync(`${OUT}/gen`); fs.mkdirSync(`${OUT}/classes`);
aapt('-m', '-J', `${OUT}/gen`);
run('javac', ['-nowarn', '-Xlint:-options', '-encoding', 'UTF-8', '-source', '8', '-target', '8', '-bootclasspath', JAR, '-d', `${OUT}/classes`, ...list('android/src'), ...list('android/stubs'), ...list(`${OUT}/gen`)]);
fs.rmSync(`${OUT}/classes/android`, { recursive: true }); // the stubs: the phone has the real ones
run('dalvik-exchange', ['--dex', '--min-sdk-version=24', `--output=${APK}/classes.dex`, `${OUT}/classes`]);
aapt('-F', `${OUT}/raw.apk`, APK);
run('zipalign', ['-f', '4', `${OUT}/raw.apk`, `${OUT}/aligned.apk`]);
const done = `${OUT}/Grant-App-CGPA-${versionName}.apk`;
run('apksigner', ['sign', '--ks', key, '--ks-pass', 'env:CGPA_KEYSTORE_PASS', '--out', done, `${OUT}/aligned.apk`]);
run('apksigner', ['verify', done]);
// aapt leaves some names out in silence (it did with _app): every file of the website must be in the finished app
const packed = new Set(execFileSync('unzip', ['-Z1', done], { maxBuffer: 1 << 26 }).toString().split('\n'));
const lost = fs.readdirSync(WWW, { recursive: true }).filter((f) => fs.statSync(`${WWW}/${f}`).isFile() && !packed.has('assets/www/' + f));
if (lost.length) stop(`${lost.length} files are missing from the app, such as ${lost[0]}`);
console.log(done, (fs.statSync(done).size / 1048576).toFixed(1) + ' MB');
