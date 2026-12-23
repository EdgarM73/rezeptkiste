import { error } from '@sveltejs/kit';
import { areaStatus, attention } from '#lib/server/admin-status.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	return { attention: attention(), areas: areaStatus() };
};
