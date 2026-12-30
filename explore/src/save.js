import { keep } from './keep.js';
// What the student has mastered. Kept on the phone; if storage is blocked it lasts until the page closes.
const K = 'explore-done-v1'; let mem = {};
try { mem = JSON.parse(keep.get(K) || '{}') || {}; } catch { /* storage blocked */ }
export const has = (m, id) => !!mem[m]?.[id];
export const count = (m) => Object.keys(mem[m] || {}).length;
export function mark(m, id) { (mem[m] ||= {})[id] = 1; try { keep.set(K, JSON.stringify(mem)); } catch { /* kept in memory */ } }
