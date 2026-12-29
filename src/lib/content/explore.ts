// The 3D models of Grant App Explore (folder explore/, its own site) that suit each department.
export const EXPLORE_URL = 'https://grantapp-explore.vercel.app/';
type Model = { slug: string; title: string; words: string };
const M: Record<string, Model> = Object.fromEntries(
	(
		[
			['body', 'Human body', 'anatomy skeleton bones muscles arteries veins organs eye'],
			['heart', 'Heart', 'valves coronary chambers cardiac'],
			['brain', 'Brain', 'cortex neuroanatomy brainstem ventricles circle of willis'],
			['pelvis', 'Female pelvis', 'uterus ovary obstetrics midwifery reproductive'],
			['kidney', 'Kidney', 'renal calyx pyramid nephrology'],
			['knee', 'Knee', 'cruciate meniscus ligament joint'],
			['engine', 'Petrol engine', 'four stroke piston crankshaft valves'],
			['jet', 'Jet engine', 'turbofan turbine compressor'],
			['motor', 'Induction motor', 'stator rotor three phase slip'],
			['column', 'Distillation column', 'crude oil refinery trays reflux'],
			['frame', 'Concrete frame', 'reinforcement beam slab column footing'],
			['crystals', 'Inside metals', 'bcc fcc hcp crystal lattice defects dislocation'],
			['earth', 'Landforms and rock', 'fold fault oil trap volcano river geology'],
			['bench', 'CAD practice', 'drawing first angle solid stl 3d model']
		] as const
	).map(([slug, title, words]) => [slug, { slug, title, words }])
);
const clinical = ['body', 'heart', 'brain', 'kidney', 'pelvis', 'knee'];
const FOR: Record<string, string[]> = {
	'human-medicine': clinical, 'nursing-science': clinical, 'medical-laboratory-science': clinical, pharmacy: clinical, biochemistry: clinical, 'medical-physics': [...clinical, 'motor'], microbiology: ['body'],
	'mechanical-engineering': ['engine', 'jet', 'motor', 'crystals', 'bench'], 'electrical-and-electronic-engineering': ['motor', 'engine', 'crystals', 'bench'], 'civil-engineering': ['frame', 'earth', 'crystals', 'bench'],
	'chemical-engineering': ['column', 'crystals', 'engine', 'bench'], 'petroleum-engineering': ['earth', 'column', 'engine', 'bench'], 'agricultural-and-bioresources-engineering': ['engine', 'motor', 'earth', 'bench'],
	'metallurgical-and-materials-engineering': ['crystals', 'jet', 'column', 'bench'], 'environmental-management-and-toxicology': ['earth', 'body']
};
export const MODELS: Model[] = Object.values(M);
export const exploreHref = (slug: string) => `${EXPLORE_URL}#${slug}`;
export const exploreFor = (department: string): Model[] => (FOR[department] ?? []).map((s) => M[s]);
