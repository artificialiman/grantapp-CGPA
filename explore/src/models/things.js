import { Matrix4, Color } from 'three';
import { M, around, at, ball, box, cyl, join, lathe, layer, pipe, ring, rope, slab, smooth } from '../geo.js';
import { BoxGeometry } from 'three';
const S = Math.sin, C = Math.cos, PI = Math.PI, ST = '#aeb8c6', DK = '#6d7788', CU = '#c9743a', AL = '#c8ced6', IR = '#8b93a1', CO = '#b9b3a6';
const P = (geo, color, o = {}) => ({ geo, color, mat: 'metal', ...o }), plain = { mat: 'plain' }, inner = { noCut: true };

/* ---------------------------------------------------------------- four-stroke engine: crank along z, cut at z = 0 */
const r = 0.4, L = 1.3, pin = 0.4 + L;
function engine() {
	const half = [[-0.75, 2.1], [-0.36, 2.1], [-0.36, 2.2], [-0.5, 2.35], [-0.75, 2.42]], flip = (p) => p.map(([x, y]) => [-x, y]).reverse();
	const roof = [[-0.06, 2.1], [0.06, 2.1], [0.06, 2.22], [0.22, 2.46], [0.5, 2.6], [0.75, 2.68], [0.75, 2.85], [-0.75, 2.85], [-0.75, 2.68], [-0.5, 2.6], [-0.22, 2.46], [-0.06, 2.22]];
	const solid = [[-0.75, 2.1], [0.75, 2.1], [0.75, 2.85], [-0.75, 2.85]];
	const cam = (x) => { const lobe = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 2 * PI, d = Math.max(0, C(a)) ** 3; return [x + S(a) * (0.1 + 0.11 * d), 3.24 - C(a) * (0.1 + 0.11 * d)]; }); return join(slab(lobe, 0.2), cyl(0.06, 2.1, [x, 3.24, 0], 'z')); };
	const valve = (x) => join(lathe([[0, 2.11], [0.15, 2.11], [0.15, 2.14], [0.05, 2.22], [0.028, 2.3], [0.028, 3.02], [0, 3.02]], 'y', [x, 0, 0], 28, false));
	const spring = (x) => rope(Array.from({ length: 80 }, (_, i) => [x + 0.085 * C(i * 0.45), 2.87 + (i / 80) * 0.14, 0.085 * S(i * 0.45)]), 0.012, 240, false, 6);
	const web = [[-0.17, 0.5], [-0.08, 0.57], [0.08, 0.57], [0.17, 0.5], [0.2, 0], [0.42, -0.18], [0.36, -0.42], [0, -0.52], [-0.36, -0.42], [-0.42, -0.18], [-0.2, 0]];
	const flat = (a, b, o) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, z]) => [x, z]), deck = (y0, y1, hole) => slab(flat(0.75, 0.7), y1 - y0, [{ x: 0, y: 0, r: hole }], [0, (y0 + y1) / 2, 0], [90, 0, 0]);
	return {
		piston: P(join(lathe([[0, 1.95], [0.4, 1.95], [0.4, 2.02], [0.425, 2.02], [0.425, 2.05], [0, 2.05]], 'y', undefined, 48, false), lathe([[0.34, 1.45], [0.425, 1.45], [0.425, 1.8], [0.4, 1.8], [0.4, 1.95], [0, 1.95], [0, 1.88], [0.34, 1.86]], 'y', undefined, 48, false)), AL, { ex: [0, 1.9, 0] }),
		rings: P(join(pipe(0.432, 0.4, 0.025, [0, 1.99, 0]), pipe(0.432, 0.4, 0.025, [0, 1.92, 0]), pipe(0.432, 0.4, 0.035, [0, 1.85, 0])), '#e0a93b', { ex: [0, 2.4, 0] }),
		gudgeon: P(cyl(0.085, 0.7, [0, pin, 0], 'z'), ST, { ...inner, ex: [0, 1.5, 0.9] }),
		rod: P(join(pipe(0.22, 0.14, 0.2, [0, 0.4, 0], 'z'), pipe(0.14, 0.085, 0.2, [0, pin, 0], 'z'), slab([[-0.11, 0.59], [0.11, 0.59], [0.065, 1.58], [-0.065, 1.58]], 0.11)), '#9aa6b8', { ...inner, ex: [0, 0.9, 0.5] }),
		crank: P(join(cyl(0.16, 0.9, [0, 0, 0.7], 'z'), cyl(0.16, 1.1, [0, 0, -0.8], 'z'), cyl(0.14, 0.3, [0, 0.4, 0], 'z'), slab(web, 0.12, [], [0, 0, 0.18]), slab(web, 0.12, [], [0, 0, -0.18])), '#7f8a9c', inner),
		flywheel: P(join(lathe([[0.16, -0.08], [0.72, -0.08], [0.72, 0.08], [0.55, 0.08], [0.5, 0.03], [0.3, 0.03], [0.26, 0.1], [0.16, 0.1]], 'z', [0, 0, -1.3]), around(72, 'z', () => box(0.035, 0.05, 0.12, [0, 0.74, -1.3]))), DK, { ...inner, ex: [0, 0, -1.2] }),
		inletValve: P(valve(-0.21), '#79b0ef', { ...inner, ex: [-0.5, 0.9, 0] }), exhaustValve: P(valve(0.21), '#e07a5c', { ...inner, ex: [0.5, 0.9, 0] }),
		springs: P(join(spring(-0.21), spring(0.21)), GOLDEN, { ...inner, ex: [0, 1.3, 0] }),
		tappets: P(join(pipe(0.1, 0.02, 0.07, [-0.21, 3.05, 0]), pipe(0.1, 0.02, 0.07, [0.21, 3.05, 0])), ST, { ...inner, ex: [0, 1.7, 0] }),
		inletCam: P(cam(-0.21), '#5d8fcf', { ...inner, ex: [-0.4, 2, 0] }), exhaustCam: P(cam(0.21), '#c4603f', { ...inner, ex: [0.4, 2, 0] }),
		belt: P(join(smooth(slab([[-0.42, 3.24], [-0.36, 3.42], [-0.21, 3.45], [0.21, 3.45], [0.36, 3.42], [0.42, 3.24], [0.12, 0], [0, -0.12], [-0.12, 0]], 0.1, [[[-0.39, 3.24], [-0.09, 0], [0, -0.09], [0.09, 0], [0.39, 3.24], [0.33, 3.39], [0.21, 3.42], [-0.21, 3.42], [-0.33, 3.39]]], [0, 0, 1.12])), cyl(0.1, 0.12, [0, 0, 1.12], 'z')), '#3c4354', { ...plain, ...inner, ex: [0, 0, 1.2] }),
		block: P(join(deck(0.78, 2.1, 0.62), slab([[-0.85, -0.7], [0.85, -0.7], [0.85, 0.6], [0.75, 0.78], [-0.75, 0.78], [-0.85, 0.6]], 1.4, [[[-0.72, -0.7], [-0.72, 0.55], [-0.6, 0.7], [0.6, 0.7], [0.72, 0.55], [0.72, -0.7]].map(([x, y]) => [x, Math.max(y, -0.69)])]), slab([[-0.75, -0.6], [0.75, -0.6], [0.75, 0.7], [-0.75, 0.7]], 0.08, [{ x: 0, y: 0, r: 0.17 }], [0, 0, -0.68])), '#5f6b80', { ex: [0, 0, -1.7] }),
		liner: P(pipe(0.49, 0.433, 1.32, [0, 1.44, 0]), '#a3adbd', { ex: [-1.3, 0, 0] }),
		jacket: P(pipe(0.62, 0.492, 1.2, [0, 1.46, 0]), '#3f9be0', { mat: 'glass', ex: [-2.3, 0, 0] }),
		gasket: P(slab(flat(0.77, 0.72), 0.02, [{ x: 0, y: 0, r: 0.44 }], [0, 2.1, 0], [90, 0, 0]), '#d8a33a', { ex: [0, 0.5, 0] }),
		head: P(join(slab(half, 0.4), slab(flip(half), 0.4), slab(roof, 0.4), slab(solid, 0.5, [], [0, 0, 0.45]), slab(solid, 0.5, [], [0, 0, -0.45])), '#7c879b', { ex: [0, 0.6, -1.2] }),
		cover: P(slab([[-0.6, 2.85], [-0.6, 3.4], [-0.45, 3.58], [0.45, 3.58], [0.6, 3.4], [0.6, 2.85], [0.54, 2.85], [0.54, 3.38], [0.42, 3.52], [-0.42, 3.52], [-0.54, 3.38], [-0.54, 2.85]], 1.4), '#c0392f', { ex: [0, 2.6, 0] }),
		sump: P(join(slab([[-0.9, -0.7], [-0.8, -1.05], [-0.5, -1.2], [0.5, -1.2], [0.8, -1.05], [0.9, -0.7], [0.84, -0.7], [0.75, -1.01], [0.47, -1.14], [-0.47, -1.14], [-0.75, -1.01], [-0.84, -0.7]], 1.4), box(1.6, 0.4, 0.04, [0, -0.9, -0.68])), '#4b5568', { ex: [0, -0.9, 0] }),
		intake: P(join(rope([[-0.76, 2.55, 0], [-1.05, 2.66, 0], [-1.4, 2.7, 0]], 0.17, 40), pipe(0.2, 0.15, 0.3, [-1.62, 2.7, 0], 'x'), cyl(0.42, 0.5, [-2.05, 2.7, 0], 'x', 0.42)), '#54779f', { ...plain, ex: [-1, 0, 0] }),
		throttle: P(at(cyl(0.148, 0.015, [0, 0, 0], 'x'), [-1.62, 2.7, 0], [0, 0, 35]), '#e0a93b', { ...inner, ex: [-1, 0.8, 0] }),
		injector: P(join(cyl(0.05, 0.34, [0, 0, 0]), cyl(0.028, 0.16, [0, -0.24, 0]), box(0.12, 0.1, 0.08, [0, 0.16, 0])), '#6bc08a', { ...plain, ...inner, place: [[-0.86, 2.92, 0], [0, 0, -28]], ex: [-0.8, 1, 0] }),
		plug: P(join(cyl(0.045, 0.2, [0, 2.22, 0]), cyl(0.075, 0.1, [0, 2.42, 0], 'y', 0.075, 6), cyl(0.035, 0.75, [0, 2.8, 0]), rope([[0.045, 2.12, 0], [0.05, 2.075, 0], [0, 2.07, 0]], 0.012, 10)), '#f2efe6', { ...plain, ...inner, ex: [0, 1.4, 0.5] }),
		exhaust: P(join(rope([[0.76, 2.55, 0], [1.1, 2.6, 0], [1.45, 2.2, 0], [1.5, 1.2, 0]], 0.16, 50), cyl(0.27, 0.8, [1.5, 0.75, 0])), '#a0664a', { ex: [1, 0, 0] }),
		gas: P(cyl(0.424, 1, [0, 1.6, 0]), '#7ec3ff', { mat: 'glass', ...inner }),
		waterPump: P(join(cyl(0.22, 0.12, [0.52, 1.2, 0.8], 'z'), cyl(0.14, 0.08, [0.52, 1.2, 0.92], 'z')), '#3f7fb8', { ...inner, ex: [0.6, 0, 1.2] }),
		oilPump: P(join(cyl(0.12, 0.2, [0.3, -0.62, 0.4], 'z'), cyl(0.035, 0.35, [0.3, -0.85, 0.4]), cyl(0.1, 0.05, [0.3, -1.04, 0.4])), '#c99a2e', { ...inner, ex: [0.5, -0.6, 0.8] }),
		filter: P(cyl(0.18, 0.4, [1.06, 0.1, 0.25], 'x'), '#d8d2c2', { ...plain, ...inner, ex: [1, 0, 0.6] }),
		oil: P(slab([[-0.7, -0.98], [-0.46, -1.135], [0.46, -1.135], [0.7, -0.98]], 1.34), '#b9821f', { mat: 'glass', ex: [0, -0.9, 0] })
	};
}
const GOLDEN = '#dcb25a';
function engineTick(v, th) {
	const c = ((th % (4 * PI)) + 4 * PI) % (4 * PI), px = r * S(th), py = r * C(th), y = py + Math.sqrt(L * L - px * px), dy = y - pin, f = Math.asin(px / L), lift = (a, b) => (c > a && c < b ? 0.13 * S(((c - a) / (b - a)) * PI) ** 1.3 : 0), li = lift(0, PI), le = lift(3 * PI, 4 * PI), up = M.move(0, dy, 0), spin = M.rot('z', -th);
	const set = (k, m) => v.key[k] && v.place(v.key[k], m); for (const k of ['piston', 'rings', 'gudgeon']) set(k, up); set('crank', spin); set('flywheel', spin); set('rod', new Matrix4().makeTranslation(px, py, 0).multiply(new Matrix4().makeRotationZ(f)).multiply(M.move(0, -r, 0)));
	set('inletValve', M.move(0, -li, 0)); set('exhaustValve', M.move(0, -le, 0)); set('inletCam', M.rot('z', -(c - PI / 2) / 2, [-0.21, 3.24, 0])); set('exhaustCam', M.rot('z', -(c - 3.5 * PI) / 2, [0.21, 3.24, 0]));
	const top = 2.05 + dy, h = Math.max(0.03, 2.1 - top); set('gas', M.move(0, 2.1, 0).multiply(new Matrix4().makeScale(1, h, 1)).multiply(M.move(0, -2.1, 0)));
	const n = Math.floor(c / PI), k = (c % PI) / PI, g = v.key.gas; if (g) { g.base = new Color(['#7ec3ff', '#a78bd8', '#ff8a2b', '#8f8a86'][n]); g.glow = n === 2 ? 0.7 * (1 - k) : 0; if (g.state === 'on') v.paint(g); }
	const s = v.key.plug; if (s) { const q = n === 1 && k > 0.93 ? 0.9 : n === 2 && k < 0.08 ? 0.9 : 0; if (q !== s.glow && s.state === 'on') { s.glow = q; v.paint(s); } }
	return [['Intake', 'Inlet valve open. The piston goes down and draws in air and fuel.'], ['Compression', 'Both valves shut. The piston squeezes the charge to about a tenth.'], ['Power', 'The spark fires just before the top. Hot gas drives the piston down.'], ['Exhaust', 'Exhaust valve open. The piston pushes the burnt gas out.']][n];
}

