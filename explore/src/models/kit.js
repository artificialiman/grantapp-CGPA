// What every built model shares.
import { BoxGeometry } from 'three';
import { around, at, smooth } from '../geo.js';
const S = Math.sin, C = Math.cos;
export const P = (geo, color, o = {}) => ({ geo, color, mat: 'metal', ...o }), plain = { mat: 'plain' }, inner = { noCut: true };
/** A ring of twisted blades round the x axis, from radius r0 to r1. */
export function blades(n, x, r0, r1, chord, tw0, tw1, thick = 0.02) {
	return around(n, 'x', () => { const g = new BoxGeometry(chord, r1 - r0, thick, 3, 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / (r1 - r0) + 0.5, a = tw0 + (tw1 - tw0) * k, u = p.getX(i) * (1 - 0.15 * k), w = p.getZ(i) * (1 - 0.6 * k) * (1 - Math.abs(p.getX(i) / chord) * 1.2) + 0.12 * chord * (0.25 - (p.getX(i) / chord) ** 2) * 4 * 0.6; p.setXYZ(i, u * C(a) - w * S(a), p.getY(i), u * S(a) + w * C(a)); } g.deleteAttribute('uv'); return at(smooth(g, 60), [x, (r0 + r1) / 2, 0]); });
}
