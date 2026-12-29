// Turns the open anatomy data into small files a phone can load, one per system.
//   node tools/anatomy.mjs <folder with atlas.json, body-N.bin, atlas-female.json, female-N.bin>
// Source: BodyParts3D 4.0 and the Human Reference Atlas female organ set, as packed by github.com/ashemag/human-atlas.
// The licences and what was changed are in public/ATTRIBUTION.txt. The source folder is not kept in this repository.
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptEncoder as E, MeshoptSimplifier as S } from 'meshoptimizer';
await E.ready; await S.ready;
const src = process.argv[2], out = new URL('../public/m/', import.meta.url).pathname;
const set = (json, bin) => {
	const a = JSON.parse(fs.readFileSync(path.join(src, json))), b = {};
	a.buf = (i) => (b[i] ??= fs.readFileSync(path.join(src, bin + i + '.bin')));
	return a;
};
const male = set('atlas.json', 'body-'), female = set('atlas-female.json', 'female-');
const base = (n) => n.replace(/\b(right|left)\b ?/gi, '').trim().toLowerCase();

// the source sorts a few parts by a word in their name; these go where they belong
function system(p) {
	const n = base(p.name);
	if (/^(fibularis|tibialis|subscapularis|levator scapulae)/.test(n)) return 'muscular';
	if (/iliotibial|tensor fasciae|flexor retinaculum/.test(n) || p.system === 'connective') return n.startsWith('tensor') ? 'muscular' : 'ligaments';
	if (/papillary muscle/.test(n)) return 'cardiac';
	if (/^(fourth|lateral|third) ventricle|interventricular foramen|choroid plexus/.test(n)) return 'nervous';
	if (n === 'lacrimal bone') return 'skeletal';
	if (/gingiva/.test(n)) return 'digestive';
	return p.system;
}
function mesh(a, p, ratio, err) {
	const b = a.buf(p.chunk), v = p.vertexCount;
	const pos = new Float32Array(b.buffer.slice(b.byteOffset + p.positions, b.byteOffset + p.positions + v * 12));
	const nrm = new Int16Array(b.buffer.slice(b.byteOffset + p.normals, b.byteOffset + p.normals + v * 6));
	let idx = new Uint32Array(b.buffer.slice(b.byteOffset + p.indices, b.byteOffset + p.indices + p.indexCount * 4));
	// join points that share a place, so that a surface can be simplified across its seams
	const same = new Map(), sum = new Float64Array(v * 3), to = new Uint32Array(v);
	for (let k = 0; k < v; k++) { const key = [0, 1, 2].map((c) => Math.round(pos[k * 3 + c] * 2e5)).join(); if (!same.has(key)) same.set(key, k); const t = (to[k] = same.get(key)); for (let c = 0; c < 3; c++) sum[t * 3 + c] += nrm[k * 3 + c]; }
	for (let k = 0; k < v; k++) { const l = Math.hypot(sum[k * 3], sum[k * 3 + 1], sum[k * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nrm[k * 3 + c] = (sum[k * 3 + c] / l) * 32767; }
	idx = Uint32Array.from([...Array(idx.length / 3).keys()].flatMap((t) => { const q = [to[idx[t * 3]], to[idx[t * 3 + 1]], to[idx[t * 3 + 2]]]; return q[0] === q[1] || q[1] === q[2] || q[0] === q[2] ? [] : q; }));
	if (ratio < 1 && idx.length > 240) idx = S.simplify(idx, pos, 3, Math.max(120, Math.floor((idx.length / 3) * ratio) * 3), err)[0];
	const map = new Map(), P = [], N = [], I = new Uint32Array(idx.length);
	idx.forEach((k, i) => {
		let m = map.get(k);
		if (m === undefined) { m = map.size; map.set(k, m); P.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); N.push(nrm[k * 3], nrm[k * 3 + 1], nrm[k * 3 + 2]); }
		I[i] = m;
	});
	return { P, N, I };
}
/** File: length of the header, the header (JSON), packed vertices, packed indices. Units are metres, y is up. */
function write(file, a, parts, ratio = 1, err = 0.003) {
	const ms = parts.map((p) => mesh(a, p, ratio, err)).map((m, i) => ({ ...m, p: parts[i] })).filter((m) => m.I.length);
	const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
	for (const m of ms) m.P.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); });
	const step = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 65535;
	const nv = ms.reduce((s, m) => s + m.P.length / 3, 0), ni = ms.reduce((s, m) => s + m.I.length, 0);
	const vb = new Uint8Array(nv * 12), u = new Uint16Array(vb.buffer), s8 = new Int8Array(vb.buffer), ib = new Uint32Array(ni);
	let v = 0, i = 0; const head = [];
	for (const m of ms) {
		const [remap, n] = E.reorderMesh(m.I, true, true), v0 = v;
		for (let k = 0; k < m.P.length / 3; k++) {
			const o = v0 + remap[k];
			for (let c = 0; c < 3; c++) { u[o * 6 + c] = Math.round((m.P[k * 3 + c] - lo[c]) / step); s8[o * 12 + 8 + c] = Math.round((m.N[k * 3 + c] / 32767) * 127); }
		}
		for (const k of m.I) ib[i++] = v0 + k;
		v += n; head.push([m.p.name, n, m.I.length]);
	}
	const V = E.encodeGltfBuffer(vb, nv, 12, 'ATTRIBUTES'), I = E.encodeGltfBuffer(new Uint8Array(ib.buffer), ni, 4, 'TRIANGLES');
	let h = JSON.stringify({ lo, step, nv: v, ni, V: V.length, I: I.length, parts: head });
	h += ' '.repeat((4 - (Buffer.byteLength(h) % 4)) % 4);
	const len = Buffer.alloc(4); len.writeUInt32LE(Buffer.byteLength(h));
	fs.writeFileSync(path.join(out, file + '.bin'), Buffer.concat([len, Buffer.from(h), V, I]));
	console.log(file.padEnd(20), String(ms.length).padStart(4), 'parts', String(ni / 3).padStart(7), 'triangles', Math.round((V.length + I.length + h.length) / 1024), 'KB');
}
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

