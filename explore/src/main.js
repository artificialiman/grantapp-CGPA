import './style.css';
import { FACULTIES, MODELS } from './content/models.js';
import { CONTENT } from './content/all.js';
import { count } from './save.js';
import { el } from './ui.js';
import { files } from './content/models.js';
import { kept, size } from './size.js';
const app = document.getElementById('app'); let faculty = ''; try { faculty = localStorage.getItem('explore-faculty') || ''; } catch { /* storage blocked */ }
let close = null, first = location.hash.length > 1;
// inside the CGPA app the way back is its dashboard; a model opened from there goes straight back to it
const HOME = location.pathname.startsWith('/explore/') ? '/dashboard' : 'https://getfirstclass.vercel.app/dashboard';
const leave = () => { if (first && location.pathname.startsWith('/explore/')) location.href = HOME; else location.hash = ''; };
const fileList = (m) => (!m.data ? [] : m.slug === 'body' ? files(m, m.first).concat(files(m, 'integumentary')) : CONTENT[m.slug].systems.flatMap((s) => files(m, s.id)));
function home() {
	document.title = 'Grant App Explore'; const n = (m) => CONTENT[m.slug].systems.reduce((s, x) => s + x.items.length, 0);
	const tile = (m) => `<a class="tile" href="#${m.slug}"><img src="./t/${m.slug}.webp" alt="" loading="lazy" width="320" height="320"><div><b>${m.title}</b><small>${m.sub}</small><small class="n">${count(m.slug)} of ${n(m)} mastered</small><small data-size="${m.slug}">${m.data ? size(fileList(m)) + (m.slug === 'body' ? ' to start' : '') : 'No extra download'}</small></div></a>`;
	const bench = '<a class="tile" href="#bench"><img src="./t/bench.webp" alt="" loading="lazy" width="320" height="320"><div><b>CAD practice</b><small>Read the drawing, build the part, save it as STL</small></div></a>', by = Object.fromEntries(MODELS.map((m) => [m.slug, m]));
	const show = FACULTIES.filter((f) => !faculty || f.id === faculty), items = MODELS.reduce((s, m) => s + n(m), 0);
	app.replaceChildren(el(`<main class="home"><a class="brand" href="${HOME}"><img src="./cap.webp" alt="">Grant App CGPA</a><h1>Take it apart</h1><p class="lead">${MODELS.length} models, ${items} parts to master. Turn one, cut it, pull it apart, then let it test you.</p>
		<div class="chips" role="group" aria-label="Faculty"><button class="pill" data-f="" aria-pressed="${!faculty}">All</button>${FACULTIES.map((f) => `<button class="pill" data-f="${f.id}" aria-pressed="${f.id === faculty}">${f.name}</button>`).join('')}</div>
		${show.map((f) => `<h2>${f.name}</h2>${f.depts.map((d) => `${f.depts.length > 1 ? `<h3>${d.name}</h3>` : ''}<div class="grid">${d.slugs.map((s) => (s === 'bench' ? bench : tile(by[s]))).join('')}</div>`).join('')}`).join('')}
		<p class="credit">Body, heart and brain: BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Pelvis, kidney and knee: Human Reference Atlas female organ set, HuBMAP, CC BY 4.0. Both were changed for this app. <a href="./ATTRIBUTION.txt">Full credits</a>. For study only: not for treating anyone, climbing, rigging, wiring or giving legal advice.</p></main>`));
	app.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { faculty = b.dataset.f; try { localStorage.setItem('explore-faculty', faculty); } catch { /* not kept */ } home(); }));
	for (const m of MODELS) if (m.data) kept(fileList(m)).then((y) => { if (y) app.querySelectorAll(`[data-size="${m.slug}"]`).forEach((t) => (t.textContent = 'Saved on this phone')); });
}
async function route() {
	close?.(); close = null; if (!location.hash.slice(1)) first = false; const h = decodeURIComponent(location.hash.slice(1)), [slug, ...rest] = h.split('/'); if (slug === 'faculty') { faculty = FACULTIES.some((f) => f.id === rest[0]) ? rest[0] : ''; home(); scrollTo(0, 0); return; }
	try { if (slug === 'bench') close = (await import('./bench.js')).openBench(app, rest[0], leave); else if (MODELS.some((m) => m.slug === slug)) close = (await import('./model.js')).openModel(app, slug, rest.join('/'), leave); else home(); }
	catch (e) { app.replaceChildren(el(`<p class="boot">This page did not open. <a href="">Try again</a> or <a href="#">see all models</a>.<br><small></small></p>`)); app.querySelector('small').textContent = String(e?.message || e); }
	scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {});
