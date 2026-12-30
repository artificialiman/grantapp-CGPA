// The 3D models (folder explore/, built into static/explore). The list and its faculties are the models app's own, so the two agree.
import { FACULTIES, MODELS as LIST } from '../../../explore/src/content/models.js';
export const EXPLORE_URL = '/explore/index.html';
export type Model = { slug: string; title: string; words: string };
export const MODELS: Model[] = [
	...LIST.map((m: { slug: string; title: string; sub: string }) => ({ slug: m.slug, title: m.title, words: m.sub })),
	{ slug: 'bench', title: 'CAD practice', words: 'drawing first angle solid stl' }
];
const by = new Map(MODELS.map((m) => [m.slug, m]));
export const exploreHref = (slug: string) => `${EXPLORE_URL}#${slug}`;
/** The models of a department, its own first and then those its whole faculty shares. */
export function exploreFor(department: string): Model[] {
	const faculty = FACULTIES.find((f) => f.depts.some((d) => d.id === department));
	const own = faculty?.depts.find((d) => d.id === department)?.slugs ?? [], shared = faculty?.depts.find((d) => d.name === 'Every department')?.slugs ?? [];
	return [...new Set([...own, ...shared])].map((s) => by.get(s)).filter((m): m is Model => !!m);
}
export const exploreFaculty = (department: string) => `${EXPLORE_URL}#faculty/${FACULTIES.find((f) => f.depts.some((d) => d.id === department))?.id ?? ''}`;
