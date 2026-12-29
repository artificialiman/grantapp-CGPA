/* global __SIZES__ */
// What a model costs to download, and whether this phone already has it.
const S = __SIZES__;
export const size = (names) => { const b = names.reduce((s, n) => s + (S[n] || 0), 0); return b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1000)) + ' KB'; };
export async function kept(names) { try { const r = await Promise.all(names.map((n) => caches.match(new URL(`./m/${n}.bin`, location.href).href, { ignoreVary: true }))); return names.length > 0 && r.every(Boolean); } catch { return false; } }
