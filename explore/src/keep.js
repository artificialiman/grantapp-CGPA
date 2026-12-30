// Where small things are kept. Engineer Path on a computer gets a new address each time it opens, so there the app's own saved file is used.
let shell = null; try { if (__PATH__ && parent !== self && parent.PathShell?.kind() === 'desktop') shell = parent.PathShell; } catch { /* a phone keeps the two pages apart */ }
export const keep = { get: (k) => (shell ? shell.load(k) : localStorage.getItem(k)), set: (k, v) => (shell ? shell.save(k, v) : localStorage.setItem(k, v)) };
/** Links to the web open in the computer's browser. */
if (shell?.open) addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="https://"]'); if (a) { e.preventDefault(); shell.open(a.href); } }, true);
