import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SoftRenderer } from './soft.js';
const V3 = THREE.Vector3, GOLD = new THREE.Color('#ffc53d');
export const softOnly = () => { if (/[?&]soft/.test(location.search)) return true; try { const c = document.createElement('canvas'); return !c.getContext('webgl2'); } catch { return true; } };

/** One picture made of many named parts. A part: {key, name, sys, geo, color, mat: 'metal'|'plain'|'glass', noCut, ex, clip}. */
export class Viewer {
	constructor(host, on) {
		this.host = host; this.on = on; this.parts = []; this.batches = []; this.cut = null; this.explode = 0; this.dirty = 3;
		this.canvas = document.createElement('canvas'); host.prepend(this.canvas);
		this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, 0.01, 200); this.plane = new THREE.Plane(new V3(0, 0, -1), 0);
		this.soft = softOnly();
		if (!this.soft) try {
			this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
			this.r.localClippingEnabled = true; this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1.05;
			const pm = new THREE.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.55; pm.dispose();
			this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); on.lost?.(); });
		} catch { this.soft = true; const c = document.createElement('canvas'); this.canvas.replaceWith(c); this.canvas = c; }
		if (this.soft) this.r = new SoftRenderer(this.canvas);
		this.sun = new THREE.DirectionalLight('#fff4e2', 2.1); this.fill = new THREE.DirectionalLight('#a9c3ff', 0.7); this.scene.add(this.sun, this.fill, this.cam);
		this.ctl = new OrbitControls(this.cam, this.canvas); this.ctl.enableDamping = true; this.ctl.dampingFactor = 0.12; this.ctl.zoomToCursor = true; this.ctl.rotateSpeed = 0.85;
		this.ctl.addEventListener('change', () => this.wake()); this.ctl.addEventListener('start', () => { this.fly = null; });
		let d = null; this.canvas.addEventListener('pointerdown', (e) => { d = e.isPrimary ? [e.clientX, e.clientY, Date.now()] : null; });
		this.canvas.addEventListener('pointerup', (e) => { if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 9 && Date.now() - d[2] < 600) on.tap?.(this.pick(e.clientX, e.clientY)); d = null; });
		this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host); this.size();
		const loop = () => { this.raf = requestAnimationFrame(loop); this.frame(); }; loop();
	}
	wake(n = 2) { this.dirty = Math.max(this.dirty, n); }
	size() { const w = this.host.clientWidth || 300, h = this.host.clientHeight || 300; this.cam.aspect = w / h; if (this.gap) this.free(...this.gap); this.cam.updateProjectionMatrix(); if (this.soft) this.r.setSize(w, h); else { this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.r.setSize(w, h, false); } this.wake(3); }
	material(kind) {
		const m = new THREE.MeshStandardMaterial(kind === 'metal' ? { metalness: 0.72, roughness: 0.36 } : kind === 'glass' ? { metalness: 0, roughness: 0.15 } : { metalness: 0, roughness: 0.62 });
		m.side = THREE.DoubleSide; m.clippingPlanes = []; m.shadowSide = THREE.FrontSide;
		// a part can be faint without sorting: some of its dots are skipped. A cut face is painted flat, so it reads as solid.
		m.onBeforeCompile = (s) => {
			s.fragmentShader = s.fragmentShader
				.replace('#include <alphatest_fragment>', `if(diffuseColor.a<.3){float rim=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.a=.01+.6*rim*rim*rim;}if(diffuseColor.a<.995){ivec2 c=ivec2(gl_FragCoord.xy)&3;int k=c.x+c.y*4;float t[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);if(diffuseColor.a<(t[k]+.5)/16.)discard;diffuseColor.a=1.;}`)
				.replace('#include <opaque_fragment>', kind === 'open' ? '#include <opaque_fragment>' : '#if NUM_CLIPPING_PLANES > 0\nif(!gl_FrontFacing)outgoingLight=diffuseColor.rgb*.5;\n#endif\n#include <opaque_fragment>');
		};
		return m;
	}
	add(list) {
		const kinds = {};
		for (const p of list) { p.i = this.parts.length; this.parts.push(p); p.on = true; p.a = 1; p.base = new THREE.Color(p.color); p.mat4 = new THREE.Matrix4(); p.geo.computeBoundingBox(); p.box = p.geo.boundingBox.clone(); p.c = p.box.getCenter(new V3()); (kinds[(p.mat || 'plain') + (p.noCut ? '!' : '')] ||= []).push(p); }
		if (!this.soft) for (const [k, ps] of Object.entries(kinds)) {
			const nv = ps.reduce((s, p) => s + p.geo.attributes.position.count, 0), ni = ps.reduce((s, p) => s + p.geo.index.count, 0);
			const b = new THREE.BatchedMesh(ps.length, nv, ni, this.material(k.replace('!', ''))); b.noCut = k.endsWith('!'); b.sortObjects = false; b.frustumCulled = false; b.at = [];
			for (const p of ps) { const id = b.addInstance(b.addGeometry(p.geo)); p.b = b; p.id = id; b.at[id] = p; b.setMatrixAt(id, p.mat4); }
			this.scene.add(b); this.batches.push(b);
		}
		for (const p of list) this.paint(p); this.setCut(this.cut); this.wake(3);
	}
	clear() { for (const b of this.batches) { this.scene.remove(b); b.dispose(); b.material.dispose(); } this.batches = []; this.parts = []; this.wake(3); }
	/** Colour and strength of a part: state is 'on' | 'faint' | 'off' | 'pick' | 'good' | 'bad'. */
	paint(p, state = p.state || 'on') {
		p.state = state; p.on = state !== 'off'; const c = state === 'pick' ? GOLD : state === 'good' ? new THREE.Color('#43c57a') : state === 'bad' ? new THREE.Color('#f2553d') : p.base;
		p.a = state === 'faint' ? 0.13 : p.mat === 'glass' && state === 'on' ? 0.38 : 1; const g = p.glow || 0; p.rgb = [c.r + g * 0.6, c.g + g * 0.5, c.b + g * 0.2].map((x) => Math.min(1, x));
		if (this.soft) p.rgb = p.rgb.map((x) => Math.pow(x, 1 / 2.2));
		else { p.b.setVisibleAt(p.id, p.on); p.b.setColorAt(p.id, new THREE.Vector4(...p.rgb, p.a)); }
		this.wake();
	}
	place(p, m) { p.anim = m; this.put(p); }
	put(p) {
		const M = p.mat4; if (p.anim) M.copy(p.anim); else M.identity();
		if (this.explode) { const e = p.ex || (this.mid ? p.c.clone().sub(this.mid).multiplyScalar(0.9) : null); if (e) { const o = new V3().copy(e).multiplyScalar(this.explode); M.premultiply(new THREE.Matrix4().makeTranslation(o)); } }
		if (!this.soft) p.b.setMatrixAt(p.id, M); this.wake();
	}
	setExplode(k) { this.explode = k; const b = this.bounds(this.parts.filter((p) => p.on && p.a > 0.5)); if (!this.mid) this.mid = b.getCenter(new V3()); if (!k) this.mid = null; this.parts.forEach((p) => this.put(p)); }
	/** cut: null, or {axis: 'x'|'y'|'z', at: 0..1}. The part of the model in front of the plane is taken away. */
	setCut(cut) {
		this.cut = cut; if (cut) { const b = this.bounds(this.parts.filter((p) => p.on)), a = cut.axis, n = new V3(); if (cut.to !== undefined) { cut = this.cut = { axis: a, at: (cut.to - b.min[a]) / (b.max[a] - b.min[a]) }; } n[a] = -1; this.plane.set(n, b.min[a] + (b.max[a] - b.min[a]) * cut.at); }
		for (const b of this.batches) { const n = cut && !b.noCut ? [this.plane] : []; if (b.material.clippingPlanes.length !== n.length) b.material.needsUpdate = true; b.material.clippingPlanes = n; } this.wake(3);
	}
	bounds(ps) { const b = new THREE.Box3(); for (const p of ps) b.union(p.box.clone().applyMatrix4(p.mat4)); if (b.isEmpty()) b.set(new V3(-1, -1, -1), new V3(1, 1, 1)); return b; }
	/** Moves the camera so these parts fill the view, seen from dir. */
	/** The part of the screen that buttons and words leave free, in pixels from each edge. Scenes are centred in it. */
	free(l, r, t, b) { this.gap = [l, r, t, b]; const w = this.host.clientWidth || 300, h = this.host.clientHeight || 300; this.cam.setViewOffset(w, h, (r - l) / 2, (b - t) / 2, w, h); }
	/** Fits a flat chart with its words. words: [x, y, pixels to the left, pixels to the right]. */
	chart(ps, words, dir, quick) {
		const b = this.bounds(ps), W = this.host.clientWidth, H = this.host.clientHeight, [l, r, t, u] = this.gap, aw = W - l - r, ah = H - t - u, X = [[b.min.x, 0, 0], [b.max.x, 0, 0], ...words.map((q) => [q[0], q[2], q[3]])], Y = [[b.min.y, 0, 0], [b.max.y, 0, 0], ...words.map((q) => [q[1], 9, 9])];
		let s = 1e9; for (const [A, room] of [[X, aw], [Y, ah]]) for (const i of A) for (const j of A) if (j[0] - i[0] > 0.01) s = Math.min(s, Math.max(16, (room - i[1] - j[2]) / (j[0] - i[0])));
		const mid = (A) => (Math.min(...A.map((i) => i[0] * s - i[1])) + Math.max(...A.map((j) => j[0] * s + j[2]))) / 2 / s, to = new V3(...dir).normalize(), d = (H / 2 / Math.tan((this.cam.fov * Math.PI) / 360) / s) * 1.03 + 0.2;
		this.goTo({ p: new V3(mid(X), mid(Y), 0).addScaledVector(to, d), t: new V3(mid(X), mid(Y), 0) }, d, quick);
	}
	look(ps, dir, quick, pad = 1.12) {
		const W = this.host.clientWidth || 300, H = this.host.clientHeight || 300, g = this.gap || [0, 0, 0, 0], fw = (W - g[0] - g[1]) / W, fh = (H - g[2] - g[3]) / H;
		const b = this.bounds(ps), c = b.getCenter(new V3()), s = b.getSize(new V3()), to = dir ? new V3(...dir).normalize() : this.cam.position.clone().sub(this.ctl.target).normalize();
		const t = Math.tan((this.cam.fov * Math.PI) / 360), r = new V3(0, 1, 0).cross(to).normalize(), up = to.clone().cross(r), span = (q) => (s.x * Math.abs(q.x) + s.y * Math.abs(q.y) + s.z * Math.abs(q.z)) / 2, d = Math.max(span(up) / t / fh, span(r) / t / this.cam.aspect / fw, s.length() * 0.3) * pad + span(to) * 0.75;
		this.goTo({ p: c.clone().addScaledVector(to, d), t: c }, d, quick);
	}
	goTo(end, d, quick) {
		this.ctl.minDistance = 0.02; this.ctl.maxDistance = d * 8; this.cam.near = Math.max(d / 300, 0.002); this.cam.far = d * 30; this.cam.updateProjectionMatrix();
		if (quick || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.cam.position.copy(end.p); this.ctl.target.copy(end.t); this.fly = null; } else this.fly = { ...end, p0: this.cam.position.clone(), t0: this.ctl.target.clone(), at: performance.now() }; this.wake(3);
	}
	pick(x, y) {
		const r = this.canvas.getBoundingClientRect(), u = (x - r.left) / r.width, v = (y - r.top) / r.height;
		const one = (du, dv) => {
			if (this.soft) return this.parts[this.r.pick(u + du, v + dv)] || null;
			const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((u + du) * 2 - 1, 1 - (v + dv) * 2), this.cam); const h = []; for (const b of this.batches) { b.computeBoundingSphere(); b.raycast(rc, h); } h.sort((a, b) => a.distance - b.distance);
			for (const k of h) { const p = k.object.at?.[k.batchId]; if (p && p.on && p.a > 0.3 && !(this.cut && !p.noCut && this.plane.distanceToPoint(k.point) < 0)) return p; } return null;
		};
		// a fingertip is wide: if nothing is exactly under it, look a little around
		const c = one(0, 0); if (c) return c; for (const q of [7, 14]) for (let i = 0; i < 6; i++) { const p = one((Math.cos(i * 1.047) * q) / r.width, (Math.sin(i * 1.047) * q) / r.height); if (p) return p; } return null;
	}
	/** Where a part's middle is on the screen, in pixels. */
	/** Where a point of the scene is on the screen. */
	spot(x, y, z = 0) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.host.clientWidth, y: (0.5 - v.y * 0.5) * this.host.clientHeight }; }
	screen(p) { const v = p.c.clone().applyMatrix4(p.mat4).project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.host.clientWidth, y: (0.5 - v.y * 0.5) * this.host.clientHeight, z: v.z }; }
	frame() {
		if (this.spin) { this.ctl.autoRotate = true; this.ctl.autoRotateSpeed = 1.4; } else this.ctl.autoRotate = false;
		if (this.fly) { const k = Math.min(1, (performance.now() - this.fly.at) / 650), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; this.cam.position.lerpVectors(this.fly.p0, this.fly.p, e); this.ctl.target.lerpVectors(this.fly.t0, this.fly.t, e); if (k === 1) this.fly = null; this.wake(); }
		this.ctl.update(); if (this.on.tick?.()) this.wake(); if (!this.dirty) return; this.dirty--;
		const r = new V3(1, 0, 0).applyQuaternion(this.cam.quaternion), up = new V3(0, 1, 0).applyQuaternion(this.cam.quaternion), f = this.cam.position.clone().sub(this.ctl.target).normalize();
		this.sun.position.copy(f).addScaledVector(r, -0.7).addScaledVector(up, 0.9); this.fill.position.copy(f).multiplyScalar(0.3).addScaledVector(r, 1).addScaledVector(up, -0.2);
		if (this.soft) this.r.render(this.parts.map((p) => ({ geo: p.geo, mat: p.mat4, rgb: p.rgb, a: p.a, on: p.on, noCut: p.noCut })), this.cam, this.cut ? this.plane : null); else this.r.render(this.scene, this.cam);
		this.on.drawn?.();
	}
}
