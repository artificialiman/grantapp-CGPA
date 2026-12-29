import { getDepartment, groupByYearAndSemester, listCourses, type ListedCourse } from '$lib/catalog';
import { packFor } from '$lib/content/packs';
import { lessonsFor, lessonsForDepartment } from '$lib/content/lessons';
import { essaysFor, type EssaySet } from '$lib/content/essays';
import { PROGRAMME_COOKIE } from '$lib/auth/freeze';

export type HomeCourse = ListedCourse & { questions: number; lessons: number; testHref: string; essays: EssaySet | null; packKey: string | null };

/** Everything the home screen shows about one department. Read from the app itself: no request. */
export function programmeFor(facultySlug: string, departmentSlug: string) {
	const found = getDepartment(facultySlug, departmentSlug);
	if (!found) return null;
	const listed = listCourses(facultySlug, departmentSlug) ?? [];
	const courses: HomeCourse[] = listed.map((c) => {
		const [, , f, d, slug] = c.href.split('/');
		const pack = packFor(f, d, slug);
		return { ...c, questions: pack?.count ?? 0, packKey: pack?.key ?? null, lessons: lessonsFor(c).length, essays: essaysFor(c), testHref: `${c.href}/quick-test` };
	});
	const bySlug = new Map(courses.map((c) => [c.href, c]));
	return {
		facultySlug,
		facultyName: found.faculty.name,
		departmentSlug,
		departmentName: found.department.name,
		courses,
		years: groupByYearAndSemester(listed).map((y) => ({
			year: y.year,
			semesters: y.semesters.map((s) => ({ semester: s.semester, courses: s.courses.map((c) => bySlug.get(c.href) as HomeCourse) }))
		})),
		lessons: lessonsForDepartment(departmentSlug, listed)
	};
}
export type Programme = NonNullable<ReturnType<typeof programmeFor>>;

/**
 * The department this phone was set up with. The server is asked first; this is the copy that keeps
 * the home screen working when there is no server to ask.
 */
export function savedProgramme(): [string, string] | null {
	if (typeof document === 'undefined') return null;
	const hit = document.cookie.split('; ').find((c) => c.startsWith(`${PROGRAMME_COOKIE}=`));
	const [f, d] = decodeURIComponent(hit?.slice(PROGRAMME_COOKIE.length + 1) ?? '').split('/');
	return f && d && getDepartment(f, d) ? [f, d] : null;
}

/** The programme on the account, else the one saved on this phone. */
export function currentProgramme(student: { faculty_slug?: string | null; department_slug?: string | null } | null): Programme | null {
	const pair = student?.faculty_slug && student?.department_slug ? [student.faculty_slug, student.department_slug] : savedProgramme();
	return pair ? programmeFor(pair[0], pair[1]) : null;
}
