// Solid modelling by adding and cutting simple shapes. Sizes in millimetres.
import { ADDITION, Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';
import { box, cyl } from './geo.js';
const ev = new Evaluator(); ev.useGroups = false; ev.attributes = ['position', 'normal'];
/** One feature: {op: 'add'|'cut', kind: 'block'|'cylinder', size: [w, h, d] or [diameter, length], axis, at: [x, y, z]} in mm. */
function solid(f, grow = 0) {
	const g = f.kind === 'block' ? box(...f.size.map((s) => s + grow * 2), f.at.map((p, i) => p + f.size[i] / 2)) : cyl(f.size[0] / 2, f.size[1] + grow * 2, f.at.map((p, i) => p + ('xyz'[i] === f.axis ? f.size[1] / 2 : 0)), f.axis, f.size[0] / 2, 64);
	const b = new Brush(g); b.updateMatrixWorld(); return b;
}
export function build(features) {
	let a = null; for (const f of features) { if (f.op === 'add') a = a ? ev.evaluate(a, solid(f), ADDITION) : solid(f); else if (a) a = ev.evaluate(a, solid(f, 0.02), SUBTRACTION); }
	return a;
}
export function volume(g) { const p = g.attributes.position.array, i = g.index?.array, n = i ? i.length : p.length / 3; let v = 0; for (let k = 0; k < n; k += 3) { const [a, b, c] = [0, 1, 2].map((q) => (i ? i[k + q] : k + q) * 3); v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } return Math.abs(v / 6); }
/** How close two solids are: shared volume over total volume, with what is extra and what is missing (mm3). */
export function compare(a, b) { const va = volume(a.geometry), vb = volume(b.geometry), both = volume(ev.evaluate(a, b, INTERSECTION).geometry); return { score: both / (va + vb - both), extra: va - both, missing: vb - both, va, vb }; }

