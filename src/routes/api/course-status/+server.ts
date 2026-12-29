import { json } from '@sveltejs/kit';
import { getCourse } from '$lib/catalog';
import { resolveCourseId } from '$lib/catalog-resolve.server';
import { safeGetSessionOrDevBypass } from '$lib/auth/devMode';
import type { RequestHandler } from './$types';

/**
 * The part of a course page that only the database knows: its id, how many questions the online bank holds,
 * and whether it is on the student's record. Asked for after the page is up, so the page never waits for it.
 */
export const GET: RequestHandler = async ({ url, locals }) => {
	const [f, d, c] = ['faculty', 'department', 'course'].map((k) => url.searchParams.get(k) ?? '');
	if (!getCourse(f, d, c)) return json({ message: 'Unknown course' }, { status: 404 });
	const id = await resolveCourseId(locals.supabase, f, d, c);
	if (!id) return json({ id: null, masteryCount: 0, enrolled: false });
	const { user } = await safeGetSessionOrDevBypass(locals);
	const [count, row] = await Promise.all([
		locals.supabase.rpc('approved_question_count', { p_course_id: id }),
		user ? locals.supabase.from('enrollments').select('id').eq('student_id', user.id).eq('course_id', id).maybeSingle() : null
	]);
	return json({ id, masteryCount: count.data ?? 0, enrolled: !!row?.data });
};
