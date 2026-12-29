import { redirect } from '@sveltejs/kit';
import { AUTH_FROZEN } from '$lib/auth/freeze';
import { currentProgramme } from '$lib/home/programme';
import type { PageLoad } from './$types';

/** Faculty, then department, once. A student who already has one goes to the dashboard. */
export const load: PageLoad = async ({ parent }) => {
	const { session, student, offline } = await parent();
	if (!AUTH_FROZEN && !session && !offline) throw redirect(303, '/signup');
	if (currentProgramme(student)) throw redirect(303, '/dashboard');
};
