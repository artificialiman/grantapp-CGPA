import { Viewer } from './viewer.js';
import { loadFile } from './load.js';
import { FACULTIES, MODELS, files } from './content/models.js';
import { size } from './size.js';
import { CONTENT } from './content/all.js';
import { base, matches } from './content/parse.js';
import { paletteFor } from './content/palette.js';
import { has, mark } from './save.js';
import { WA, el, esc, ib, icon } from './ui.js';

export function openModel(app, slug, want, leave) {
	const m = MODELS.find((x) => x.slug === slug), C = CONTENT[slug], S = C.systems, all = S.flatMap((s) => s.items), body = slug === 'body';
	const root = el(`<div class="m"><header class="top">${ib('back', 'back', 'All models')}<h1>${m.title}</h1><span class="sp"></span><span class="pg" id="pg"></span></header>
		<section class="view" aria-label="3D model. Drag to turn, pinch or scroll to zoom, tap a part to name it."><svg class="lines"></svg><div class="say"></div><p class="load"></p>
		<div class="tools">${ib('reset', 'reset', 'Reset the view')}${ib('play', 'pause', 'Run or stop', true)}${ib('cut', 'cut', 'Cut it open', false)}${ib('apart', 'open', 'Take it apart', false)}${ib('names', 'tag', 'Show names', false)}${ib('ghost', 'ghost', 'Show the other systems faintly', true)}</div>${__PATH__ ? '' : '<img class="mark" src="./cap.webp" alt="">'}</section>
		<nav class="strip" aria-label="Systems"></nav><section class="sheet" aria-live="polite"></section></div>`);
	app.replaceChildren(root); document.title = `${m.title} | ${__PATH__ ? 'Engineer Path' : 'Grant App Explore'}`;
	const $ = (q) => root.querySelector(q), view = $('.view'), sheet = $('.sheet'), say = $('.say'), strip = $('.strip'), load = $('.load'), loaded = new Map();
	let sys = null, item = null, also = new Set(), tab = 0, ghost = true, names = false, quiz = null, tick = null, t = 0, last = 0, running = true, readout = '', dead = false, tags = [], only = false, notes = null, live = null, liveNow = null, liveAt = {};
	const v = new Viewer(view, { tap, drawn, tick: step, lost: () => { load.innerHTML = 'The phone closed the 3D view to save memory. <button>Open it again</button>'; load.querySelector('button').onclick = () => location.reload(); } });
	v.key = {};
	const colour = (s, n) => paletteFor(slug, s, n) || S.find((x) => x.id === s)?.color || '#cbb8a0';
	const tint = (hex, n, id) => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) | 0; const k = 1 + (((h >>> 3) % 9) - 4) * (id === 'muscular' ? 0.06 : 0.025), q = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map((b) => Math.max(0, Math.min(255, Math.round(((q >> b) & 255) * k))).toString(16).padStart(2, '0')).join(''); };

	async function need(id) {
		if (loaded.has(id)) return loaded.get(id);
		const job = (async () => {
			load.textContent = 'Loading ' + (S.find((s) => s.id === id)?.name || 'the outline').toLowerCase() + ', ' + size(files(m, id)) + '…';
			const ps = []; for (const f of files(m, id)) for (const p of await loadFile(f)) ps.push({ key: p.name, name: p.name, sys: id, geo: p.geo.clone(), color: tint(colour(id, p.name.toLowerCase()), base(p.name), id), mat: 'plain' });
			if (dead) return; own(ps); v.add(ps); load.textContent = '';
		})();
		loaded.set(id, job); job.catch(() => loaded.delete(id)); return job;
	}
	function own(ps) { for (const s of S) { const mine = ps.filter((p) => p.sys === s.id); if (mine.length) for (const i of s.items) { const set = new Set(matches(i, mine.map((p) => p.name))); for (const p of mine) if (set.has(p.name)) (p.items ||= []).push(i); } } }
	const eye = () => m.views?.[sys] || m.view;
	const partsOf = (i) => v.parts.filter((p) => p.items?.includes(i));
	const sysOf = (i) => S.find((s) => s.items.includes(i));

	async function start() {
		try {
			if (m.data) { if (!body) await Promise.all(S.map((s) => need(s.id))); }
			else {
				load.textContent = 'Building the model…'; await new Promise((r) => setTimeout(r, 30)); const lib = await import('./models/index.js'), { BUILD, TICK } = await lib.load(slug), g = BUILD[slug](), more = await lib.extras(slug), { Matrix4, Euler, Quaternion, Vector3 } = await import('three'); tick = TICK[slug]; notes = more.notes; live = more.live;
				const ps = Object.entries(g).map(([key, p]) => { const s = S.find((x) => (p.sys ? x.id === p.sys : x.items.some((i) => matches(i, [key]).length))); return { ...p, key, name: key, sys: s?.id || 'rest' }; });
				own(ps); v.add(ps); for (const p of ps) { v.key[p.key] = p; if (p.place) v.place(p, new Matrix4().compose(new Vector3(...p.place[0]), new Quaternion().setFromEuler(new Euler(...(p.place[1] || [0, 0, 0]).map((d) => (d * Math.PI) / 180))), new Vector3(1, 1, 1))); } load.textContent = '';
			}
			if (dead) return; $('#play').hidden = !tick; if (tick) readout = tick.run(v, t, sys || S[0].id);
			const [s0, i0] = (want || '').split('/'); await focus(S.find((s) => s.id === s0)?.id || (body || C.solo ? m.first || S[0].id : null), true); if (i0) { const i = all.find((x) => x.id === want); if (i) pick(i); }
			if (m.cut && !v.cut) cutOn(m.cut); if (m.names && !m.quiet?.includes(sys)) $('#names').click();
		} catch (e) { load.innerHTML = `This model did not load. Check the network, then <button>try again</button>. Your other models still open.<br><small>${esc(e?.message || e)}</small>`; load.querySelector('button').onclick = () => start(); }
	}
	/** Shows one system (or all of them) and fits it to the screen. */
	async function focus(id, quick) {
		sys = id; item = null; only = false; quizOff(); bar(); draw();
		if (id && m.data) await need(id); if (body) { need('integumentary').then(paint, () => {}); }
		if (dead || sys !== id) return; v.explode && apart(0); if (m.quiet && names === m.quiet.includes(id)) { names = !names; press('names', names); } slide(); paint(); const on = v.parts.filter((p) => p.state === 'on'), near = m.near && !id ? on.filter((p) => p.sys === m.near) : [], ps = near.length ? near : on; room(); if (notes?.[id]) v.chart(on, words(id), eye(), quick); else v.look(ps, eye(), quick, near.length ? 1.25 : tick ? 1.12 : 1.06); const c = m.cuts ? m.cuts[id] : v.cut; if (c) cutOn(c); else if (v.cut) { v.setCut(null); press('cut', false); slide(); } bar(); draw();
	}
	/** Keeps the scene clear of the buttons on the right, the words at the top and a slider at the bottom. */
	const room = () => { const narrow = view.clientWidth < 700; v.free(6, 60, tick || liveNow ? (narrow ? 40 : 66) : 8, liveNow ? 84 : m.cut || m.cuts?.[sys] ? 60 : 8); };
	const pen = document.createElement('canvas').getContext('2d'), words = (id) => { pen.font = '600 14px S3, sans-serif'; return notes[id].map(([w, x, y, k = '']) => { const b = pen.measureText(w).width + 4; return [x, y, k.includes('l') ? b : k.includes('r') ? 0 : b / 2, k.includes('l') ? 0 : k.includes('r') ? b : b / 2]; }); };
	/** The slider of a chart: moves the picture and says what it means. */
	function slide() {
		liveNow = live?.[sys] || null; $('#play').hidden = !tick || !!liveNow || (!!live && !v.parts.some((p) => p.sys === sys && /\d$/.test(p.key || '') && p.noCut)); slider(''); if (!liveNow) return;
		const L = liveNow, s = slider(`<div class="sl live"><label for="lv">${L.label}<b></b></label><input id="lv" type="range" min="${L.min}" max="${L.max}" step="${L.step}" value="${liveAt[sys] ?? L.value}"></div>`), i = s.querySelector('input'), go = () => { liveAt[sys] = +i.value; s.querySelector('b').textContent = L.fmt(+i.value); i.setAttribute('aria-valuetext', L.fmt(+i.value)); readout = L.run(v, +i.value); v.wake(); saying(); }; i.oninput = go; go();
	}
	function paint() {
		const mine = item ? new Set(partsOf(item)) : null;
		for (const p of v.parts) {
			const inSys = sys ? p.sys === sys || also.has(p.sys) : true; let s = inSys ? 'on' : C.solo || !ghost || (body && !['skeletal', 'integumentary'].includes(p.sys)) ? 'off' : 'faint';
			if (body && p.sys === 'integumentary' && s === 'faint' && (sys === 'skeletal' || sys === 'muscular')) s = 'off';
			if (mine) s = mine.has(p) ? 'pick' : only ? 'off' : buried && s === 'on' ? 'faint' : s; if (m.peel?.test(p.name) && !mine && s === 'on' && ghost) s = 'faint'; if (loose === p) s = 'pick'; if (s !== p.state) v.paint(p, s);
		}
	}
	let loose = null, buried = false;
	function pick(i, quick) { if (sys && sysOf(i).id !== sys && !also.has(sysOf(i).id)) { focus(sysOf(i).id).then(() => pick(i)); return; } loose = null; item = i; tab = 0; buried = false; paint(); const ps = partsOf(i); if (ps.length && !quick) v.look(ps, null, false, 2.6); draw(); clearTimeout(pick.t); pick.t = setTimeout(() => { if (!dead && item === i && !seen(i)) { buried = true; paint(); } }, 720); }
	function tap(p) {
		if (quiz) return answer(p);
		if (!p) { if (item || loose) { item = loose = null; only = false; paint(); draw(); } return; }
		const i = p.items?.find((x) => !sys || sysOf(x).id === p.sys); buried = false; if (i) { loose = null; item = i; tab = 0; } else { item = null; loose = p; } only = false; paint(); draw(p);
	}

	/* ---- the strip and the sheet ---- */
	const done = (s) => s.items.filter((i) => has(slug, i.id)).length;
	function bar() {
		$('#pg').textContent = `${all.filter((i) => has(slug, i.id)).length} of ${all.length} mastered`;
		strip.innerHTML = (body || C.solo || S.length < 2 ? '' : `<button class="sys" data-s="" aria-pressed="${!sys}"><span><b>Whole ${slug === 'pelvis' ? 'pelvis' : 'model'}</b><small>${S.length} systems</small></span></button>`) + S.map((s, k) => `<button class="sys" data-s="${s.id}" aria-pressed="${s.id === sys}"><i style="background:${s.color}"></i><span><b>${k + 1}. ${s.name}</b><small>${done(s)} of ${s.items.length}</small></span></button>`).join('');
		strip.querySelectorAll('button').forEach((b) => (b.onclick = () => { also.clear(); focus(b.dataset.s || null); })); strip.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
	}
	const list = () => (sys ? S.find((s) => s.id === sys).items : all), pill = (i) => `<li><button class="pill${has(slug, i.id) ? ' done' : ''}" data-i="${i.id}">${esc(i.name)}</button></li>`;
	const text = (x) => (Array.isArray(x) ? `<ul>${x.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : `<p>${esc(x)}</p>`);
	function draw(part) {
		const wide = matchMedia('(min-width:900px)').matches;
		if (quiz) return drawQuiz(); const s = S.find((x) => x.id === sys);
		if (item) {
			const L = list().includes(item) ? list() : sysOf(item).items, k = L.indexOf(item), T = [['What it is', item.what], ['Facts', item.facts.length && item.facts], [(m.scan || FACULTIES.filter((f) => ['medicine', 'nursing', 'pharmacy'].includes(f.id)).some((f) => f.depts.some((d) => d.slugs.includes(slug))) && !['orbitals', 'reaction', 'microscope'].includes(slug)) ? 'In the clinic' : 'In practice', item.use]].filter((x) => x[1]), side = part && part.name !== part.key ? part.name : part?.name; tab = Math.min(tab, T.length - 1);
			sheet.innerHTML = `<div class="hd"><h2>${esc(item.name)}<small>${side && m.data ? esc(side) : esc(sysOf(item).name)}, ${k + 1} of ${L.length}</small></h2>${ib('only', 'only', 'Show this part alone', only)}${ib('prev', 'prev', 'Previous part')}${ib('next', 'next', 'Next part')}</div>${wide ? '' : `<div class="tabs" role="tablist">${T.map((x, j) => `<button role="tab" aria-selected="${j === tab}" data-t="${j}">${x[0]}</button>`).join('')}</div>`}
				<div class="bd">${wide ? T.map((x) => `<h3>${x[0]}</h3>${text(x[1])}`).join('') : text(T[tab][1])}<div class="row"><button class="pill" id="up">${icon('list')} ${esc(s ? s.name : 'All parts')}</button><button class="pill go" id="test">Test me</button>${__PATH__ ? '' : `<a class="pill" href="${WA}" target="_blank" rel="noopener">Get 1-on-1 tutorial</a>`}</div></div>`;
			const go = (d) => pick(L[(k + d + L.length) % L.length]); $('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1); $('#only').onclick = () => { only = !only; paint(); draw(part); }; $('#up').onclick = () => { item = null; only = false; paint(); draw(); };
			sheet.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { tab = +b.dataset.t; draw(part); }));
		} else {
			const about = loose ? `${S.find((x) => x.id === loose.sys)?.name || 'Outline'}. This part is in the scan, but it is not on the list to master.` : s ? s.about : m.sub + '. Tap a part, or choose a system below.';
			sheet.innerHTML = `<div class="hd"><h2>${esc(loose ? (m.data ? loose.name : 'Part') : s ? s.name : m.title)}</h2></div><div class="bd"><p id="ro"></p><p class="soft">${esc(about)}</p><div class="row" style="margin:0 0 .8rem"><button class="pill go" id="test">Test me</button><button class="pill" id="tour">Go through them</button></div>
				${body ? '<input class="find" type="search" placeholder="Find any part of the body" aria-label="Find any part of the body">' : ''}<ul class="list">${list().map(pill).join('')}</ul>${body ? `<p class="soft" style="margin:.9rem 0 .4rem">Show with it</p><div class="row" style="margin:0">${S.filter((x) => x.id !== sys).map((x) => `<button class="pill" data-a="${x.id}" aria-pressed="${also.has(x.id)}" ${also.has(x.id) ? 'style="border-color:var(--gold)"' : ''}>${x.name}</button>`).join('')}</div>` : ''}</div>`;
			$('#tour').onclick = () => pick(list()[0]); const f = $('.find'); if (f) f.oninput = () => { const q = f.value.trim().toLowerCase(), hit = q ? all.filter((i) => (i.name + ' ' + i.match.join(' ')).toLowerCase().includes(q)) : list(); $('.list').innerHTML = hit.length ? hit.map(pill).join('') : '<li class="soft">No part has that name. Try one word, such as “radial”.</li>'; wire(); };
			sheet.querySelectorAll('[data-a]').forEach((b) => (b.onclick = async () => { const a = b.dataset.a; also.has(a) ? also.delete(a) : also.add(a); draw(); try { await need(a); } catch { load.textContent = 'That system did not load. Check the network.'; also.delete(a); } paint(); draw(); }));
		}
		wire(); const tb = $('#test'); if (tb) tb.onclick = begin; saying();
	}
	const wire = () => sheet.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => pick(all.find((i) => i.id === b.dataset.i))));
	function saying() { if (quiz) return; say.className = 'say'; const on = (tick && running) || liveNow; say.innerHTML = on && !item ? `<b>${readout[0]}</b><span>${readout[1]}</span>` : ''; const ro = $('#ro'); if (ro) ro.textContent = on ? readout[1] : ''; }

	/* ---- the test: tap the part, or name it ---- */
	const mix = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
	function begin() { const pool = list().filter((i) => partsOf(i).length), fresh = mix(pool.filter((i) => !has(slug, i.id))), old = mix(pool.filter((i) => has(slug, i.id))); item = loose = null; only = false; quiz = { q: [...fresh, ...old].slice(0, 10), n: 0, right: 0, wrong: [] }; ask(); }
	/** Can the part be seen from here? If not, what covers it is made faint. */
	const seen = (i) => { const ps = partsOf(i); return ps.some((p) => { const s = v.screen(p); return v.pick(s.x + view.getBoundingClientRect().left, s.y + view.getBoundingClientRect().top) === p; }); };
	function ask() {
		const i = quiz.q[quiz.n]; quiz.said = null; paint(); if (!i) { drawQuiz(); return; }
		quiz.mode = quiz.n % 2 || (!body && !seen(i)) ? 'name' : 'find'; if (quiz.mode === 'name') { for (const p of partsOf(i)) v.paint(p, 'pick'); if (body) v.look(partsOf(i), null, false, 3); const near = sysOf(i).items.filter((x) => x !== i); quiz.opts = mix([i, ...mix(near.length > 2 ? near : all.filter((x) => x !== i)).slice(0, 3)]); } else v.look(v.parts.filter((p) => p.state === 'on'), eye(), false, 1.08); drawQuiz();
	}
	function result(ok, i) { quiz.said = ok; if (ok) { quiz.right++; mark(slug, i.id); } else quiz.wrong.push(i); for (const p of partsOf(i)) v.paint(p, 'good'); if (!ok && quiz.mode === 'find') v.look(partsOf(i), null, false, 3); bar(); drawQuiz(); }
	function answer(p) { if (!p || !quiz || quiz.mode !== 'find' || quiz.said !== null) return; const i = quiz.q[quiz.n], ok = !!p.items?.includes(i); if (!ok) { v.paint(p, 'bad'); quiz.hit = p.items?.[0]?.name || p.name; } result(ok, i); }
	function drawQuiz() {
		const i = quiz.q[quiz.n], n = quiz.q.length;
		if (!i) { say.className = 'say'; say.innerHTML = ''; sheet.innerHTML = `<div class="hd"><h2>${quiz.right} of ${n}</h2></div><div class="bd"><p>${quiz.wrong.length ? 'Go over these, then try again.' : 'Every one right.'}</p><ul class="list">${quiz.wrong.map(pill).join('')}</ul><div class="row"><button class="pill go" id="again">Test again</button><button class="pill" id="quit">Back to the model</button></div></div>`; const w = quiz.wrong; wire(); sheet.querySelectorAll('[data-i]').forEach((b) => { const f = b.onclick; b.onclick = () => { quizOff(); f(); }; }); void w; $('#again').onclick = begin; $('#quit').onclick = () => { quizOff(); paint(); draw(); }; return; }
		say.className = 'say q'; say.innerHTML = quiz.mode === 'find' ? `<b>Tap: ${esc(i.name)}</b><span>${quiz.said === null ? 'Turn the model if you need to.' : quiz.said ? 'Right.' : `That was ${esc(quiz.hit)}. The green one is ${esc(i.name)}.`}</span>` : `<b>Name the ${quiz.said === null ? 'gold' : 'green'} part</b>`;
		sheet.innerHTML = `<div class="hd"><h2>Question ${quiz.n + 1} of ${n}</h2><button class="pill" id="quit">Stop</button></div><div class="bd">${quiz.mode === 'name' ? `<div class="row" style="margin:0 0 .7rem">${quiz.opts.map((o, k) => `<button class="pill${quiz.said !== null ? (o === i ? ' good' : quiz.chose === o ? ' bad' : '') : ''}" data-o="${k}" ${quiz.said !== null ? 'disabled' : ''}>${esc(o.name)}</button>`).join('')}</div>` : quiz.said === null ? `<p class="soft">Tap it on the model.${body ? ' Both sides of the body count.' : ''}</p>` : ''}${quiz.said !== null ? `<p>${esc(i.what)} ${esc(i.use)}</p><button class="pill go" id="nx">${quiz.n + 1 < n ? 'Next question' : 'See your score'}</button>` : quiz.mode === 'find' ? '<button class="pill" id="give">Show me</button>' : ''}</div>`;
		sheet.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => { quiz.chose = quiz.opts[+b.dataset.o]; result(quiz.chose === i, i); })); $('#quit').onclick = () => { quizOff(); paint(); draw(); }; const nx = $('#nx'); if (nx) nx.onclick = () => { quiz.n++; ask(); }; const g = $('#give'); if (g) g.onclick = () => { quiz.hit = 'not found'; result(false, i); say.innerHTML = `<b>${esc(i.name)}</b><span>It is the green one.</span>`; };
	}
	function quizOff() { quiz = null; say.className = 'say'; say.innerHTML = ''; }

	/* ---- tools ---- */
	const press = (id, on) => $('#' + id).setAttribute('aria-pressed', on), slider = (html) => { $('.sl')?.remove(); if (html) { const s = el(html); view.append(s); return s; } };
	function cutOn(c) {
		press('cut', true); press('apart', false); if (v.explode) v.setExplode(0); v.setCut(c); c = v.cut; const s = slider(`<div class="sl"><span class="seg">${[['z', 'Front'], ['x', 'Side'], ['y', 'Top']].map(([a, n]) => `<button data-x="${a}" aria-pressed="${a === c.axis}">${n}</button>`).join('')}</span><input type="range" min="0" max="1" step=".005" value="${c.at}" aria-label="Where to cut"></div>`);
		s.querySelector('input').oninput = (e) => v.setCut({ ...v.cut, at: +e.target.value }); s.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => cutOn({ axis: b.dataset.x, at: 0.5 })));
	}
	function apart(k) { if (v.cut) { v.setCut(null); press('cut', false); } press('apart', k > 0); if (!k) { v.setExplode(0); slide(); return; } const s = slider(`<div class="sl"><span>Apart</span><input type="range" min="0" max="1" step=".01" value="${k}" aria-label="How far apart"></div>`); v.setExplode(k); s.querySelector('input').oninput = (e) => v.setExplode(+e.target.value); if (!body) v.look(v.parts.filter((p) => p.state !== 'off'), null, false, 1.05); }
	$('#back').onclick = leave; $('#reset').onclick = () => { if (v.explode) apart(0); if (v.cut && !m.cut) { v.setCut(null); press('cut', false); slider(''); } if (notes?.[sys]) v.chart(v.parts.filter((p) => p.state === 'on'), words(sys), eye()); else v.look(v.parts.filter((p) => p.state !== 'faint' && p.state !== 'off' && (!m.near || sys || p.sys === m.near)), eye()); };
	$('#cut').onclick = () => { if (v.cut) { v.setCut(null); press('cut', false); slide(); } else cutOn({ axis: 'z', at: 0.5 }); };
	$('#apart').onclick = () => apart(v.explode ? 0 : 0.6); $('#names').onclick = () => { names = !names; press('names', names); v.wake(); drawn(); };
	$('#ghost').onclick = () => { ghost = !ghost; press('ghost', ghost); paint(); }; if (C.solo) $('#ghost').hidden = true;
	$('#play').onclick = () => { running = !running; press('play', running); $('#play').innerHTML = icon(running ? 'pause' : 'play'); saying(); };
	function step() { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; if (!tick || !running || document.hidden) return false; t += dt * tick.rate; const r = tick.run(v, t, sys || S[0].id); if (!liveNow && r[0] !== readout[0]) { readout = r; saying(); } return true; }
	/** Names on the picture: the chosen part, or up to a dozen, in two columns with a line to each. */
	function drawn() {
		const W = view.clientWidth, H = view.clientHeight, svg = $('.lines'); for (const x of tags) x.remove(); tags = []; svg.innerHTML = '';
		const N = !notes || v.explode || only ? [] : notes[sys] || []; for (const [w, x, y, k = '', c] of N) { if (quiz && k.includes('n')) continue; const q = v.spot(x, y), d = el(`<span class="nt${k.includes('n') ? ' nn' : ''}"${c ? ` style="color:${c}"` : ''}>${esc(w)}</span>`); view.append(d); tags.push(d); const b = d.offsetWidth; d.style.transform = `translate(${Math.max(2, Math.min(W - b - 56, k.includes('l') ? q.x - b : k.includes('r') ? q.x : q.x - b / 2))}px,${q.y - d.offsetHeight / 2}px)`; }
		if (quiz) return;
		if (item) { const ps = partsOf(item).filter((p) => p.on); if (!ps.length) return; const s = ps.map((p) => v.screen(p)).sort((a, b) => a.z - b.z)[0], d = el(`<span class="tag">${esc(item.name)}</span>`); view.append(d); d.style.transform = `translate(${Math.max(4, Math.min(W - d.offsetWidth - 58, s.x - d.offsetWidth / 2))}px,${Math.max(4, Math.min(H - 80, s.y - 46))}px)`; tags.push(d); return; }
		if (!names) return; const A = list().map((i) => { const ps = partsOf(i).filter((p) => p.on && p.a > 0.3); return ps.length && { i, s: ps.map((p) => v.screen(p)).sort((a, b) => a.z - b.z)[0] }; }).filter((x) => x && x.s.x > 0 && x.s.x < W && x.s.y > 0 && x.s.y < H).sort((a, b) => a.s.z - b.s.z).slice(0, W < 600 ? 14 : 24);
		for (const side of [0, 1]) { const q = A.filter((x) => x.s.x < W / 2 === !side).sort((a, b) => a.s.y - b.s.y), top = tick ? 74 : 10, gap = Math.min(30, (H - top - 76) / Math.max(1, q.length)); let y = top; q.forEach((x, k) => { y = Math.max(y, Math.min(x.s.y - 9, H - 70 - (q.length - k) * gap)); const d = el(`<span class="lb">${esc(x.i.name)}</span>`); view.append(d); tags.push(d); const w = d.offsetWidth, X = side ? W - w - 60 : 8; d.style.transform = `translate(${X}px,${y}px)`; svg.insertAdjacentHTML('beforeend', `<line x1="${side ? X - 3 : X + w + 3}" y1="${y + 10}" x2="${x.s.x}" y2="${x.s.y}"/>`); y += gap; }); }
	}
	draw(); bar(); start();
	return () => { dead = true; cancelAnimationFrame(v.raf); v.ro.disconnect(); v.ctl.dispose(); v.clear(); if (!v.soft) { v.r.dispose(); v.r.forceContextLoss(); } };
}
