import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** Real files here are served before any route. Only a code file of an older release of the 3D models gets this far: see explore/public/rescue.js. */
export const GET: RequestHandler = ({ params }) => {
	if (!params.file.endsWith('.js')) throw error(404, 'Not found');
	throw redirect(307, '/explore/rescue.js');
};
