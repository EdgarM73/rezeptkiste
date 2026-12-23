import { error } from '@sveltejs/kit';
import { aboutInstallation } from '#lib/server/about.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	return { about: await aboutInstallation() };
};
