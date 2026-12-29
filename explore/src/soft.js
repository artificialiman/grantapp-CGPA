// Draws the same parts with plain arithmetic when a phone has no WebGL. Slower and plainer, but never an empty screen.
import { Matrix4, Vector3 } from 'three';
export class SoftRenderer {
	constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.off = document.createElement('canvas'); this.scale = 0.6; }
	setSize(w, h) { this.w = w; this.h = h; this.c.width = w; this.c.height = h; }
	/** parts: {geo, mat (Matrix4), rgb [0..1 x3], a, on}. Fills this.ids with part number + 1 for each pixel. */
	render(parts, cam, plane) {
		const t0 = performance.now(), W = Math.max(80, (this.w * this.scale) | 0), H = Math.max(80, (this.h * this.scale) | 0), n = W * H;
		if (this.W !== W || this.H !== H) { this.W = W; this.H = H; this.z = new Float32Array(n); this.ids = new Uint16Array(n); this.off.width = W; this.off.height = H; this.og = this.off.getContext('2d'); this.img = this.og.createImageData(W, H); this.px = new Uint32Array(this.img.data.buffer); }
		const { z, ids, px } = this; z.fill(2); ids.fill(0); px.fill(0);
		cam.updateMatrixWorld(); const VP = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), M = new Matrix4(), eye = cam.position, q = new Vector3();
		parts.forEach((p, id) => {
			if (!p.on || p.a < 0.3) return; const cut = p.noCut ? null : plane;
			const P = p.geo.attributes.position.array, I = p.geo.index.array, nv = P.length / 3; M.multiplyMatrices(VP, p.mat); const m = M.elements, w = p.mat.elements;
			if (!this.X || this.X.length < nv * 6) this.X = new Float32Array(nv * 6); const X = this.X;
			for (let i = 0, k = 0, j = 0; i < nv; i++, k += 3, j += 6) {
				const x = P[k], y = P[k + 1], c = P[k + 2], d = m[3] * x + m[7] * y + m[11] * c + m[15];
				X[j] = (((m[0] * x + m[4] * y + m[8] * c + m[12]) / d) * 0.5 + 0.5) * W; X[j + 1] = (0.5 - ((m[1] * x + m[5] * y + m[9] * c + m[13]) / d) * 0.5) * H; X[j + 2] = (m[2] * x + m[6] * y + m[10] * c + m[14]) / d;
				X[j + 3] = w[0] * x + w[4] * y + w[8] * c + w[12]; X[j + 4] = w[1] * x + w[5] * y + w[9] * c + w[13]; X[j + 5] = w[2] * x + w[6] * y + w[10] * c + w[14];
			}
			const r = p.rgb[0] * 255, g = p.rgb[1] * 255, b = p.rgb[2] * 255;
			for (let t = 0; t < I.length; t += 3) {
				const A = I[t] * 6, B = I[t + 1] * 6, C = I[t + 2] * 6, ax = X[A], ay = X[A + 1], bx = X[B], by = X[B + 1], cx = X[C], cy = X[C + 1], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
				if (area >= 0 && !cut) continue; if (Math.abs(area) < 1e-6) continue;
				let x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
				if (x0 > x1 || y0 > y1) continue;
				const e1x = X[B + 3] - X[A + 3], e1y = X[B + 4] - X[A + 4], e1z = X[B + 5] - X[A + 5], e2x = X[C + 3] - X[A + 3], e2y = X[C + 4] - X[A + 4], e2z = X[C + 5] - X[A + 5];
				q.set(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x).normalize(); const vx = eye.x - X[A + 3], vy = eye.y - X[A + 4], vz = eye.z - X[A + 5], vl = Math.hypot(vx, vy, vz) || 1;
				const f = area > 0 ? 0.5 : 0.34 + 0.52 * Math.abs((q.x * vx + q.y * vy + q.z * vz) / vl) + 0.2 * Math.max(0, q.y), col = 0xff000000 | (Math.min(255, b * f) << 16) | (Math.min(255, g * f) << 8) | Math.min(255, r * f);
				const d = cut ? [A, B, C].map((k) => cut.normal.x * X[k + 3] + cut.normal.y * X[k + 4] + cut.normal.z * X[k + 5] + cut.constant) : null; if (d && d[0] < 0 && d[1] < 0 && d[2] < 0) continue;
				for (let y = y0; y <= y1; y++) for (let x = x0, o = y * W + x0; x <= x1; x++, o++) {
					const u = x + 0.5, v = y + 0.5, wa = ((bx - u) * (cy - v) - (by - v) * (cx - u)) / area, wb = ((cx - u) * (ay - v) - (cy - v) * (ax - u)) / area, wc = 1 - wa - wb;
					if (wa < 0 || wb < 0 || wc < 0 || (d && wa * d[0] + wb * d[1] + wc * d[2] < 0)) continue;
					if (p.a < 0.9 && (x + y) & 1) continue; const zz = wa * X[A + 2] + wb * X[B + 2] + wc * X[C + 2]; if (zz < z[o] && zz > -1) { z[o] = zz; ids[o] = id + 1; px[o] = col; }
				}
			}
		});
		this.og.putImageData(this.img, 0, 0); this.g.clearRect(0, 0, this.w, this.h); this.g.drawImage(this.off, 0, 0, this.w, this.h);
		const ms = performance.now() - t0; this.scale = Math.min(1, Math.max(0.22, this.scale * (ms > 90 ? 0.8 : ms < 35 ? 1.08 : 1)));
	}
	pick(x, y) { const X = (x * this.W) | 0, Y = (y * this.H) | 0; return this.ids && this.ids[Y * this.W + X] ? this.ids[Y * this.W + X] - 1 : -1; }
}
