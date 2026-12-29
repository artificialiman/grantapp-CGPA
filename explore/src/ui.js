export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const I = { back: 'M15 5l-7 7 7 7', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', reset: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5', cut: 'M4 4h16v16H4zM4 14l16-6', open: 'M12 3v6M12 15v6M3 12h6M15 12h6M12 12h.01', tag: 'M4 6h10M4 12h16M4 18h7', ghost: 'M12 5C6 5 3 12 3 12s3 7 9 7 9-7 9-7-3-7-9-7zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', only: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M12 12h.01', list: 'M4 6h16M4 12h16M4 18h16' };
export const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
export const ib = (id, n, label, pressed) => `<button class="ib" id="${id}" title="${label}" aria-label="${label}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${icon(n)}</button>`;
export const WA = 'https://chat.whatsapp.com/EGSE3SrFC0w3OuVZ7zJXeU';
