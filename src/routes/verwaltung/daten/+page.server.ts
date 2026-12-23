import { error } from '@sveltejs/kit';
import { backupStats } from '#lib/server/backup.ts';
import {
	classifyRunning,
	enqueueClassify,
	lastClassifyError
} from '#lib/server/jobs.ts';
import { countToClassify } from '#lib/server/recipes.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	return {
		backup: backupStats(),
		toClassify: countToClassify(),
		classifying: classifyRunning(),
		classifyError: lastClassifyError()
	};
};

export const actions: Actions = {
	classify: async ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		enqueueClassify();
		return { classifyStarted: true };
	}
};