const M = male.parts.map((p) => ({ ...p, sys: system(p) })), F = female.parts.filter((p) => p.name !== '-');
const ratio = { skeletal: 0.42, muscular: 0.2, arterial: 0.4, venous: 0.4, nervous: 0.45, integumentary: 0.35, sensory: 0.35, respiratory: 0.5, digestive: 0.6, cardiac: 0.6, ligaments: 0.5 };
for (const s of [...new Set(M.map((p) => p.sys))]) write('body-' + s, male, M.filter((p) => p.sys === s && !/eyebrow|hair/.test(p.name.toLowerCase())), ratio[s] ?? 1, s === 'muscular' ? 0.009 : s === 'integumentary' ? 0.004 : 0.007);

const pick = (list, re, not) => list.filter((p) => re.test(base(p.name)) && !(not && not.test(base(p.name))));
const heartBox = (p) => p.bounds[0][1] > 1.1 && p.bounds[1][1] < 1.55;
write('heart-chambers', male, M.filter((p) => p.sys === 'cardiac'), 1);
write('heart-vessels', male, pick(M, /ascending aorta|arch of aorta|^pulmonary (trunk|artery)|superior vena cava|(superior|inferior) pulmonary vein$/, /bronchial/), 0.7);
write('heart-coronary', male, pick(M, /coronary|interventricular|cardiac vein|conus artery|posterior vein of ventricle|marginal vein/, /foramen/).filter(heartBox), 1);
const N = M.filter((p) => p.sys === 'nervous');
write('brain-cortex', male, pick(N, /gyrus|lobe|lobule|insula|white matter/), 0.6);
write('brain-deep', male, pick(N, /amygdala|commissure|caudate|corpus callosum|fornix|globus|habenula|hippocampus|hypothalamus|internal capsule|mammillary|putamen|septum|stria|thalamus|geniculate|tuber|lamina|ventricle|foramen|choroid|aqueduct/), 1);
write('brain-stem', male, [...pick(N, /cerebellum|colliculus|medulla|midbrain|pons|peduncle|central canal|interpeduncular/), ...pick(M, /pineal|pituitary/)], 1);
write('brain-nerves', male, pick(N, /nerve|chiasm|optic tract|ganglion/), 0.7);
write('brain-arteries', male, pick(M.filter((p) => p.sys === 'arterial'), /cerebral|cerebellar|basilar|vertebral artery|communicating artery|internal carotid|callosomarginal|pericallosal|choroidal/), 0.5);
const mid = (p) => (p.bounds[0][0] + p.bounds[1][0]) / 2, side = Math.sign(mid(F.find((p) => p.name === 'Right femur')));
const rightLeg = F.filter((p) => p.system === 'skeletal' && Math.sign(mid(p)) === side && p.bounds[1][1] < 1.05);
write('knee-bones', female, pick(rightLeg, /femur|tibia|fibula|patella|condyle/, /ligament|cartilage/), 0.6);
write('knee-soft', female, pick(rightLeg, /ligament|disk of knee|cartilage of/), 1);
write('pelvis-organs', female, F.filter((p) => p.system === 'reproductive' && !/^(cavity)/i.test(p.name)), 0.8);
write('pelvis-urinary', female, pick(F, /urinary bladder|ureter|rectum|sigmoid/), 0.5);
write('pelvis-bones', female, pick(F, /sacrum|coccyx|hip bone|ilium|pubis|ischium|lumbar vertebra [345]/), 0.5);
write('kidney-inside', female, pick(F, /kidney|renal|calyx/, /impression|surface/).filter((p) => Math.sign(mid(p)) === side || /renal (artery|vein)/.test(base(p.name)) && /right/i.test(p.name)), 0.8);
