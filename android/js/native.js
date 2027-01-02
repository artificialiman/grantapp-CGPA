// Runs before anything else on every page of the Android app (android/build.mjs puts it there). Android's web view has no share
// sheet, no downloads, no notifications and no clipboard for a page; the phone does, through window.GrantPhone (Main.java).
// The website's own code then works unchanged: it finds the browser features it already looks for.
import { dueReminders, lagosToday, MAX_PER_RUN } from '../../src/lib/notify/schedule';
import { readFeed, readState } from '../../src/lib/notify/state';

const phone = window.GrantPhone;
const top = window === window.top;
const give = (on, name, value) => { try { Object.defineProperty(on, name, { configurable: true, writable: true, value }); } catch { /* the page keeps its own */ } };

if (phone) {
	const base64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

	// ---- sharing and the clipboard
	give(navigator, 'canShare', (d) => !d?.files || d.files.length === 1);
	give(navigator, 'share', async (d) => {
		const f = d.files?.[0];
		const wrong = phone.share(f?.name ?? '', f?.type || 'text/plain', f ? await base64(f) : '', [d.text, d.url].filter(Boolean).join('\n'));
		if (wrong) throw new Error(wrong);
	});
	give(navigator, 'clipboard', { writeText: async (t) => phone.copy(String(t)) });

	// ---- files the page makes or offers
	const made = new Map(), make = URL.createObjectURL.bind(URL);
	URL.createObjectURL = (b) => { const u = make(b); if (b instanceof Blob) { made.set(u, b); setTimeout(() => made.delete(u), 60_000); } return u; };
	const keep = async (a) => {
		const blob = made.get(a.href) ?? (await (await fetch(a.href)).blob());
		phone.save(a.download || a.pathname.split('/').pop() || 'file', (blob.type || 'application/octet-stream').split(';')[0], await base64(blob));
	};
	const outside = (u) => { try { return new URL(u, location.href).origin !== location.origin; } catch { return false; } };
	/** True when the phone took the click. */
	const take = (a) => {
		if (a.hasAttribute('download')) { void keep(a).catch(() => alert('The file could not be saved.')); return true; }
		if (a.href && /^(https?|mailto|tel):/.test(a.href) && outside(a.href)) { phone.open(a.href); return true; }
		return false;
	};
	addEventListener('click', (e) => { const a = e.target?.closest?.('a[href]'); if (a && take(a)) e.preventDefault(); }, true);
	const click = HTMLAnchorElement.prototype.click;
	HTMLAnchorElement.prototype.click = function () { if (this.isConnected || !take(this)) click.call(this); }; // one in the page reaches the listener above
	const open = window.open.bind(window);
	window.open = (u, ...rest) => (u && outside(u) ? (phone.open(new URL(u, location.href).href), null) : open(u, ...rest));

	// ---- what the service worker does on the website: the app's own files need none, sign-out and reminders do
	const registration = {
		scope: location.origin + '/', installing: null, waiting: null,
		active: { state: 'activated', postMessage: (m) => hear(m), addEventListener() {} },
		addEventListener() {}, update: async () => {}, unregister: async () => true,
		showNotification: async (title, o = {}) => phone.notify(String(o.tag ?? title), title, o.body ?? '', o.data?.url ?? '/deadlines')
	};
	const ears = new Set();
	const hear = (m) => {
		if (m?.type === 'clear-runtime') phone.forget();
		if (m?.type === 'save-all') setTimeout(() => ears.forEach((f) => f({ data: { explore: { saved: 1, total: 1, over: true, why: '' } } })), 0); // every 3D model is inside the app
	};
	give(navigator, 'serviceWorker', {
		ready: Promise.resolve(registration), controller: registration.active, register: async () => registration, startMessages() {},
		getRegistration: async () => registration, getRegistrations: async () => [],
		addEventListener: (t, f) => t === 'message' && ears.add(f), removeEventListener: (t, f) => ears.delete(f)
	});
	if (window.ServiceWorkerRegistration) give(ServiceWorkerRegistration.prototype, 'periodicSync', undefined); // the screen asks only whether the name is there
	give(window, 'Notification', class {
		static get permission() { return phone.canNotify() ? 'granted' : 'default'; }
		static requestPermission() { return new Promise((ok) => { window.__notifyAnswer = () => ok(this.permission); phone.askNotify(); }); }
	});

	if (top) {
		/** The next four months of reminders, by the website's own rules, left with the phone so that they come with the app closed. */
		const plan = async () => {
			try {
				const [feed, state] = await Promise.all([readFeed(), readState()]);
				const list = [], sent = new Set(state.sent), now = Date.now();
				for (let d = 0; feed && state.prefs.enabled && d < 120; d++) {
					const day = lagosToday(new Date(now + d * 86_400_000)), at = Date.parse(day + 'T08:00:00Z'); // nine in the morning in Lagos
					const { due, skip } = dueReminders(feed, state.prefs, day, sent);
					if (at > now) for (const r of due.slice(0, MAX_PER_RUN)) list.push({ at, key: r.key, title: r.title, body: r.body, url: r.url });
					for (const k of [...due.map((r) => r.key), ...skip]) sent.add(k);
				}
				if (feed) phone.plan(JSON.stringify(list));
			} catch { /* the last plan stands */ }
		};
		let soon = 0;
		const planSoon = (ms) => { clearTimeout(soon); soon = setTimeout(plan, ms); };
		planSoon(5000);
		addEventListener('click', () => location.pathname === '/deadlines' && planSoon(1500));
		const before = window.Notification;
		const ask = before.requestPermission.bind(before);
		before.requestPermission = async () => { const a = await ask(); planSoon(1500); return a; };

		// ---- the bars above and below take the page's colour
		const paint = () => { const dark = document.documentElement.getAttribute('data-theme') === 'dark'; phone.theme(location.pathname.startsWith('/explore/') || dark ? '#0b1230' : '#faf6ec', location.pathname.startsWith('/explore/') || dark); };
		new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
		addEventListener('DOMContentLoaded', paint);

		// ---- tells the phone that the first screen is there; without this it shows its own message
		const look = setInterval(() => { if (document.querySelector('main h1, main h2, .tiles, #app h1')) { clearInterval(look); phone.ready(); } }, 200);
	}
	// "Install this app" makes no sense inside an installed app
	addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.install{display:none!important}'; document.head.append(s); });
}
