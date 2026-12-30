import './style.css';
import { FACULTIES, MODELS } from './content/models.js';
import { CONTENT } from './content/all.js';
import { count } from './save.js';
import { keep } from './keep.js';
import { el } from './ui.js';
import { files } from './content/models.js';
import { kept, size } from './size.js';
import { installButton } from './install.js';
import { onState, saveAll, words } from './offline.js';
const app = document.getElementById('app'); let faculty = __PATH__ ? 'engineering' : ''; try { faculty = keep.get('explore-faculty') ?? faculty; } catch { /* storage blocked */ }
const pic = (n) => (__PATH__ ? self.__pic?.[n] || '' : `./t/${n}.webp`); let close = null, first = location.hash.length > 1;
// inside the CGPA app the way back is its dashboard; a model opened from there goes straight back to it
const HOME = location.pathname.startsWith('/explore/') ? '/dashboard' : 'https://getfirstclass.vercel.app/dashboard';
const leave = () => { if (first && location.pathname.startsWith('/explore/')) location.href = HOME; else location.hash = ''; };
const fileList = (m) => (!m.data ? [] : m.slug === 'body' ? files(m, m.first).concat(files(m, 'integumentary')) : CONTENT[m.slug].systems.flatMap((s) => files(m, s.id)));
/** Engineer Path holds this app in a frame. It hears which screen is open, and can ask for a department or for one step back. */
/** On an old phone engine that refuses the frame, this page is opened by itself. Then it handles the way back alone. */
const alone = __PATH__ && parent === self; if (alone) self.epBack = () => { if (location.hash.length > 1) location.hash = ''; else location.href = 'index.html'; return true; };
const tell = (at) => { if (__PATH__) parent.postMessage({ models: at }, '*'); };
if (__PATH__) addEventListener('message', (e) => { if (e.source !== parent) return; const d = e.data || {}; if (d.back) location.hash = ''; else if (typeof d.dept === 'string') location.hash = 'dept/' + d.dept; });
function home() {
	document.title = 'grantedsystems'; const n = (m) => CONTENT[m.slug].systems.reduce((s, x) => s + x.items.length, 0);
	const tile = (m) => `<a class="tile" href="#${m.slug}"><img src="${pic(m.slug)}" alt="" loading="lazy" width="320" height="320"><div><b>${m.title}</b><small>${m.sub}</small><small class="n">${count(m.slug)} of ${n(m)} mastered</small><small data-size="${m.slug}">${__PATH__ ? '' : m.data ? size(fileList(m)) + (m.slug === 'body' ? ' to start' : '') : ''}</small></div></a>`;
	const bench = `<a class="tile" href="#bench"><img src="${pic('bench')}" alt="" loading="lazy" width="320" height="320"><div><b>CAD practice</b><small>Read the drawing, build the part, ${__PATH__ ? 'check it' : 'save it as STL'}</small></div></a>`, by = Object.fromEntries(MODELS.map((m) => [m.slug, m]));
	const F = __PATH__ ? [...FACULTIES].sort((a, b) => (b.id === 'engineering') - (a.id === 'engineering')) : FACULTIES, show = F.filter((f) => !faculty || f.id === faculty), items = MODELS.reduce((s, m) => s + n(m), 0);
	app.replaceChildren(el(`<main class="home">${__PATH__ ? (alone ? '<a class="back" href="index.html">Back to your path</a>' : '') : `<div class="top"><a class="brand" href="#"><img src="./mark.webp" alt="">grantedsystems</a><a class="to-cgpa" href="${HOME}">First Class</a></div>`}<h1>Take it apart</h1><p class="lead">${MODELS.length} models, ${items} parts to master. Turn one, cut it, pull it apart, then let it test you.</p>${__PATH__ ? '' : '<p class="saved" role="status"></p>'}
		<div class="chips" role="group" aria-label="Faculty"><button class="pill" data-f="" aria-pressed="${!faculty}">All</button>${F.map((f) => `<button class="pill" data-f="${f.id}" aria-pressed="${f.id === faculty}">${f.name}</button>`).join('')}</div>
		${show.map((f) => `<h2>${f.name}</h2>${f.depts.map((d) => `${f.depts.length > 1 ? `<h3 id="d-${d.id || 'all'}">${d.name}</h3>` : ''}<div class="grid">${d.slugs.map((s) => (s === 'bench' ? bench : tile(by[s]))).join('')}</div>`).join('')}`).join('')}
		<p class="credit">Body, heart and brain: BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Pelvis, kidney and knee: Human Reference Atlas female organ set, HuBMAP, CC BY 4.0. Both were changed for this app. <a href="${__PATH__ ? 'https://grantedsystems.vercel.app/ATTRIBUTION.txt' : './ATTRIBUTION.txt'}" target="_blank" rel="noopener">Full credits</a>. For study only: not for treating anyone, climbing, rigging, wiring, investing or giving legal advice.</p></main>`));
	if (!__PATH__) installButton(app.querySelector('.lead').parentElement.insertBefore(document.createElement('div'), app.querySelector('.chips')));
	app.querySelector('.chips [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); tell('home');
	app.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { faculty = b.dataset.f; try { keep.set('explore-faculty', faculty); } catch { /* not kept */ } home(); }));
	if (!__PATH__) onState((s) => { const p = app.querySelector('.saved'); if (!p) return; p.textContent = words(s, MODELS.length); app.querySelectorAll('.tile img').forEach((i) => { if (i.complete && !i.naturalWidth) i.src = i.src; }); for (const m of MODELS) (m.data ? kept(fileList(m)) : Promise.resolve(true)).then((y) => { if (y) app.querySelectorAll(`[data-size="${m.slug}"]`).forEach((t) => (t.textContent = 'Saved on this phone')); }); });
}
/** Opens the newest release in place of a page whose files have gone from the server. Once, so a dead line does not loop. */
async function heal() {
	try { if (__PATH__ || !navigator.onLine || Date.now() - Number(sessionStorage.getItem('explore-heal') || 0) < 60000) return false; sessionStorage.setItem('explore-heal', String(Date.now())); } catch { return false; }
	try { for (const k of await caches.keys()) if (k.startsWith('explore-shell-')) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) if (new URL(r.scope).pathname === new URL('./', location.href).pathname) await r.unregister(); } catch { /* storage blocked */ }
	location.reload(); return true;
}
const wait = (text) => app.replaceChildren(el(`<p class="boot" role="status">${text}</p>`));
async function route() {
	close?.(); close = null; if (!location.hash.slice(1)) first = false; const h = decodeURIComponent(location.hash.slice(1)), [slug, ...rest] = h.split('/'); if (slug === 'dept') { faculty = 'engineering'; home(); document.getElementById('d-' + rest[0])?.scrollIntoView({ block: 'start' }); return; } if (slug) tell('model'); if (slug === 'faculty') { faculty = FACULTIES.some((f) => f.id === rest[0]) ? rest[0] : ''; home(); scrollTo(0, 0); return; }
	try { if (slug) wait('Opening the model'); if (slug === 'bench') close = (await import('./bench.js')).openBench(app, rest[0], leave); else if (MODELS.some((m) => m.slug === slug)) close = (await import('./model.js')).openModel(app, slug, rest.join('/'), leave); else home(); }
	catch (e) { if (/import|module|fetch|Load/i.test(String(e?.message)) && (await heal())) return; app.replaceChildren(el(`<p class="boot">This page did not open. <a href="">Try again</a> or <a href="#">see all models</a>.<br><small></small></p>`)); app.querySelector('small').textContent = String(e?.message || e); }
	scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
saveAll();
// The message sent from the control centre (grantappai.online/admin), if there is one for this app. No answer, no message.
if (!__PATH__ && navigator.onLine) fetch('https://zwimeecflbuqlnqabziw.supabase.co/functions/v1/hub?lite=1').then((r) => r.json()).then(({ notices: N }) => {
	const n = [N.grantedsystems, N.all].filter(Boolean).sort((a, b) => b.at - a.at)[0]; let seen = 0; try { seen = Number(keep.get('hub-notice') || 0); } catch { /* storage blocked */ } if (!n || n.at <= seen) return;
	const b = el(`<div class="notice${n.level === 'warn' ? ' warn' : ''}" role="status"><p></p><button>Close</button></div>`); b.querySelector('p').textContent = n.text; b.querySelector('button').onclick = () => { b.remove(); try { keep.set('hub-notice', String(n.at)); } catch { /* it shows again */ } }; document.body.prepend(b);
}).catch(() => {});
