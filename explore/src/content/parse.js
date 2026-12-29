/** Reads the content files. "# id | name | colour | about" starts a system; "Name = parts | what | facts; | in practice" is one item. */
export function parse(text) {
	const out = {}; let model = null, sys = null;
	const get = (k, solo) => (out[k] ||= { solo, systems: [] });
	for (const raw of text.split('\n')) {
		const l = raw.trim(); if (!l) continue;
		if (l[0] === '@') { const [k, solo] = l.slice(1).trim().split(/\s+/); model = get(k, solo === 'solo'); continue; }
		model ||= get('body', false); const c = l.replace(/^#\s*/, '').split('|').map((x) => x.trim());
		if (l[0] === '#') { sys = { id: c[0], name: c[1], color: c[2], about: c[3], items: [] }; model.systems.push(sys); continue; }
		const eq = c[0].indexOf('='), name = c[0].slice(0, eq).trim(); let m = c[0].slice(eq + 1).trim(), side = ''; if (m[0] === '@') { side = m.slice(1, m.indexOf(' ')); m = m.slice(m.indexOf(':') + 1); }
		sys.items.push({ id: sys.id + '/' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, side, match: m.split(',').map((x) => x.trim()).filter(Boolean), what: c[1] || '', facts: (c[2] || '').split(';').map((x) => x.trim()).filter(Boolean), use: c[3] || '' });
	}
	return out;
}
export const base = (n) => n.replace(/\b(right|left)\b ?/gi, '').trim().toLowerCase();
const rx = (m) => new RegExp('^' + m.toLowerCase().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
/** Which of these part names belong to the item. */
export function matches(item, names) { item.rx ||= item.match.map(rx); return names.filter((n) => (!item.side || new RegExp('\\b' + item.side + '\\b', 'i').test(n)) && item.rx.some((r) => r.test(base(n)) || r.test(n.toLowerCase()))); }
