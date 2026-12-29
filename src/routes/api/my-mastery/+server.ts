import { json } from '@sveltejs/kit';
import { safeGetSessionOrDevBypass } from '$lib/auth/devMode';
import type { RequestHandler } from './$types';

/** The 100-day mastery grid, which lives in the database. The results page asks for it after showing what is on the phone. */
export const GET: RequestHandler = async ({ locals }) => {
	const { user } = await safeGetSessionOrDevBypass(locals);
	if (!user) return json({ message: 'Sign in to see this' }, { status: 401 });
	const { data, error } = await locals.supabase
		.from('mastery_state')
		.select('cognitive_pattern, information_type, attempts, correct, mastery_score, courses(name)')
		.eq('student_id', user.id)
		.gt('attempts', 0);
	if (error) {
		console.error('my-mastery failed:', error);
		return json({ message: 'Could not read your mastery sets' }, { status: 502 });
	}
	return json({ rows: data ?? [] });
};
