// Sent in place of a code file that has gone from the server (vercel.json; /explore/assets in Grant App CGPA). A phone asks for one when
// it still holds the page of an older release. This clears that page and opens the new one. Models already saved are kept.
(function () {
	var k = 'explore-heal', n = Date.now(); try { if (n - Number(sessionStorage.getItem(k) || 0) < 60000) return; sessionStorage.setItem(k, String(n)); } catch (e) { return; }
	var go = function () { location.reload(); }, base = new URL('./', location.href).pathname; setTimeout(go, 4000);
	var a = self.caches ? caches.keys().then(function (l) { return Promise.all(l.filter(function (x) { return x.indexOf('explore-shell-') === 0; }).map(function (x) { return caches.delete(x); })); }) : Promise.resolve();
	var b = navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(function (l) { return Promise.all(l.filter(function (r) { return new URL(r.scope).pathname === base; }).map(function (r) { return r.unregister(); })); }) : Promise.resolve();
	Promise.all([a, b]).then(go, go);
})();
