// Moving dots along a path, and arrows. Used by the process and flow models.
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three';
import { M, ball, cyl, join, rope } from '../geo.js';
import { P } from './kit.js';
export const dots = (o, key, n, r, color, sys) => { for (let i = 0; i < n; i++) o[key + i] = P(ball(r, undefined, undefined, 10), color, { mat: 'plain', noCut: true, ...(sys ? { sys } : {}) }); };
/** Returns move(viewer, key, n, shift): places n dots evenly along the path, moved on by shift (1 is the whole path). */
export function mover(pts, loop = false) { let c = null; return (v, key, n, shift) => { c ||= new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), loop, 'centripetal'); for (let i = 0; i < n; i++) { const p = v.key[key + i]; if (!p) continue; const q = c.getPointAt((((i / n + shift) % 1) + 1) % 1); v.place(p, M.move(q.x, q.y, q.z)); } }; }
/** Straight arrows from a to b. */
export function arrows(list, r = 0.025, head = 0.075) { return join(list.map(([a, b]) => { const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A), l = d.length(); d.normalize(); const h = Math.min(head * 2.4, l * 0.5), e = B.clone().addScaledVector(d, -h), up = new Vector3(0, 1, 0), ax = new Vector3().crossVectors(up, d), m = new Matrix4().makeRotationAxis(ax.length() > 1e-6 ? ax.normalize() : new Vector3(1, 0, 0), Math.acos(Math.max(-1, Math.min(1, d.y)))).setPosition(B.clone().addScaledVector(d, -h / 2)); return join(rope([a, A.clone().lerp(e, 0.5).toArray(), e.toArray()], r, 6, false, 8), cyl(head, h, undefined, 'y', 0.001, 14).applyMatrix4(m)); })); }