/* ---------------------------------------------------------------- turbofan, air flows along +x */
function blades(n, x, r0, r1, chord, tw0, tw1, thick = 0.02) {
	return around(n, 'x', () => { const g = new BoxGeometry(chord, r1 - r0, thick, 3, 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / (r1 - r0) + 0.5, a = tw0 + (tw1 - tw0) * k, u = p.getX(i) * (1 - 0.15 * k), w = p.getZ(i) * (1 - 0.6 * k) * (1 - Math.abs(p.getX(i) / chord) * 1.2) + 0.12 * chord * (0.25 - (p.getX(i) / chord) ** 2) * 4 * 0.6; p.setXYZ(i, u * C(a) - w * S(a), p.getY(i), u * S(a) + w * C(a)); } g.deleteAttribute('uv'); return at(smooth(g, 60), [x, (r0 + r1) / 2, 0]); });
}
function jet() {
	const hub = (x0, r0, x1, r1) => lathe([[0.06, x0], [r0, x0], [r1, x1], [0.06, x1]], 'x'), range = (n, f) => join(Array.from({ length: n }, (_, i) => f(i)));
	return {
		spinner: P(lathe([[0, -1.72], [0.1, -1.68], [0.2, -1.55], [0.28, -1.36], [0.3, -1.25], [0, -1.25]], 'x', undefined, 48, false), '#e8e4da', { ...inner, ex: [-1.5, 0, 0] }),
		fan: P(join(blades(22, -1.3, 0.27, 0.98, 0.34, 0.5, 1.1, 0.03), hub(-1.42, 0.27, -1.15, 0.31)), '#4f5d78', { ...inner, ex: [-1, 0, 0] }),
		lpc: P(join(hub(-1, 0.33, -0.56, 0.36), range(3, (i) => blades(34, -0.93 + i * 0.16, 0.34, 0.53 - i * 0.025, 0.07, 0.5, 0.8))), '#6ea8dc', { ...inner, ex: [-0.6, 0, 0] }),
		hpc: P(join(hub(-0.47, 0.27, 0.2, 0.36), range(8, (i) => blades(40 + i * 3, -0.42 + i * 0.08, 0.27 + i * 0.012, 0.45 - i * 0.008, 0.045, 0.5, 0.8))), '#3f7fc4', { ...inner, ex: [-0.25, 0, 0] }),
		stators: P(join(range(3, (i) => blades(36, -0.85 + i * 0.16, 0.35, 0.54 - i * 0.025, 0.05, -0.4, -0.6)), range(7, (i) => blades(44, -0.38 + i * 0.08, 0.28 + i * 0.012, 0.455 - i * 0.008, 0.028, -0.4, -0.6))), '#c8ced6', { ex: [0, 1.4, 0] }),
		ogv: P(blades(28, -0.62, 0.62, 1.04, 0.2, -0.15, -0.15, 0.03), '#b7c0cd', { ex: [0.2, 1.8, 0] }),
		combustor: P(join(lathe([[0.3, 0.26], [0.32, 0.26], [0.34, 0.4], [0.33, 0.62], [0.31, 0.62], [0.32, 0.4]], 'x'), lathe([[0.45, 0.26], [0.47, 0.28], [0.51, 0.4], [0.46, 0.62], [0.44, 0.62], [0.49, 0.4]], 'x'), lathe([[0.32, 0.24], [0.45, 0.24], [0.45, 0.27], [0.32, 0.27]], 'x')), '#d99a4a', { ex: [0, 0, 1.6] }),
		flame: P(lathe([[0.35, 0.29], [0.42, 0.29], [0.47, 0.42], [0.41, 0.6], [0.36, 0.6], [0.36, 0.42]], 'x'), '#ff7a1f', { ...plain, ex: [0, 0, 1.6] }),
		injectors: P(around(18, 'x', () => join(cyl(0.012, 0.22, [0.2, 0.5, 0]), cyl(0.02, 0.08, [0.24, 0.39, 0], 'x'))), '#6bc08a', { ...inner, ex: [0, 0, 1.1] }),
		hpt: P(join(hub(0.68, 0.33, 0.8, 0.33), blades(60, 0.74, 0.33, 0.47, 0.07, -0.9, -1, 0.03)), '#e2583a', { ...inner, ex: [0.35, 0, 0] }),
		lpt: P(join(hub(0.9, 0.31, 1.42, 0.31), range(4, (i) => blades(54, 0.95 + i * 0.13, 0.31, 0.5 + i * 0.035, 0.065, -0.8, -0.95, 0.025))), '#c9743a', { ...inner, ex: [0.8, 0, 0] }),
		hpShaft: P(pipe(0.13, 0.095, 1.2, [0.15, 0, 0], 'x'), '#8fa9d8', { ...inner, ex: [0, -1.2, 0] }),
		lpShaft: P(cyl(0.07, 2.75, [0.05, 0, 0], 'x'), '#e8c36a', { ...inner, ex: [0, -1.7, 0] }),
		bearings: P(join([-1.08, -0.52, 0.86, 1.5].map((x) => around(14, 'x', () => ball(0.028, [x, 0.17, 0], [1, 1, 1], 10)))), '#f0ede4', { ...inner, ex: [0, -0.7, 0] }),
		coreCase: P(lathe([[0.6, -1.02], [0.62, -1.02], [0.6, -0.5], [0.54, 0.1], [0.57, 0.4], [0.53, 0.68], [0.68, 1.45], [0.66, 1.45], [0.5, 0.68], [0.53, 0.4], [0.48, 0.1], [0.56, -0.5]], 'x'), '#7b8699', { ex: [0, 0, -1.6] }),
		nozzle: P(join(lathe([[0.68, 1.45], [0.7, 1.45], [0.56, 1.95], [0.54, 1.95]], 'x'), lathe([[0, 1.5], [0.32, 1.5], [0.26, 1.8], [0, 2.25]], 'x', undefined, 48, false)), '#9a8778', { ex: [1.6, 0, 0] }),
		nacelle: P(lathe([[1.0, -1.75], [1.08, -1.86], [1.2, -1.75], [1.29, -1.3], [1.26, -0.4], [1.08, 0.55], [1.05, 0.55], [1.12, -0.2], [1.04, -0.6], [1.01, -1.3]], 'x', undefined, 72), '#d9dee6', { ...plain, ex: [0, 0, -2.6] })
	};
}

