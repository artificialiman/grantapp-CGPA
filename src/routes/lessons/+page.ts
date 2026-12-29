import { currentProgramme } from '$lib/home/programme';
import { LESSONS } from '$lib/content/lessons';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { student } = await parent();
	const programme = currentProgramme(student);
	const lessons = programme?.lessons.length ? programme.lessons : programme ? [] : LESSONS;
	const courses = Array.from(new Set(lessons.map((l) => l.course_title))).map((title) => ({ title, lessons: lessons.filter((l) => l.course_title === title) }));
	return { courses };
};
