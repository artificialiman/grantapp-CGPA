import { BufferAttribute, BufferGeometry } from 'three';
import { MeshoptDecoder } from 'meshoptimizer';
const kept = new Map(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* global __DATA__, __PATH__ */
/** Inside Engineer Path there is no server, so each scan is a script beside the page that hands over its bytes as text. */
function packed(name) { return new Promise((yes, no) => { const s = document.createElement('script'); s.src = `./models/m/${name}.js`; s.onload = () => { const t = self.__scan?.[name]; s.remove(); if (!t) return no(new Error('The file is empty.')); delete self.__scan[name]; const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); yes(u.buffer); }; s.onerror = () => { s.remove(); no(new Error('The file did not open.')); }; document.head.append(s); }); }
/** From the phone if it is there; else from the network, and kept. The first visit has no service worker yet, so this does its own saving. */
async function get(name) {
	if (__PATH__) return packed(name);
	const url = new URL(`./m/${name}.bin`, location.href).href; let c = null; try { c = await caches.open(__DATA__); const hit = await c.match(url, { ignoreVary: true }); if (hit) return await hit.arrayBuffer(); } catch { /* storage blocked: use the network */ }
	const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); c?.put(url, r.clone()).catch(() => {}); return r.arrayBuffer();
}
/** Fetches one anatomy file and returns its named parts. Tries three times; says why if it cannot. */
export function loadFile(name, onBytes) {
	if (kept.has(name)) return kept.get(name);
	const job = (async () => {
		let buf, why; for (let i = 0; i < 3 && !buf; i++) { try { buf = await get(name); } catch (e) { why = e; await wait(500 * (i + 1)); } }
		if (!buf) throw why; onBytes?.(buf.byteLength); await MeshoptDecoder.ready;
		const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
		const vb = new Uint8Array(h.nv * 8), ib = new Uint8Array(h.ni * 4); MeshoptDecoder.decodeGltfBuffer(vb, h.nv, 8, new Uint8Array(buf, 4 + n, h.V), 'ATTRIBUTES'); MeshoptDecoder.decodeGltfBuffer(ib, h.ni, 4, new Uint8Array(buf, 4 + n + h.V, h.I), 'TRIANGLES');
		const u = new Uint16Array(vb.buffer) , I = new Uint32Array(ib.buffer); let v = 0, i = 0;
		return h.parts.map(([name, nv, ni]) => {
			const P = new Float32Array(nv * 3) , X = new Uint32Array(ni);
			for (let k = 0; k < nv; k++) for (let c = 0; c < 3; c++) P[k * 3 + c] = h.lo[c] + u[(v + k) * 4 + c] * h.step;
			for (let k = 0; k < ni; k++) X[k] = I[i + k] - v; v += nv; i += ni;
			const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setIndex(new BufferAttribute(X, 1)); g.computeVertexNormals(); return { name, geo: g };
		});
	})();
	kept.set(name, job); job.catch(() => kept.delete(name)); return job;
}