/* ---------------------------------------------------------------- induction motor, shaft along x */
function motor() {
	const n = 24, o = 0.78, bore = 0.5, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, w = (2 * PI) / n, q = (k, R) => [S(a + k * w) * R, C(a + k * w) * R]; pts.push(q(-0.28, bore), q(-0.08, bore), q(0.12, bore), q(0.28, bore), q(0.24, bore + 0.03), q(0.24, bore + 0.17), q(0.5, bore + 0.18), q(0.76, bore + 0.17), q(0.76, bore + 0.03)); }
	const circle = Array.from({ length: 72 }, (_, i) => [S((i / 72) * 2 * PI) * o, C((i / 72) * 2 * PI) * o]), alongX = (g) => at(g, [0, 0, 0], [0, 90, 0]);
	const coil = (ph) => join([0, 1, 2, 3].flatMap((g) => [0, 1].map((k) => { const s0 = g * 6 + ph * 2 + k, a0 = ((s0 + 0.5) / n) * 2 * PI, a1 = ((s0 + 6.5) / n) * 2 * PI, R = bore + 0.055 + (g % 2) * 0.065, e = (x, R2) => Array.from({ length: 7 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 6; return [x, C(a) * (R2 + 0.05 * S((i / 6) * PI)), -S(a) * (R2 + 0.05 * S((i / 6) * PI))]; }), out = 0.5 + ph * 0.05; return rope([[-0.42, C(a0) * R, -S(a0) * R], [0.42, C(a0) * R, -S(a0) * R], ...e(out, R), [0.42, C(a1) * R, -S(a1) * R], [-0.42, C(a1) * R, -S(a1) * R]], 0.026, 110, false, 7); })));
	return {
		stator: P(alongX(slab(circle, 0.84, [pts.slice().reverse()])), '#8a94a6', { ex: [0, 0, -1.5] }),
		phaseA: P(coil(0), '#e2483a', { ...plain, ex: [0, 1.5, 0] }), phaseB: P(coil(1), '#e8c33a', { ...plain, ex: [0, 1.5, 0] }), phaseC: P(coil(2), '#3f83d8', { ...plain, ex: [0, 1.5, 0] }),
		field: P(join(cyl(0.035, 0.62, [0, -0.05, 0]), cyl(0.1, 0.16, [0, 0.33, 0], 'y', 0.001)), '#ffc53d', { ...plain, ...inner, place: [[-0.95, 0, 0]], ex: [-0.8, 0, 0] }),
		rotor: P(cyl(0.478, 0.84, [0, 0, 0], 'x', 0.478, 64), '#a7afbd', { ...inner, ex: [1.4, 0, 0] }),
		bars: P(around(30, 'x', () => box(0.94, 0.03, 0.035, [0, 0.47, 0])), '#e0a06a', { ...inner, ex: [1.4, 0, 0] }),
		endRings: P(join(pipe(0.488, 0.37, 0.07, [-0.46, 0, 0], 'x'), pipe(0.488, 0.37, 0.07, [0.46, 0, 0], 'x')), CU, { ...inner, ex: [1.4, 0, 0] }),
		shaft: P(join(cyl(0.11, 2.5, [0.18, 0, 0], 'x'), box(0.35, 0.05, 0.05, [1.22, 0.11, 0])), '#cfd5de', { ...inner, ex: [2.4, 0, 0] }),
		bearings: P(join([-0.72, 0.72].flatMap((x) => [pipe(0.24, 0.2, 0.1, [x, 0, 0], 'x'), pipe(0.15, 0.11, 0.1, [x, 0, 0], 'x'), around(9, 'x', () => ball(0.034, [x, 0.176, 0], [1, 1, 1], 12))])), '#e6e9ee', { ...inner, ex: [1.9, 0.9, 0] }),
		frame: P(join(pipe(0.86, 0.785, 1.3, [0, 0, 0], 'x'), around(36, 'x', (i) => box(1.1, 0.12, 0.022, [0, 0.9, 0])), box(0.9, 0.1, 0.3, [0, -0.98, 0.55]), box(0.9, 0.1, 0.3, [0, -0.98, -0.55]), box(0.8, 0.25, 0.1, [0, -0.86, 0.5]), box(0.8, 0.25, 0.1, [0, -0.86, -0.5])), '#3f6f9f', { ...plain, ex: [0, 0, -2.6] }),
		shields: P(join(...[-1, 1].map((s) => lathe([[0.24, s * 0.68], [0.24, s * 0.78], [0.34, s * 0.78], [0.86, s * 0.7], [0.86, s * 0.64], [0.34, s * 0.7]], 'x'))), '#4f82b3', { ...plain, ex: [0, -1.7, 0] }),
		fan: P(join(cyl(0.18, 0.12, [-0.94, 0, 0], 'x'), around(9, 'x', () => box(0.14, 0.42, 0.02, [-0.94, 0.38, 0]))), '#dfe4ea', { ...plain, ...inner, ex: [-1.4, 0, 0] }),
		cowl: P(join(pipe(0.88, 0.84, 0.42, [-0.9, 0, 0], 'x'), ...[0.2, 0.36, 0.52, 0.68, 0.84].map((q) => ring(q, 0.014, [-1.1, 0, 0], 'x')), around(6, 'x', () => box(0.02, 0.7, 0.025, [-1.1, 0.5, 0]))), '#2f3a4e', { ...plain, ex: [-2.3, 0, 0] }),
		terminals: P(join(box(0.46, 0.05, 0.4, [0.1, 1.0, 0]), box(0.42, 0.2, 0.36, [0.1, 1.1, 0]), ...[0, 1, 2].flatMap((i) => [cyl(0.025, 0.1, [-0.02 + i * 0.12, 1.24, 0.07]), cyl(0.025, 0.1, [-0.02 + i * 0.12, 1.24, -0.07])])), '#8d99ab', { ex: [0, 1.4, 0] })
	};
}

