import { redirect } from '@sveltejs/kit';
import { currentProgramme } from '$lib/home/programme';
import type { PageLoad } from './$types';

/**
 * Home, and the first page after sign-up or opening the installed app: the student's own department.
 * It comes from the catalog inside the app, so there is no database call to wait for.
 * Without a department there is nothing to show, so that choice comes first.
 */
export const load: PageLoad = async ({ parent }) => {
	const { session, student, offline } = await parent();
	if (!session && !offline) throw redirect(303, '/login?next=/dashboard');
	const programme = currentProgramme(student);
	if (!programme) throw redirect(303, '/onboarding/programme');
	return { programme };
};
