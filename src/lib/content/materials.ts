/**
 * Free books, slides and courseware for a course. Links only: nothing here is copied into the app, and each entry names its
 * publisher and terms. Every address was found on the publisher's own site (2026-12-29). Keyed by the course's plain title,
 * so a course with the same title in another department shows the same list.
 */
export type Material = { title: string; by: string; terms: string; href: string; note?: string };

const m = (title: string, by: string, terms: string, href: string, note?: string): Material => ({ title, by, terms, href, note });
const IAEA = 'International Atomic Energy Agency';
const FREE = 'free to read online';
const CCBY = 'free, open licence (CC BY)';
const NOUN = 'free to read, all rights reserved';

const ONCOLOGY = m('Radiation Oncology Physics: a handbook for teachers and students', IAEA, FREE, 'https://www.iaea.org/node/40955', '657 pages, 6.9 MB');
const ONCOLOGY_SLIDES = m('Radiation Oncology Physics: lecture slides', IAEA, FREE, 'https://www.iaea.org/node/96150');
const DIAGNOSTIC = m('Diagnostic Radiology Physics: a handbook for teachers and students', IAEA, FREE, 'https://iaea.org/node/40315', '682 pages, 12.8 MB');
const DIAGNOSTIC_SLIDES = m('Diagnostic Radiology Physics: lecture slides', IAEA, FREE, 'https://iaea.org/resources/iaea-publication/diagnostic-radiology-physics-slides');
const NUCLEAR = m('Nuclear Medicine Physics: a handbook for teachers and students', IAEA, FREE, 'https://www.iaea.org/node/40157', '736 pages, 19 MB');
const NUCLEAR_SLIDES = m('Nuclear Medicine Physics: lecture slides', IAEA, FREE, 'https://www.iaea.org/node/96151');
const BIOLOGY = m('Radiation Biology: a handbook for teachers and students', IAEA, FREE, 'https://www.iaea.org/node/61703', '1.9 MB');
const PHYSICS3 = m('University Physics, Volume 3: optics and modern physics', 'OpenStax, Rice University', CCBY, 'https://openstax.org/books/university-physics-volume-3/pages/preface');
const ANATOMY = m('Anatomy and Physiology, 2nd edition', 'OpenStax, Rice University', CCBY, 'https://openstax.org/books/anatomy-and-physiology-2e/pages/preface');
const NOUN_MODERN = m('PHY 202: Modern Physics I', 'National Open University of Nigeria', NOUN, 'https://nou.edu.ng/coursewarecontent/PHY202.pdf', 'PDF');
const NOUN_LAB = m('PHY 492: Laboratory Physics III', 'National Open University of Nigeria', NOUN, 'https://nou.edu.ng/coursewarecontent/PHY%20492.pdf', 'PDF');
const NOUN_ELECTRIC = m('PHY 132: Electricity, Magnetism and Modern Physics', 'National Open University of Nigeria', NOUN, 'https://nou.edu.ng/coursewarecontent/PHY%20132%20ELECTRIC%2C%20MAGNETISM%20AND%20MODERN%20PHYSICS.pdf', 'PDF');
const MIT_IMAGING = m('Noninvasive Imaging in Biology and Medicine: course notes', 'MIT OpenCourseWare', 'free, not for sale', 'https://ocw.mit.edu/courses/22-56j-noninvasive-imaging-in-biology-and-medicine-fall-2005');
const MIT_RADIATION = m('Principles of Radiation Interactions: course notes', 'MIT OpenCourseWare', 'free, not for sale', 'https://ocw.mit.edu/courses/22-55j-principles-of-radiation-interactions-fall-2004');

export const MATERIALS: Record<string, Material[]> = {
	'General Physics II': [NOUN_ELECTRIC],
	'General Physics IV': [PHYSICS3],
	'Elementary Modern Physics': [PHYSICS3, NOUN_MODERN],
	'Systemic and Functional Anatomy': [ANATOMY],
	Neuroanatomy: [ANATOMY],
	'Physiology and Anatomy for Medical Physics': [ANATOMY],
	'Experimental Physics III': [NOUN_LAB],
	'Experimental Physics IV': [NOUN_LAB],
	'Electromagnetic Waves and Optics': [PHYSICS3],
	'Quantum Physics': [PHYSICS3, NOUN_MODERN],
	'Introduction to Special Theory of Relativity': [PHYSICS3],
	'Medical Physics Practical': [DIAGNOSTIC, ONCOLOGY],
	'Medical Imaging': [DIAGNOSTIC, DIAGNOSTIC_SLIDES, NUCLEAR, MIT_IMAGING],
	'Physics of Diagnostic Radiology': [DIAGNOSTIC, DIAGNOSTIC_SLIDES],
	'Physics of Therapeutic Radiology': [ONCOLOGY, ONCOLOGY_SLIDES],
	'Radiation Detection and Dosimetry': [ONCOLOGY, NUCLEAR, MIT_RADIATION],
	'Radiation Protection': [ONCOLOGY, ONCOLOGY_SLIDES],
	Radiobiology: [BIOLOGY, MIT_RADIATION],
	'Medical Nuclear Physics': [NUCLEAR, NUCLEAR_SLIDES, MIT_RADIATION],
	'Nuclear Application in Medicine, Industry and Research': [NUCLEAR, NUCLEAR_SLIDES],
	'Fundamentals of Nuclear Physics': [PHYSICS3, MIT_RADIATION],
	'Applications Software and Programming for Medical Physics': [DIAGNOSTIC, NUCLEAR],
	'Biophysics I': [ANATOMY, BIOLOGY]
};

export const materialsFor = (course: { name: string }): Material[] => MATERIALS[course.name] ?? [];
