// Makes a three-view drawing from a solid: seen edges full, hidden edges dashed, centre lines and sizes. First angle:
// the front view, the plan below it, and the view from the left on the right-hand side.
import { Raycaster, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V = [{ d: [0, 0, 1], u: (p) => [p.x, -p.y] }, { d: [0, 1, 0], u: (p) => [p.x, p.z] }, { d: [-1, 0, 0], u: (p) => [p.z, -p.y] }];
export function lines(geometry, view) {
	let g = geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g = mergeVertices(g, 0.01);
	const P = g.attributes.position, I = g.index.array, E = new Map(), a = new Vector3(), b = new Vector3(), c = new Vector3(), dir = new Vector3(...view.d), at = (i) => new Vector3().fromBufferAttribute(P, i);
	for (let t = 0; t < I.length; t += 3) { a.copy(at(I[t])); b.copy(at(I[t + 1])); c.copy(at(I[t + 2])); const n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.length() < 1e-4) continue; n.normalize(); for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { const i = I[t + x], j = I[t + y], k = i < j ? i + '_' + j : j + '_' + i; (E.get(k) || E.set(k, { i, j, n: [], o: I[t + (3 - x - y)] }).get(k)).n.push(n); } }
	const bvh = new MeshBVH(g), ray = new Raycaster(), out = [];
	for (const e of E.values()) {
		const p = at(e.i), q = at(e.j), m = p.clone().add(q).multiplyScalar(0.5);
		// where a cut leaves a long edge against two short ones, find the face on the other side by feeling for it
		if (e.n.length < 2) { const along = q.clone().sub(p).normalize(), out1 = m.clone().sub(at(e.o)); out1.addScaledVector(along, -out1.dot(along)).normalize(); ray.set(m.clone().addScaledVector(out1, 0.03).addScaledVector(e.n[0], 0.2), e.n[0].clone().negate()); const h = bvh.raycastFirst(ray.ray, 2); if (h && h.distance < 0.4) e.n.push(h.face.normal.clone()); }
		const f = e.n.map((n) => n.dot(dir)), sharp = e.n.length < 2 || e.n[0].dot(e.n[1]) < 0.9, turn = e.n.length > 1 && (f[0] > 1e-4) !== (f[1] > 1e-4); if (!sharp && !turn) continue;
		const A = view.u(p), B = view.u(q); if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 0.05) continue;
		// an edge is seen if nothing lies between its middle and the eye; look from just beside it so its own faces do not count
		const n = e.n.reduce((s, x) => s.add(x), new Vector3()).normalize().multiplyScalar(0.05); ray.set(m.clone().add(n).addScaledVector(dir, 0.05), dir); const hit = bvh.raycastFirst(ray.ray, 2); out.push({ A, B, seen: !hit });
	}
	return tidy(out);
}
/** Joins pieces that lie on one line, and drops hidden lines that fall under seen ones. */
function tidy(L) {
	const G = new Map(); for (const l of L) { let dx = l.B[0] - l.A[0], dy = l.B[1] - l.A[1]; const n = Math.hypot(dx, dy); dx /= n; dy /= n; if (dx < -1e-4 || (Math.abs(dx) < 1e-4 && dy < 0)) { dx = -dx; dy = -dy; } const c = l.A[0] * dy - l.A[1] * dx, k = [dx.toFixed(2), dy.toFixed(2), c.toFixed(1)].join(); const s = [l.A, l.B].map((p) => p[0] * dx + p[1] * dy).sort((a, b) => a - b); (G.get(k) || G.set(k, { dx, dy, c, seen: [], hid: [] }).get(k))[l.seen ? 'seen' : 'hid'].push(s); }
	const join = (a) => { a.sort((x, y) => x[0] - y[0]); const o = []; for (const s of a) { const l = o[o.length - 1]; if (l && s[0] <= l[1] + 0.06) l[1] = Math.max(l[1], s[1]); else o.push([...s]); } return o; }, out = [];
	for (const g of G.values()) { const S = join(g.seen); let H = join(g.hid); for (const s of S) H = H.flatMap((h) => (s[1] <= h[0] || s[0] >= h[1] ? [h] : [[h[0], s[0]], [s[1], h[1]]].filter((x) => x[1] - x[0] > 0.1))); const p = (t) => [g.dx * t + g.c * g.dy, g.dy * t - g.c * g.dx]; for (const [set, seen] of [[S, true], [H, false]]) for (const s of set) out.push({ A: p(s[0]), B: p(s[1]), seen }); }
	return out;
}
export function drawing(solid, features) {
	if (!solid || !features?.length) return '<p class="soft">Nothing to draw yet.</p>'; const g = solid.geometry; g.computeBoundingBox(); const { min, max } = g.boundingBox, W = max.x - min.x, H = max.y - min.y, D = max.z - min.z, gap = 34, T = [[-min.x, max.y], [-min.x, H + gap - min.z], [W + gap - min.z, max.y]]; let s = '';
	const pt = (v, p) => [p[0] + T[v][0], p[1] + T[v][1]], ln = (a, b, st) => `<line x1="${a[0].toFixed(2)}" y1="${a[1].toFixed(2)}" x2="${b[0].toFixed(2)}" y2="${b[1].toFixed(2)}" ${st}/>`;
	V.forEach((v, i) => { for (const l of lines(g, v)) s += ln(pt(i, l.A), pt(i, l.B), l.seen ? 'stroke="#101735" stroke-width=".9"' : 'stroke="#101735" stroke-width=".45" stroke-dasharray="2.6 1.4"'); });
	const thin = 'stroke="#c0392f" stroke-width=".3"', cl = 'stroke="#2d6fb8" stroke-width=".3" stroke-dasharray="5 1.2 1 1.2"', txt = (x, y, t, r = 0, an = 'middle') => `<text x="${x}" y="${y}" font-size="5" fill="#c0392f" text-anchor="${an}"${r ? ` transform="rotate(${r} ${x} ${y})"` : ''}>${t}</text>`, arrow = (x, y, dx, dy) => `<path d="M${x} ${y}l${-dx * 2.4 - dy * 0.8} ${-dy * 2.4 - dx * 0.8}l${dy * 1.6} ${dx * 1.6}z" fill="#c0392f"/>`;
	const hor = (x0, x1, y, from, t) => ln([x0, from], [x0, y + (y > from ? 1.5 : -1.5)], thin) + ln([x1, from], [x1, y + (y > from ? 1.5 : -1.5)], thin) + ln([x0, y], [x1, y], thin) + arrow(x0, y, -1, 0) + arrow(x1, y, 1, 0) + txt((x0 + x1) / 2, y - 1, t), ver = (y0, y1, x, from, t) => ln([from, y0], [x + (x > from ? 1.5 : -1.5), y0], thin) + ln([from, y1], [x + (x > from ? 1.5 : -1.5), y1], thin) + ln([x, y0], [x, y1], thin) + arrow(x, y0, 0, -1) + arrow(x, y1, 0, 1) + txt(x - 1, (y0 + y1) / 2, t, -90);
	const near = (a, b) => Math.abs(a - b) < 0.01, done = new Set(), once = (k, f) => { if (!done.has(k)) { done.add(k); s += f(); } }; let up = -5, left = -5, right = W + 5, low = H + gap + D + 6; const n1 = (x) => +x.toFixed(1);
	// sizes and places of each feature, smallest nearest the view, all measured from the left, the base and the back
	const X = [], Y = [], Z = [], add = (L, a, b) => { if (b - a > 0.01 && !L.some((q) => near(q[0], a) && near(q[1], b))) L.push([a, b]); };
	for (const f of features) { if (f.kind === 'block') { [[X, 0, W, min.x], [Y, 1, H, min.y], [Z, 2, D, min.z]].forEach(([L, i, , o]) => { add(L, f.at[i] - o, f.at[i] + f.size[i] - o); if (f.at[i] - o > 0.01 && !near(f.at[i] + f.size[i] - o, [W, H, D][i])) add(L, 0, f.at[i] - o); }); }
		else { const o = [min.x, min.y, min.z], c = f.at.map((p, i) => p - o[i]); ['x', 'y', 'z'].forEach((a, i) => { const L = [X, Y, Z][i]; if (a === f.axis) { const e = Math.min([W, H, D][i], c[i] + f.size[1]); add(L, Math.max(0, c[i]), e); } else if (!near(c[i], [W, H, D][i] / 2) || f.op === 'cut') add(L, 0, c[i]); });
			const v = f.axis === 'z' ? 0 : f.axis === 'y' ? 1 : 2, r = f.size[0] / 2, q = pt(v, V[v].u({ x: f.at[0], y: f.at[1], z: f.at[2] })); s += ln([q[0] - r - 3, q[1]], [q[0] + r + 3, q[1]], cl) + ln([q[0], q[1] - r - 3], [q[0], q[1] + r + 3], cl); const same = features.filter((x) => x.kind === 'cylinder' && x.op === f.op && x.axis === f.axis && x.size[0] === f.size[0]);
			once(`d${f.axis}${f.op}${f.size[0]}`, () => { const k = [...done].filter((x) => x[0] === 'd').length, a = -0.75 + k * 0.62, e = [q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r], xe = pt(v, [0, 0])[0] + (v === 2 ? max.z : max.x) + 5, ye = q[1] - 18 + k * 9; return ln(e, [xe, ye], thin) + txt(xe + 0.6, ye + 1.4, `${same.length > 1 ? same.length + ' × ' : ''}Ø${f.size[0]}`, 0, 'start'); }); } }
	const by = (a, b) => a[1] - a[0] - (b[1] - b[0]); add(X, 0, W); add(Y, 0, H); add(Z, 0, D);
	for (const [a, b] of X.sort(by)) { s += hor(a, b, up, 0, n1(b - a)); up -= 7; } for (const [a, b] of Y.sort(by)) { s += ver(H - b, H - a, left, 0, n1(b - a)); left -= 7; } let zl = -5; for (const [a, b] of Z.sort(by)) { s += ver(H + gap + a, H + gap + b, zl, 0, n1(b - a)); zl -= 7; } left = Math.min(left, zl); void right;
	const name = (x, y, t) => `<text x="${x}" y="${y}" font-size="4.8" fill="#51607f" text-anchor="middle">${t}</text>`; s += name(W / 2, H + 9, 'Front') + name(W / 2, low + 2, 'Plan') + name(W + gap + D / 2, H + 9, 'From the left');
	const x0 = left - 5, y0 = up - 4, w = W + gap + D + 24 - x0, h = low + 8 - y0; return `<svg class="dr" viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="Three-view drawing">${s}</svg>`;
}
