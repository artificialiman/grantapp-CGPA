// Each knot is closed into a ring and its determinant worked out from its crossings: unknot 1, trefoil 3, figure-eight 5, reef 9.
import test from 'node:test'; import assert from 'node:assert/strict'; import { CatmullRomCurve3, Vector3 } from 'three';
import { BOWLINE, EIGHT, REEF_A, REEF_B, clove } from '../src/models/knots.js';
const curve = (p, n = 260) => new CatmullRomCurve3(p.map((q) => new Vector3(...q)), false, 'centripetal').getPoints(n).map((v) => [v.x, v.y, v.z]);
export function determinant(P) {
	const n = P.length, X = []; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const [a, b, c, d] = [P[i], P[(i + 1) % n], P[j], P[(j + 1) % n]], r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], q = r[0] * s[1] - r[1] * s[0]; if (Math.abs(q) < 1e-12) continue; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / q, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / q; if (t < 0 || t >= 1 || u < 0 || u >= 1) continue; const over = a[2] + t * (b[2] - a[2]) > c[2] + u * (d[2] - c[2]); X.push(over ? { o: i + t, u: j + u } : { o: j + u, u: i + t }); }
	const cuts = X.map((x) => x.u).sort((a, b) => a - b), m = cuts.length; if (m < 2) return 1; const arc = (t) => { let k = cuts.findIndex((c) => t <= c); return k < 0 ? 0 : k; }; const A = X.map((x) => { const r = Array(m).fill(0), k = cuts.indexOf(x.u); r[arc(x.o)] += 2; r[k] -= 1; r[(k + 1) % m] -= 1; return r; });
	const B = A.slice(1).map((r) => r.slice(1)), k = m - 1; let det = 1; for (let i = 0; i < k; i++) { let p = i; for (let j = i; j < k; j++) if (Math.abs(B[j][i]) > Math.abs(B[p][i])) p = j; if (Math.abs(B[p][i]) < 1e-9) return 0; [B[i], B[p]] = [B[p], B[i]]; det *= B[i][i]; for (let j = i + 1; j < k; j++) { const f = B[j][i] / B[i][i]; for (let c = i; c < k; c++) B[j][c] -= f * B[i][c]; } } return Math.round(Math.abs(det));
}
const tre = Array.from({ length: 200 }, (_, i) => { const t = (i / 200) * 2 * Math.PI; return [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t)]; });
test('the test itself: a trefoil gives 3', () => assert.equal(determinant(tre), 3));
test('figure-eight', () => assert.equal(determinant([...curve(EIGHT), [3.5, 4, 0], [-3.5, 4, 0]]), 5));
test('reef', () => assert.equal(determinant([...curve(REEF_A), [-3.5, -4, 0], [3.5, -4, 0], ...curve(REEF_B).reverse(), [3.5, 4, 0], [-3.5, 4, 0]]), 9));
const ring = (p) => determinant([...curve(p, 420), [0.3, -1.75, 3], [4, -1.7, 3], [4, 3.4, 3], [0.2, 3.4, 3]]);
// The crossings follow the usual way of tying it: the working part lies over the standing part, the end comes up through the eye,
// round behind the standing part, and down through the eye. Any one crossing the wrong way gives another number, or none.
const flip = (i) => BOWLINE.map((q, k) => (k === i ? [q[0], q[1], -2 * q[2]] : q));
test('bowline', () => { assert.equal(ring(BOWLINE), 13); for (const i of [12, 21, 23, 26, 29, 32]) { const w = ring(flip(i)); assert.notEqual(w, 13, `crossing ${i} the wrong way must not pass`); } });
test('clove hitch falls open when the post is taken out', () => { const c = clove().map(([x, y, z]) => [x, y, z]); assert.equal(determinant([...curve(c, 420), [0.06, 1, -9], [0.4, 9, -9], [0.4, -9, -9], [-0.06, -9, -9]]), 1); });
for (const [n, ps, r] of [['figure-eight', [EIGHT], 0.1], ['reef', [REEF_A, REEF_B], 0.1], ['bowline', [BOWLINE], 0.085], ['clove hitch', [clove()], 0.085]]) test(n + ': the rope does not pass through itself', () => {
	const Q = ps.map((p) => curve(p, 420)); let min = 9, where; const len = (c, i, j) => { let s = 0; for (let k = i; k < j; k++) s += Math.hypot(...c[k].map((v, q) => v - c[k + 1][q])); return s; };
	for (let a = 0; a < Q.length; a++) for (let b = a; b < Q.length; b++) for (let i = 0; i < Q[a].length; i += 2) for (let j = a === b ? i + 2 : 0; j < Q[b].length; j += 2) { const d = Math.hypot(...Q[a][i].map((v, q) => v - Q[b][j][q])); if (d < min && d < 1.75 * r && !(a === b && len(Q[a], i, j) < 5 * r)) { min = d; where = [Q[a][i], Q[b][j]].map((p) => p.map((v) => v.toFixed(2)).join()); } } assert.ok(min === 9, `${min.toFixed(3)} apart at ${where}, rope is ${2 * r} thick`);
});
