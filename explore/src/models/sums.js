// The arithmetic behind the money charts, kept apart from the drawing so that it can be tested.
/** Personal income tax, Nigeria Tax Act 2025, in force from 1 January 2026: [width of band in naira, rate]. */
export const BANDS = [[8e5, 0], [22e5, 0.15], [9e6, 0.18], [13e6, 0.21], [25e6, 0.23], [Infinity, 0.25]];
export function incomeTax(x) { let t = 0; for (const [w, r] of BANDS) { const s = Math.min(x, w); t += s * r; x -= s; if (x <= 0) break; } return t; }
/** Price of 100 of face value: yearly coupon c, yield y, n years. */
export const bond = (c, y, n) => { let p = 0; for (let i = 1; i <= n; i++) p += (100 * c) / (1 + y) ** i; return p + 100 / (1 + y) ** n; };
/** Chance that an attacker with share q of the mining power overtakes z confirmations (Nakamoto 2008, section 11). */
export function catchUp(q, z) { const p = 1 - q; if (q >= p) return 1; const l = (z * q) / p; let s = 1, f = Math.exp(-l); for (let k = 0; k <= z; k++) { if (k) f *= l / k; s -= f * (1 - (q / p) ** (z - k)); } return Math.max(0, s); }
const HALF = [2009.01, 2012.91, 2016.52, 2020.36, 2024.3]; while (HALF.length < 34) HALF.push(HALF[HALF.length - 1] + 4);
/** Bitcoin made by a year, in millions, and the reward for a block then. Halvings after 2024 are taken as every four years. */
export function coins(year) { let made = 0, r = 50; for (let i = 0; i + 1 < HALF.length; i++, r /= 2) { const u = Math.min(1, Math.max(0, (year - HALF[i]) / (HALF[i + 1] - HALF[i]))); made += u * r * 0.21; if (u < 1) break; } return { made, reward: r }; }
/** A pension pot after n years: c a year, growing at g. */
export const pot = (c, g, n) => (g ? (c * ((1 + g) ** n - 1)) / g : c * n);
export const naira = (n) => (n >= 1e6 ? '₦' + +(n / 1e6).toFixed(2) + ' million' : '₦' + Math.round(n).toLocaleString('en-NG'));
