// Which file holds which built model. On the web they are all inside the one code file (vite.config.js), so a model cannot be missing.
const FILES = { things: () => import('./things.js'), machines: () => import('./machines.js'), systems: () => import('./systems.js'), processes: () => import('./processes.js'), concepts: () => import('./concepts.js'), money: () => import('./money.js') };
export const IN = {
	things: ['engine', 'jet', 'motor', 'column', 'frame', 'crystals', 'earth'], machines: ['turboprop', 'radial', 'ac', 'computer', 'harddrive', 'transformer', 'pump', 'gearbox'],
	systems: ['rig', 'knots', 'harness', 'ai', 'syseng', 'satellite', 'wind', 'robot', 'ev', 'landing', 'cell'], processes: ['reaction', 'energy', 'dna', 'drug', 'digestion', 'homeo', 'synapse', 'nephron', 'microbe'],
	concepts: ['fluids', 'aero', 'stress', 'bridges', 'orbitals', 'waterworks', 'solar', 'soil', 'network', 'law', 'economy', 'insurance', 'microscope'],
	money: ['brokerage', 'tax', 'fiscal', 'monetary', 'payments', 'bitcoin', 'bonds', 'options', 'accounts', 'fx', 'pension', 'trade', 'bank']
};
export const load = (slug) => FILES[Object.keys(IN).find((k) => IN[k].includes(slug))]();
/** Words on the picture and sliders. Only the money file has them, and it also holds the extra charts of Economics and Insurance. */
export const extras = async (slug) => { if (!IN.money.includes(slug) && !['economy', 'insurance'].includes(slug)) return {}; const m = await FILES.money(); return { notes: m.NOTES[slug], live: m.LIVE[slug] }; };
