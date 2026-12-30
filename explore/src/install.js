// "Install" on the home screen. Phones offer an install only from their own menu, where few students find it, so the app asks for it.
export const SITE = 'https://grantedsystems.vercel.app/';
const inCgpa = location.pathname.startsWith('/explore/');
const running = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let offer = null, box = null;
// Chrome, Edge and Samsung Internet hand the page this event when the app can be installed. It is kept for the button.
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; });
addEventListener('appinstalled', () => { offer = null; box?.remove(); });
/** What to do by hand, where the browser gives the page no way to ask. */
export function steps(ua, touch) {
	if (/FBAN|FBAV|Instagram|WhatsApp|; wv\)/.test(ua)) return 'This page is open inside another app. Open it in Chrome or Safari first, then install it.';
	if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch)) return 'Tap the Share button, then "Add to Home Screen".';
	if (/Android/.test(ua)) return 'Open the browser menu (three dots), then tap "Install app" or "Add to Home screen".';
	return 'Open the browser menu, then choose "Install" or "Add to Home screen". Chrome and Edge can do this.';
}
export function installButton(host) {
	if (running() && !inCgpa) return;
	box = document.createElement('div'); box.className = 'install';
	// The copy inside Grant App CGPA counts as part of that app, which phones will not install twice: its button goes to this app's own address.
	if (inCgpa) box.innerHTML = `<a class="pill" href="${SITE}" target="_blank" rel="noopener">Install this app</a>`;
	else {
		box.innerHTML = '<button class="pill" type="button">Install this app</button><p role="status"></p>';
		box.querySelector('button').onclick = async () => {
			if (!offer) { box.querySelector('p').textContent = steps(navigator.userAgent, navigator.maxTouchPoints > 1); return; }
			const o = offer; offer = null; o.prompt(); await o.userChoice;
		};
	}
	host.append(box);
}
