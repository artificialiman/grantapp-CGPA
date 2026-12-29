// Shapes for the machines, materials and landforms. Each returns an indexed geometry with position and normal only.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const R = Math.PI / 180;
const fix = (g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.morphAttributes = {}; g.clearGroups(); return g; };
export const at = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * R, r[1] * R, r[2] * R)), new THREE.Vector3(...s))); return g; };
export const box = (w, h, d, p, r) => at(fix(new THREE.BoxGeometry(w, h, d)), p, r);
/** axis: 'x' | 'y' | 'z' */
const turn = { x: [0, 0, -90], y: [0, 0, 0], z: [90, 0, 0] };
export const cyl = (r, h, p, axis = 'y', r2 = r, seg = 32) => at(at(fix(new THREE.CylinderGeometry(r2, r, h, seg)), [0, 0, 0], turn[axis]), p);
export const ball = (r, p, s, seg = 24) => at(fix(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7))), p, [0, 0, 0], s);
export const ring = (r, t, p, axis = 'y', arc = 360, seg = 48) => at(at(fix(new THREE.TorusGeometry(r, t, 12, seg, arc * R)), [0, 0, 0], axis === 'y' ? [90, 0, 0] : axis === 'x' ? [0, 90, 0] : [0, 0, 0]), p);
/** Profile [[radius, along], ...] turned round an axis. Give a closed loop for a solid with a hole. */
export const lathe = (pts, axis = 'y', p, seg = 48, close = true) => { const q = pts.map((a) => new THREE.Vector2(Math.max(a[0], 0), a[1])); if (close) q.push(q[0].clone()); const g = fix(new THREE.LatheGeometry(q, seg).toNonIndexed()); g.computeVertexNormals(); return at(at(smooth(g, 38), [0, 0, 0], turn[axis]), p); };
/** Tube with outer radius r, inner radius r0 and length h. */
export const pipe = (r, r0, h, p, axis = 'y', seg = 48) => lathe([[r0, -h / 2], [r, -h / 2], [r, h / 2], [r0, h / 2]], axis, p, seg);
export const rope = (pts, r, seg = 60, closed = false, rs = 10) => { const g = fix(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), closed, 'centripetal'), seg, r, rs, closed)); if (closed) return g; const a = pts[0], b = pts[pts.length - 1]; return join(g, ball(r, a, [1, 1, 1], 10), ball(r, b, [1, 1, 1], 10)); };
/** 2D outline [[x, y], ...] with holes, given thickness d in z, centred on z. */
export const slab = (pts, d, holes = [], p, r) => { const s = new THREE.Shape(pts.map((q) => new THREE.Vector2(...q))); for (const h of holes) s.holes.push(h.r ? new THREE.Path().absarc(h.x, h.y, h.r, 0, Math.PI * 2, true) : new THREE.Path(h.map((q) => new THREE.Vector2(...q)))); return at(at(fix(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 24 })), [0, 0, -d / 2]), p, r); };
export const join = (...g) => mergeGeometries(g.flat(9).map((x) => { if (!x.attributes.normal) x.computeVertexNormals(); return fix(x); }));
/** n copies round an axis. */
export const around = (n, axis, make) => join(Array.from({ length: n }, (_, i) => at(make(i), [0, 0, 0], axis === 'x' ? [(360 / n) * i, 0, 0] : axis === 'y' ? [0, (360 / n) * i, 0] : [0, 0, (360 / n) * i])));
/** Recalculates normals, sharing them only across edges flatter than the angle. */
export function smooth(g, deg = 40) {
	const n = g.index ? g.toNonIndexed() : g, P = n.attributes.position.array, F = [], at = new Map(), N = new Float32Array(P.length), a = new THREE.Vector3(), b = new THREE.Vector3(), key = (i) => `${P[i].toFixed(4)},${P[i + 1].toFixed(4)},${P[i + 2].toFixed(4)}`;
	for (let i = 0; i < P.length; i += 9) { a.set(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]); b.set(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]); const f = a.clone().cross(b); F.push(f); for (let k = 0; k < 9; k += 3) { const q = key(i + k); (at.get(q) || at.set(q, []).get(q)).push(i / 9); } }
	const U = F.map((f) => f.clone().normalize()), c = Math.cos(deg * R);
	for (let i = 0; i < P.length; i += 3) { const f = (i / 9) | 0, s = new THREE.Vector3(); for (const o of at.get(key(i))) if (U[o].dot(U[f]) >= c) s.add(F[o]); s.normalize(); N[i] = s.x; N[i + 1] = s.y; N[i + 2] = s.z; }
	const keep = P.length / 9; const pp = [], nn = []; for (let f = 0; f < keep; f++) if (F[f].lengthSq() > 1e-16) for (let k = 0; k < 9; k++) { pp.push(P[f * 9 + k]); nn.push(N[f * 9 + k]); }
	const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); return mergeVertices(o, 1e-4);
}
/** Solid between two heights over a rectangle: a layer of rock. top and bot are functions of (x, z). keep(x, z) may leave cells out. */
export function layer(x0, x1, z0, z1, top, bot, nx = 48, nz = 12) {
	const P = [], q = (...v) => { const [a, b, c, d] = v; P.push(...a, ...b, ...c, ...a, ...c, ...d); }, X = (i) => x0 + ((x1 - x0) * i) / nx, Z = (j) => z0 + ((z1 - z0) * j) / nz, T = (i, j) => [X(i), Math.max(top(X(i), Z(j)), bot(X(i), Z(j))), Z(j)], B = (i, j) => [X(i), bot(X(i), Z(j)), Z(j)];
	for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { q(T(i, j), T(i, j + 1), T(i + 1, j + 1), T(i + 1, j)); q(B(i, j), B(i + 1, j), B(i + 1, j + 1), B(i, j + 1)); }
	for (let i = 0; i < nx; i++) { q(B(i, nz), B(i + 1, nz), T(i + 1, nz), T(i, nz)); q(B(i + 1, 0), B(i, 0), T(i, 0), T(i + 1, 0)); }
	for (let j = 0; j < nz; j++) { q(B(0, j), B(0, j + 1), T(0, j + 1), T(0, j)); q(B(nx, j + 1), B(nx, j), T(nx, j), T(nx, j + 1)); }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return smooth(g, 35);
}
export const M = { move: (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), rot: (axis, a, p = [0, 0, 0]) => { const v = axis === 'x' ? new THREE.Vector3(1, 0, 0) : axis === 'y' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1); return new THREE.Matrix4().makeTranslation(...p).multiply(new THREE.Matrix4().makeRotationAxis(v, a)).multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])); } };