/* ---------------------------------------------------------------- crude oil distillation */
function column() {
	const T = 9, y = (i) => -1.35 + i * 0.36, out = [['lpg', 1.95, '#b9d9f5'], ['naphtha', 1.27, '#a9d18e'], ['kerosene', 0.55, '#6db7c9'], ['diesel', -0.17, '#e0b04a'], ['fuelOil', -0.89, '#b06a34']];
	const pipes = {}; out.slice(1).forEach(([k, h, c]) => (pipes[k] = P(join(cyl(0.05, 0.75, [0.86, h, 0], 'x'), cyl(0.19, 0.5, [1.35, h, 0]), cyl(0.05, 0.6, [1.8, h - 0.1, 0], 'x')), c, { ...inner, ex: [0.8, 0, 0] })));
	return {
		shell: P(lathe([[0.5, -2], [0.54, -2], [0.54, 2], [0.46, 2.2], [0.25, 2.34], [0, 2.38], [0, 2.34], [0.23, 2.3], [0.43, 2.17], [0.5, 1.98]], 'y', undefined, 64), '#aeb8c6', { ex: [0, 0, -1.6] }),
		skirt: P(join(pipe(0.56, 0.52, 0.5, [0, -2.25, 0]), pipe(0.7, 0.5, 0.08, [0, -2.5, 0])), '#6d7788', { ex: [0, -0.6, 0] }),
		trays: P(join(Array.from({ length: T }, (_, i) => slab(Array.from({ length: 41 }, (_, k) => { const a = -1.05 + (k / 40) * 2 * (PI - 0.0) * 0.832; return [C(a + PI / 2 + 0.52) * 0.49 * (i % 2 ? 1 : -1), S(a + PI / 2 + 0.52) * 0.49]; }), 0.025, [], [0, y(i), 0], [90, 0, 0]))), '#d6dbe3', { ...inner, ex: [0, 0, 1.4] }),
		caps: P(join(Array.from({ length: T }, (_, i) => [-0.2, 0, 0.2].flatMap((a) => [-0.2, 0, 0.2].map((b) => cyl(0.045, 0.06, [a * 0.9, y(i) + 0.045, b], 'y', 0.03, 12))))), '#e0a93b', { ...inner, ex: [0, 0, 1.4] }),
		downcomers: P(join(Array.from({ length: T }, (_, i) => box(0.015, 0.34, 0.5, [(i % 2 ? -1 : 1) * 0.36, y(i) - 0.11, 0]))), '#8b93a1', { ...inner, ex: [0, 0, 1.8] }),
		liquid: P(join(Array.from({ length: T }, (_, i) => cyl(0.46, 0.05, [0, y(i) + 0.035, 0]))), '#c98a2e', { mat: 'glass', ex: [0, 0, 1.4] }),
		furnace: P(join(box(1, 1.2, 0.9, [-2.1, -1.7, 0]), cyl(0.18, 1.3, [-2.1, -0.5, 0], 'y', 0.13)), '#9b4a38', { ...plain, ex: [-1, 0, 0] }),
		coil: P(rope(Array.from({ length: 40 }, (_, i) => [-2.45 + ((i % 8 < 4 ? i % 4 : 3 - (i % 4)) / 3) * 0.7, -2.1 + Math.floor(i / 4) * 0.09, 0]), 0.03, 200, false, 8), '#ff8a2b', { ...inner, ex: [-1, 0, 1] }),
		feed: P(join(rope([[-1.6, -1.3, 0], [-1.2, -1.2, 0], [-0.9, -1.2, 0], [-0.52, -1.2, 0]], 0.07, 30), cyl(0.06, 0.7, [-2.95, -1.9, 0], 'x')), '#4a3a30', { ...plain, ...inner, ex: [-0.6, 0.6, 0] }),
		steam: P(cyl(0.05, 0.7, [-0.85, -1.85, 0], 'x'), '#dfe7ef', { ...plain, ...inner, ex: [-0.5, -0.3, 0] }),
		residue: P(rope([[0, -1.98, 0], [0, -2.35, 0.2], [0.5, -2.42, 0.3], [1.9, -2.42, 0.3]], 0.06, 40), '#2e2a2a', { ...plain, ...inner, ex: [0.4, -0.5, 0] }),
		overhead: P(rope([[0, 2.38, 0], [0, 2.62, 0], [0.5, 2.68, 0], [1.2, 2.66, 0]], 0.07, 40), '#b9d9f5', { ...plain, ...inner, ex: [0.3, 0.7, 0] }),
		condenser: P(join(cyl(0.2, 0.9, [1.62, 2.62, 0], 'x'), ball(0.2, [1.17, 2.62, 0], [0.5, 1, 1]), ball(0.2, [2.07, 2.62, 0], [0.5, 1, 1])), '#3f9be0', { ...inner, ex: [1, 0.6, 0] }),
		drum: P(join(cyl(0.2, 0.8, [1.62, 1.95, 0], 'x'), ball(0.2, [1.22, 1.95, 0], [0.5, 1, 1]), ball(0.2, [2.02, 1.95, 0], [0.5, 1, 1]), cyl(0.04, 0.4, [1.62, 2.25, 0])), '#7ea6cf', { ...inner, ex: [1, 0, 0] }),
		reflux: P(rope([[1.4, 1.76, 0], [1.4, 1.62, 0], [0.9, 1.6, 0], [0.5, 1.6, 0]], 0.045, 30), '#5fae7b', { ...plain, ...inner, ex: [0.5, -0.3, 0] }),
		...pipes
	};
}

