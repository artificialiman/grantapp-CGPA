import './style.css';
import { MODELS } from './content/models.js';
import { CONTENT } from './content/all.js';
import { count } from './save.js';
import { el } from './ui.js';
const app = document.getElementById('app'); let close = null;
function home() {
	document.title = 'Grant App Explore'; const G = [...new Set(MODELS.map((m) => m.group))], n = (m) => CONTENT[m.slug].systems.reduce((s, x) => s + x.items.length, 0);
	const tile = (m) => `<a class="tile" href="#${m.slug}"><img src="./t/${m.slug}.webp" alt="" loading="lazy" width="320" height="320"><div><b>${m.title}</b><small>${m.sub}</small><small class="n">${count(m.slug)} of ${n(m)} mastered</small></div></a>`;
	app.replaceChildren(el(`<main class="home"><a class="brand" href="https://getfirstclass.vercel.app/dashboard"><img src="./cap.webp" alt="">Grant App CGPA</a><h1>Take it apart</h1><p class="lead">Turn it, cut it, pull it apart and name every piece. Then let it test you.</p>
		${G.map((g) => `<h2>${g}</h2><div class="grid">${MODELS.filter((m) => m.group === g).map(tile).join('')}</div>`).join('')}<h2>Workbench</h2><div class="grid"><a class="tile" href="#bench"><img src="./t/bench.webp" alt="" loading="lazy" width="320" height="320"><div><b>CAD practice</b><small>Read the drawing, build the part, save it as STL</small></div></a></div>
		<p class="credit">Body, heart and brain: BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Pelvis, kidney and knee: Human Reference Atlas female organ set, HuBMAP, CC BY 4.0. Both were changed for this app. <a href="./ATTRIBUTION.txt">Full credits</a>. For study only, not for treating anyone.</p></main>`));
}
async function route() {
	close?.(); close = null; const h = decodeURIComponent(location.hash.slice(1)), [slug, ...rest] = h.split('/');
	try { if (slug === 'bench') close = (await import('./bench.js')).openBench(app, rest[0]); else if (MODELS.some((m) => m.slug === slug)) close = (await import('./model.js')).openModel(app, slug, rest.join('/')); else home(); }
	catch (e) { app.replaceChildren(el(`<p class="boot">This page did not open. <a href="">Try again</a> or <a href="#">see all models</a>.<br><small></small></p>`)); app.querySelector('small').textContent = String(e?.message || e); }
	scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {});
