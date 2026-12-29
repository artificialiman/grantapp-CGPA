import index from './packIndex.json';
import { CATALOG, getCourse, type CatalogCourse } from '$lib/catalog';
import { findPack, type PackRef } from '$lib/offline/lookup';

export type IndexedPack = PackRef & { count: number };
const PACKS = index as IndexedPack[];

const titleKey = (c: Pick<CatalogCourse, 'year' | 'name'>) =>
	`${c.year}|${c.name.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()}`;

/**
 * Courses that have a bank, by year and title. The same title in the same year is one course
 * (DECISIONS 2026-10-30, "Titles, not codes"), so General Biology II in Microbiology opens the bank
 * written for General Biology II in Pharmacy.
 */
const byTitle = new Map<string, IndexedPack>();
for (const f of CATALOG)
	for (const d of f.departments)
		for (const c of d.courses) {
			const p = findPack(PACKS, f.slug, d.slug, c.slug);
			const k = titleKey(c);
			if (p && (byTitle.get(k)?.count ?? 0) < p.count) byTitle.set(k, p);
		}

/** The saved question bank behind a course, or null. Bundled with the app: no request, works offline. */
export function packFor(faculty: string, dept: string, course: string): IndexedPack | null {
	const own = findPack(PACKS, faculty, dept, course);
	if (own) return own;
	const found = getCourse(faculty, dept, course);
	return found ? (byTitle.get(titleKey(found.course)) ?? null) : null;
}

/** The title a student knows a bank by. Results are stored by bank key, which is not for reading. */
export function titleOfPack(key: string): string {
	const p = PACKS.find((x) => x.key === key);
	if (p)
		for (const f of CATALOG)
			for (const d of f.departments) {
				if (p.departments.indexOf('*') === -1 && p.departments.indexOf(d.slug) === -1) continue;
				const c = d.courses.find((x) => x.slug === p.course);
				if (c) return c.name;
			}
	return (key.split('/').pop() ?? key).replace(/-/g, ' ');
}