/* ---------------------------------------------------------------- reinforced concrete frame */
function frame() {
	const X = [-1.5, 1.5], Z = [-1.1, 1.1], each = (f) => join(X.flatMap((x) => Z.map((z) => f(x, z)))), c = { mat: 'glass' }, bar = (a, b, r = 0.018) => rope([a, a.map((v, i) => (v + b[i]) / 2), b], r, 6, false, 8);
	const loop = (w, d, p, ax) => { const q = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => (ax === 'y' ? [p[0] + a, p[1], p[2] + b] : ax === 'x' ? [p[0], p[1] + a, p[2] + b] : [p[0] + a, p[1] + b, p[2]])); return join(q.map((a, i) => bar(a, q[(i + 1) % 4], 0.009))); };
	return {
		footings: P(each((x, z) => box(0.9, 0.22, 0.9, [x, -1.5, z])), CO, { ...c, ex: [0, -0.7, 0] }), blinding: P(each((x, z) => box(1, 0.05, 1, [x, -1.64, z])), '#8f897c', { ...plain, ex: [0, -1, 0] }),
		groundBeams: P(join(...Z.map((z) => box(2.75, 0.22, 0.2, [0, -1.0, z])), ...X.map((x) => box(0.2, 0.22, 1.95, [x, -1.0, 0]))), CO, { ...c, ex: [0, -0.35, 0] }),
		columns: P(each((x, z) => box(0.25, 2.2, 0.25, [x, -0.29, z])), '#c9c3b5', c), beams: P(join(...Z.map((z) => box(3.25, 0.34, 0.25, [0, 0.98, z])), ...X.map((x) => box(0.25, 0.34, 1.95, [x, 0.98, 0]))), '#c2bbab', { ...c, ex: [0, 0.6, 0] }),
		slab: P(box(3.45, 0.13, 2.65, [0, 1.215, 0]), '#d2ccbf', { ...c, ex: [0, 1.3, 0] }),
		footingMesh: P(each((x, z) => join(Array.from({ length: 6 }, (_, i) => -0.38 + i * 0.152).flatMap((q) => [bar([x - 0.4, -1.57, z + q], [x + 0.4, -1.57, z + q]), bar([x + q, -1.55, z - 0.4], [x + q, -1.55, z + 0.4])]))), '#d2694a', { ...inner, ex: [0, -0.7, 0] }),
		starters: P(each((x, z) => join([-0.085, 0.085].flatMap((a) => [-0.085, 0.085].map((b) => rope([[x + a * 2.6, -1.53, z + b], [x + a * 1.2, -1.53, z + b], [x + a, -1.44, z + b], [x + a, -0.75, z + b]], 0.017, 24, false, 8))))), '#e8a33a', { ...inner, ex: [0, -0.35, 0] }),
		columnBars: P(each((x, z) => join([-0.065, 0.065].flatMap((a) => [-0.085, 0.085].map((b) => bar([x + a, -1.1, z + b], [x + a, 1.1, z + b]))))), '#c9402f', inner),
		links: P(each((x, z) => join(Array.from({ length: 11 }, (_, i) => loop(0.098, 0.1, [x, -1.2 + i * 0.2, z], 'y')))), '#f0c95a', inner),
		bottomBars: P(join(...Z.flatMap((z) => [-0.07, 0, 0.07].map((a) => bar([-1.58, 0.85, z + a], [1.58, 0.85, z + a], 0.02))), ...X.flatMap((x) => [-0.07, 0.07].map((a) => bar([x + a, 0.86, -1.0], [x + a, 0.86, 1.0], 0.018)))), '#b8301f', { ...inner, ex: [0, 0.6, 0] }),
		topBars: P(join(...Z.flatMap((z) => [-0.07, 0.07].flatMap((a) => [bar([-1.58, 1.11, z + a], [-0.75, 1.11, z + a]), bar([0.75, 1.11, z + a], [1.58, 1.11, z + a])]))), '#4f8fd0', { ...inner, ex: [0, 0.6, 0] }),
		stirrups: P(join(...Z.flatMap((z) => Array.from({ length: 19 }, (_, i) => loop(0.135, 0.095, [Math.sign(i - 9) * (1.36 - 1.36 * (1 - Math.abs(i - 9) / 9) ** 1.35) * 1, 0.98, z], 'x')))), '#f0c95a', { ...inner, ex: [0, 0.6, 0] }),
		slabMesh: P(join(...Array.from({ length: 14 }, (_, i) => bar([-1.65 + i * 0.254, 1.185, -1.27], [-1.65 + i * 0.254, 1.185, 1.27], 0.009)), ...Array.from({ length: 11 }, (_, i) => bar([-1.67, 1.198, -1.25 + i * 0.25], [1.67, 1.198, -1.25 + i * 0.25], 0.009))), '#d98a5a', { ...inner, ex: [0, 1.3, 0] })
	};
}

