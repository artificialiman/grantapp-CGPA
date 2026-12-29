import { BufferAttribute, BufferGeometry } from 'three';
import { MeshoptDecoder } from 'meshoptimizer';
const kept = new Map(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Fetches one anatomy file and returns its named parts. Tries three times; says why if it cannot. */
export function loadFile(name, onBytes) {
	if (kept.has(name)) return kept.get(name);
	const job = (async () => {
		let buf, why; for (let i = 0; i < 3 && !buf; i++) { try { const r = await fetch(`./m/${name}.bin`); if (!r.ok) throw new Error('HTTP ' + r.status); buf = await r.arrayBuffer(); } catch (e) { why = e; await wait(500 * (i + 1)); } }
		if (!buf) throw why; onBytes?.(buf.byteLength); await MeshoptDecoder.ready;
		const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
		const vb = new Uint8Array(h.nv * 12), ib = new Uint8Array(h.ni * 4); MeshoptDecoder.decodeGltfBuffer(vb, h.nv, 12, new Uint8Array(buf, 4 + n, h.V), 'ATTRIBUTES'); MeshoptDecoder.decodeGltfBuffer(ib, h.ni, 4, new Uint8Array(buf, 4 + n + h.V, h.I), 'TRIANGLES');
		const u = new Uint16Array(vb.buffer), s = new Int8Array(vb.buffer), I = new Uint32Array(ib.buffer); let v = 0, i = 0;
		return h.parts.map(([name, nv, ni]) => {
			const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), X = new Uint32Array(ni);
			for (let k = 0; k < nv; k++) for (let c = 0; c < 3; c++) { P[k * 3 + c] = h.lo[c] + u[(v + k) * 6 + c] * h.step; N[k * 3 + c] = s[(v + k) * 12 + 8 + c] / 127; }
			for (let k = 0; k < ni; k++) X[k] = I[i + k] - v; v += nv; i += ni;
			const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setIndex(new BufferAttribute(X, 1)); return { name, geo: g };
		});
	})();
	kept.set(name, job); job.catch(() => kept.delete(name)); return job;
}
