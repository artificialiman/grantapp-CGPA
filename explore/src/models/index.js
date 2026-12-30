// Which file holds which built model. Each file is downloaded only when one of its models is opened.
const FILES = { things: () => import('./things.js'), machines: () => import('./machines.js'), systems: () => import('./systems.js'), processes: () => import('./processes.js'), concepts: () => import('./concepts.js') };
export const IN = {
	things: ['engine', 'jet', 'motor', 'column', 'frame', 'crystals', 'earth'], machines: ['turboprop', 'radial', 'ac', 'computer', 'harddrive', 'transformer', 'pump', 'gearbox'],
	systems: ['rig', 'knots', 'harness', 'ai', 'syseng', 'satellite', 'wind', 'robot', 'ev', 'landing', 'cell'], processes: ['reaction', 'energy', 'dna', 'drug', 'digestion', 'homeo', 'synapse', 'nephron', 'microbe'],
	concepts: ['fluids', 'aero', 'stress', 'bridges', 'orbitals', 'waterworks', 'solar', 'soil', 'network', 'law', 'economy', 'insurance', 'microscope']
};
export const load = (slug) => FILES[Object.keys(IN).find((k) => IN[k].includes(slug))]();