/* ---------------------------------------------------------------- crystals: each structure is its own scene */
const cube = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z]))), faces = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const atoms = (ps, rad) => join(ps.map((p) => ball(rad, p, [1, 1, 1], 28))), rod = (a, b, q = 0.02) => rope([a, a.map((v, i) => (v + b[i]) / 2), b], q, 4, false, 8);
const cell = (w = 1) => join(cube.flatMap((a) => cube.filter((b) => a.reduce((s, v, i) => s + (v !== b[i]), 0) === 1 && a.join() < b.join()).map((b) => rod(a.map((v) => v * w), b.map((v) => v * w)))));
function crystals() {
	const a1 = '#5b8fd6', a2 = '#e8a33a', a3 = '#d9553f', ln = '#9fb0cc', near = (ps, d) => join(ps.flatMap((p, i) => ps.slice(i + 1).filter((q) => Math.abs(Math.hypot(...p.map((v, k) => v - q[k])) - d) < 0.02).map((q) => rod(p, q, 0.05))));
	const hex = (y, R = 1) => Array.from({ length: 6 }, (_, i) => [R * C((i * PI) / 3), y, R * S((i * PI) / 3)]), h = 1.633 / 2, fcc = [...cube, ...faces], dia = [[-0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, 0.5, 0.5]];
	const salt = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) salt.push([x, y, z]); const even = (p) => (p[0] + p[1] + p[2] + 30) % 2 === 0;
	const net = []; for (let x = -3; x <= 3; x++) for (let y = -2; y <= 2; y++) for (let z = -1; z <= 1; z++) net.push([x * 0.5, y * 0.5, z * 0.5]); const is = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 0.01), vac = [-0.5, 0.5, 0.5], sub = [0.5, 0.5, 0.5], g = { ...plain };
	const edge = []; for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) for (const z of [-0.5, 0, 0.5]) { const top = y > 0; if (top) edge.push([(x * 0.42) * (1 - 0.055 * Math.max(0, 3 - y) * 0.6) , y * 0.42 - 0.21, z]); else if (x < 5) edge.push([(x + 0.5) * 0.42 * (1 + 0.05 * Math.max(0, 2 + y) * 0.6), y * 0.42 - 0.21, z]); }
	const extra = edge.filter((p) => Math.abs(p[0]) < 0.05 && p[1] > 0), rest = edge.filter((p) => !extra.includes(p));
	return {
		bccCorner: P(atoms(cube, 0.866), a1, { ...g, sys: 'bcc' }), bccCentre: P(atoms([[0, 0, 0]], 0.866), a2, { ...g, sys: 'bcc' }), bccLine: P(join(rod([-1, -1, -1], [1, 1, 1], 0.05)), a3, { ...g, sys: 'bcc' }), bccCell: P(cell(), ln, { ...g, sys: 'bcc' }),
		fccCorner: P(atoms(cube, 0.707), a1, { ...g, sys: 'fcc' }), fccFace: P(atoms(faces, 0.707), a2, { ...g, sys: 'fcc' }), fccLine: P(rod([-1, -1, 1], [1, 1, 1], 0.05), a3, { ...g, sys: 'fcc' }), fccCell: P(cell(), ln, { ...g, sys: 'fcc' }),
		hcpA: P(atoms([...hex(h), [0, h, 0], ...hex(-h), [0, -h, 0]], 0.5), a1, { ...g, sys: 'hcp' }), hcpB: P(atoms([90, 210, 330].map((d) => [0.577 * C((d * PI) / 180), 0, 0.577 * S((d * PI) / 180)]), 0.5), a2, { ...g, sys: 'hcp' }), hcpCell: P(join(...[h, -h].map((y) => join(hex(y).map((p, i, q) => rod(p, q[(i + 1) % 6])))), ...hex(h).map((p) => rod(p, [p[0], -h, p[2]]))), ln, { ...g, sys: 'hcp' }),
		cl: P(atoms(salt.filter(even), 0.55), '#7cc48a', { ...g, sys: 'nacl' }), na: P(atoms(salt.filter((p) => !even(p)), 0.31), '#b98be0', { ...g, sys: 'nacl' }), naclCell: P(near(salt, 1), ln, { ...g, sys: 'nacl' }),
		diaFcc: P(atoms(fcc, 0.2), a1, { ...g, sys: 'diamond' }), diaIn: P(atoms(dia, 0.2), a2, { ...g, sys: 'diamond' }), diaBond: P(near([...fcc, ...dia], 0.866), '#c7ccd6', { ...g, sys: 'diamond' }), diaCell: P(cell(), ln, { ...g, sys: 'diamond' }),
		host: P(atoms(net.filter((p) => !is(p, vac) && !is(p, sub)), 0.2), a1, { ...g, sys: 'defects' }), vacancy: P(atoms([vac], 0.2), '#f2efe6', { mat: 'glass', sys: 'defects' }), substitute: P(atoms([sub], 0.25), a3, { ...g, sys: 'defects' }), interstitial: P(atoms([[0.25, -0.25, 0.62]], 0.11), '#ffc53d', { ...g, sys: 'defects' }),
		plane: P(atoms(extra, 0.17), a3, { ...g, sys: 'dislocation' }), lattice: P(atoms(rest, 0.17), a1, { ...g, sys: 'dislocation' }), slip: P(box(4.6, 0.02, 1.5, [0, 0.0, 0]), '#ffc53d', { mat: 'glass', sys: 'dislocation' })
	};
}

