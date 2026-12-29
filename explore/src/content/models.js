// Every model: where its parts come from, who it is for, and how it opens.
export const MODELS = [
	{ slug: 'body', title: 'Human body', sub: 'Every system, from a real scan', group: 'Medicine and nursing', data: 'body', view: [0.25, 0.05, 1], first: 'skeletal', scan: 1 },
	{ slug: 'heart', title: 'Heart', sub: 'Chambers, valves, coronary vessels', group: 'Medicine and nursing', data: 'heart', view: [0.2, 0.1, 1], scan: 1 },
	{ slug: 'brain', title: 'Brain', sub: 'Cortex, deep parts, brainstem, arteries', group: 'Medicine and nursing', data: 'brain', view: [1, 0.25, 0.5], scan: 1 },
	{ slug: 'pelvis', title: 'Female pelvis', sub: 'Uterus, ovaries, ligaments, ureter', group: 'Medicine and nursing', data: 'pelvis', near: 'organs', view: [0.3, 0.3, 1], scan: 1 },
	{ slug: 'kidney', title: 'Kidney', sub: 'Capsule to pelvis', group: 'Medicine and nursing', data: 'kidney', peel: /capsule|cortex/i, view: [0.2, 0.05, 1], scan: 1 },
	{ slug: 'knee', title: 'Knee', sub: 'Cruciates, menisci, collaterals', group: 'Medicine and nursing', data: 'knee', near: 'soft', view: [0.3, 0.1, 1], scan: 1 },
	{ slug: 'engine', title: 'Petrol engine', sub: 'Four strokes, running', group: 'Mechanical', view: [0.55, 0.22, 1], cut: { axis: 'z', at: 0.5 } },
	{ slug: 'jet', title: 'Jet engine', sub: 'Two-shaft turbofan, running', group: 'Mechanical', view: [-0.5, 0.3, 1], cut: { axis: 'z', at: 0.5 } },
	{ slug: 'motor', title: 'Induction motor', sub: 'Three phases and a turning field', group: 'Electrical', view: [0.6, 0.35, 1], cut: { axis: 'z', at: 0.5 } },
	{ slug: 'column', title: 'Distillation column', sub: 'Crude oil to products', group: 'Chemical and petroleum', view: [0.35, 0.12, 1], cut: { axis: 'z', at: 0.52 } },
	{ slug: 'frame', title: 'Concrete frame', sub: 'Where the steel goes, and why', group: 'Civil', view: [0.6, 0.35, 1] },
	{ slug: 'crystals', title: 'Inside metals', sub: 'BCC, FCC, HCP, salt, diamond, defects', group: 'Materials', view: [0.55, 0.35, 1] },
	{ slug: 'earth', title: 'Landforms and rock', sub: 'Folds, faults, oil trap, volcano, river', group: 'Geology', cuts: { volcano: { axis: 'z', at: 0.5 } }, view: [0.45, 0.4, 1] }
];
/** Files for one system of a scanned model. */
export const files = (m, sys) => [`${m.data}-${sys}`];
