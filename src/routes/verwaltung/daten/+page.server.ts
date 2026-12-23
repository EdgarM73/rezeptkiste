import { error } from '@sveltejs/kit';
import { backupStats } from '#lib/server/backup.ts';
import {
	classifyRunning,
	enqueueClassify,
	enqueueTranslateAll,
	lastClassifyError,
	lastTranslateAllError,
	translateAllRunning
} from '#lib/server/jobs.ts';
import { langLabel } from '#lib/languages.ts';
import { config } from '#lib/server/config.ts';
import { countToClassify, recipesToTranslate } from '#lib/server/recipes.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	return {
		backup: backupStats(),
		toClassify: countToClassify(),
		languages: config.recipeLanguages.map(langLabel),
		toTranslate: recipesToTranslate().length,
		translating: translateAllRunning(),
		translateError: lastTranslateAllError(),
		classifying: classifyRunning(),
		classifyError: lastClassifyError()
	};
};

export const actions: Actions = {
	translate: async ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		enqueueTranslateAll();
		return { translateStarted: true };
	},
	classify: async ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		enqueueClassify();
		return { classifyStarted: true };
	}
};