/* ---------------------------------------------------------------- landforms: each is its own block of ground */
function earth() {
	const g = (sys, o = {}) => ({ mat: 'plain', sys, ...o }), W = 2.4, D = 1.1, base = () => -1.3, SA = '#d9b36c', SH = '#6f7a86', LI = '#b9c3c9', CL = '#3a3a40', GR = '#c98f86', o = {};
	const f = (x) => 0.42 * S((x + 0.55) * 1.75), cap = (x, z) => 0.55 + 0.05 * S(x * 2.1 + 1) + 0.05 * S(z * 3 + x);
	const strata = [[-0.75, 'foldSand', SA], [-0.35, 'foldShale', SH], [-0.05, 'foldLime', LI], [0.2, 'foldCoal', CL], [0.75, 'foldTop', '#c98f5c']]; let low = base;
	strata.forEach(([h, k, c]) => { const lo = low, top = (x) => h + f(x); o[k] = P(layer(-W, W, -D, D, (x, z) => Math.min(top(x), cap(x, z)), (x, z) => Math.min(lo(x), cap(x, z)), 72, 10), c, g('fold', { ex: [0, h * 0.8, 0] })); low = top; });
	o.axisUp = P(box(0.02, 1.9, 2.3, [0.35, -0.2, 0]), '#ffc53d', { mat: 'glass', sys: 'fold' }); o.axisDown = P(box(0.02, 1.9, 2.3, [-1.45, -0.2, 0]), '#6db7ff', { mat: 'glass', sys: 'fold' });
	// faults: blocks are drawn as slanted slabs so that the break is a clean plane
	const wedge = (x0b, x0t, x1b, x1t, y0, y1, dy) => slab([[x0b, y0], [x1b, y0], [x1t, y1], [x0t, y1]], 2.2, [], [-0.55 * dy, dy, 0]), at2 = (y) => -0.9 - y * 0.55; const rows = [[-1.3, -0.75, SA], [-0.75, -0.25, SH], [-0.25, 0.2, LI], [0.2, 0.6, '#c98f5c']];
	const colour = (sys, pre, dy, xa, xb) => rows.forEach(([a, b, c], i) => (o[pre + i] = P(wedge(xa(a), xa(b), xb(a), xb(b), a, b, dy), c, g(sys))));
	colour('normal', 'nf', 0, () => -W, at2); colour('normal', 'nh', -0.27, at2, () => W); o.normalPlane = P(slab([[at2(-1.6), -1.6], [at2(-1.6) + 0.02, -1.6], [at2(0.9) + 0.02, 0.9], [at2(0.9), 0.9]], 2.4), '#ff6a4d', { mat: 'glass', sys: 'normal' });
	// both faults slope the same way; the block on the right lies above the plane, so it is the hanging wall in both
	colour('reverse', 'rf', 0, () => -W, at2); colour('reverse', 'rh', 0.27, at2, () => W); o.reversePlane = P(slab([[at2(-1.4), -1.4], [at2(-1.4) + 0.02, -1.4], [at2(1.2) + 0.02, 1.2], [at2(1.2), 1.2]], 2.4), '#ff6a4d', { mat: 'glass', sys: 'reverse' });
	// oil trap: a dome cut in section
	const dome = (h, k = 0.75) => (x, z) => h + k * Math.exp(-(x * x) / 0.9 - (z * z) / 2.2), lay = (k, a, b, c, m = {}) => (o[k] = P(layer(-W, W, -D, D, a, b, 72, 16), c, g('trap', m)));
	const res = dome(-0.7), resTop = dome(-0.2), goc = -0.02 + 0.2, owc = -0.12; lay('source', dome(-1.05), base, '#33363d'); lay('carrier', res, dome(-1.05), '#8f8a7d'); lay('water', (x, z) => Math.min(owc, resTop(x, z)), res, '#5b94c9'); lay('oil', (x, z) => Math.min(goc, resTop(x, z)), (x, z) => Math.max(Math.min(owc, resTop(x, z)), res(x, z)), '#2e6b3c'); lay('gasCap', resTop, (x, z) => Math.max(Math.min(goc, resTop(x, z)), res(x, z)), '#e8c65a'); lay('seal', dome(0.12), resTop, SH, { ex: [0, 0.7, 0] }); lay('over', (x, z) => 1.05 + 0.03 * S(x * 3 + z), dome(0.12), '#b7a27a', { ex: [0, 1.4, 0] });
	o.well = P(join(cyl(0.03, 1.55, [0, 0.95, 0.0]), box(0.5, 0.04, 0.5, [0, 1.12, 0]), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => rod([a * 0.18, 1.12, b * 0.18], [a * 0.03, 1.85, b * 0.03], 0.016)), ...[1.3, 1.5, 1.68].map((y) => ring(0.13 - (y - 1.3) * 0.2, 0.01, [0, y, 0], 'y', 360, 4))), '#e2583a', { mat: 'metal', noCut: true, sys: 'trap', ex: [0, 2, 0] });
	// volcano
	const cone = (R) => { const q = Math.min(R, 2); return q < 0.2 ? 0.92 : 1.12 * Math.exp(-(q - 0.2) * 1.5) - 0.12 * q; }, H = (x, z) => cone(Math.hypot(x, z)) - 0.2, vl = (d) => (x, z) => H(x, z) - d * Math.exp(-Math.hypot(x, z) * 0.9), V = (k, a, b, c, m = {}) => (o[k] = P(layer(-2, 2, -2, 2, a, b, 56, 56), c, g('volcano', m)));
	V('crust', () => -0.72, () => -1.9, GR); V('ash3', vl(0.62), () => -0.72, '#8a7f78'); V('lava2', vl(0.48), vl(0.62), '#5a4440', { ex: [0, 0.5, 0] }); V('ash2', vl(0.3), vl(0.48), '#9a8f86', { ex: [0, 0.9, 0] }); V('lava1', vl(0.15), vl(0.3), '#5a4440', { ex: [0, 1.3, 0] }); V('ash1', H, vl(0.15), '#7c8a63', { ex: [0, 1.7, 0] });
	o.magma = P(ball(0.72, [0, -1.45, 0], [1.25, 0.5, 1.25], 36), '#ff5a1f', { mat: 'plain', noCut: true, sys: 'volcano' }); o.vent = P(join(cyl(0.13, 1.95, [0, -0.25, 0], 'y', 0.1)), '#ff7a2b', { mat: 'plain', noCut: true, sys: 'volcano' }); o.side = P(rope([[0.05, -0.75, 0], [0.45, -0.35, 0], [0.78, 0.02, 0]], 0.05, 30), '#ff8a3b', { mat: 'plain', noCut: true, sys: 'volcano' }); o.sill = P(at(ball(0.5, [0, 0, 0], [1, 0.08, 0.7], 28), [-0.72, -0.86, 0]), '#ff7440', { mat: 'plain', noCut: true, sys: 'volcano' });
	o.plume = P(join(ball(0.2, [0, 1.0, 0]), ball(0.3, [0.12, 1.28, 0.04]), ball(0.38, [-0.05, 1.62, 0]), ball(0.3, [0.3, 1.78, -0.05]), ball(0.28, [-0.36, 1.8, 0.06])), '#b3aca8', { mat: 'plain', noCut: true, sys: 'volcano', ex: [0, 2, 0] });
	// river valley to the sea
	const mid = (x) => 0.45 * S(x * 2.3) * Math.max(0, 1 - Math.abs(x + 0.2) / 2.4), land = (x, z) => { const d = Math.abs(z - mid(x)), hill = 0.75 * Math.max(0, (0.6 - x) / 3) * Math.min(1, d * 1.3) + 0.16 * Math.min(1, d * 2.2); return x > 1.1 ? 0.12 - (x - 1.1) * 0.62 : hill * 0.95 + 0.02 + (d < 0.09 ? -0.07 : 0); };
	const R = (k, a, b, c, m = {}) => (o[k] = P(layer(-W, W, -1.3, 1.3, a, b, 120, 64), c, g('river', m))); R('bed', () => -0.55, () => -1.1, '#8d8579'); R('aquifer', (x, z) => Math.min(-0.2, land(x, z) - 0.05), () => -0.55, '#6d93b5'); R('ground', land, (x, z) => Math.min(-0.2, land(x, z) - 0.05), '#86a05a');
	o.channel = P(at(rope(Array.from({ length: 34 }, (_, i) => { const x = -2.35 + i * 0.108; return [x, land(x, mid(x)) + 0.02, mid(x)]; }), 0.085, 160, false, 10), [0, 0, 0], [0, 0, 0], [1, 1, 1]), '#3f9be0', { mat: 'plain', noCut: true, sys: 'river' }); o.oxbow = P(rope(Array.from({ length: 14 }, (_, i) => { const a = 0.5 + (i / 13) * 3.9; return [0.42 + 0.3 * C(a), 0.24, -0.78 + 0.22 * S(a)]; }), 0.045, 60), '#57b0e8', { mat: 'plain', noCut: true, sys: 'river' });
	o.sea = P(box(1.24, 0.5, 2.6, [1.78, -0.2, 0]), '#2f7fc0', { mat: 'glass', sys: 'river' }); o.delta = P(join(...[-0.5, -0.24, 0, 0.26, 0.52].map((z, i) => rope([[1.05, 0.13, mid(1.05)], [1.35, 0.1, z * 0.6], [1.75 - Math.abs(z) * 0.3, 0.07, z * 1.15]], 0.035, 24))), '#c9b27a', { mat: 'plain', noCut: true, sys: 'river' });
	return o;
}

