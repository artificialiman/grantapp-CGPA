/* global __PATH__ */
// Puts the whole app on the phone on the first visit: the worker (public/sw.js) saves, this asks it to and passes on how far it is.
let state = null, hear = () => {};
/** {saved, total, over, why}: scans on this phone, of how many, whether this round has ended, and what stopped it. */
export const onState = (f) => { hear = f; if (state) f(state); };
export const words = (s, models) => (!s ? '' : s.saved >= s.total ? `All ${models} models are on this phone. They open with no network.` : !s.over ? `Saving every model to this phone: ${s.saved} of ${s.total} files.` : s.why === 'space' ? `This phone is out of space: ${s.saved} of ${s.total} files saved. Free some space and open this page again.` : `${s.saved} of ${s.total} files saved. The rest will be saved when the network is back.`);
export function saveAll() {
	if (__PATH__ || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
	const sw = navigator.serviceWorker, reg = sw.register('./sw.js');
	const ask = async () => { try { const r = await reg, w = r.active || r.waiting || r.installing; if (w.state !== 'activated') await new Promise((y) => w.addEventListener('statechange', () => (w.state === 'activated' || w.state === 'redundant') && y())); (r.active || w)?.postMessage({ type: 'save-all' }); } catch { /* no storage here: every model still opens with a network */ } };
	sw.addEventListener('message', (e) => { if (e.data?.explore) hear((state = e.data.explore)); }); sw.startMessages?.();
	sw.addEventListener('controllerchange', ask); addEventListener('online', ask); ask(); navigator.storage?.persist?.().catch(() => {});
}