export const BUILD = { engine, jet, motor, column, frame, crystals, earth };
export const TICK = {
	engine: { rate: 2.6, run: engineTick },
	jet: { rate: 5, run: (v, t) => { for (const k of ['spinner', 'fan', 'lpc', 'lpt', 'lpShaft']) v.key[k] && v.place(v.key[k], M.rot('x', t * 0.35)); for (const k of ['hpc', 'hpt', 'hpShaft']) v.key[k] && v.place(v.key[k], M.rot('x', t)); const f = v.key.flame; if (f && f.state === 'on') { f.glow = 0.35 + 0.15 * S(t * 7); v.paint(f); } return ['Two shafts', 'The outer shaft turns the high-pressure parts about three times as fast as the fan.']; } },
	motor: { rate: 2, run: (v, t) => { const s = 0.94; for (const k of ['rotor', 'bars', 'endRings', 'shaft', 'fan']) v.key[k] && v.place(v.key[k], M.rot('x', t * s)); v.key.field && v.place(v.key.field, M.rot('x', t)); ['phaseA', 'phaseB', 'phaseC'].forEach((k, i) => { const p = v.key[k]; if (p && p.state === 'on') { p.glow = 0.55 * Math.max(0, C(2 * t - (i * 2 * PI) / 3)); v.paint(p); } }); return ['Rotating field', 'The yellow arrow is the field. The rotor follows a little slower. That gap is the slip.']; } }
};
