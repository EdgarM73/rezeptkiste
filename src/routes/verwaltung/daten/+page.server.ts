import { error, redirect } from '@sveltejs/kit';
import { backupStats } from '#lib/server/backup.ts';
import {
	classifyRunning,
	enqueueClassify,
	lastClassifyError
} from '#lib/server/jobs.ts';
import { addExamples, exampleStatus, removeExamples } from '#lib/server/examples.ts';
import { requireFeature } from '#lib/server/features.ts';
import { checkRecipeFile, importCheckedFile } from '#lib/server/recipe-file.ts';
import { countToClassify } from '#lib/server/recipes.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	return {
		backup: backupStats(),
		toClassify: countToClassify(),
		classifying: classifyRunning(),
		classifyError: lastClassifyError(),
		examples: exampleStatus()
	};
};

export const actions: Actions = {
	classify: async ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		enqueueClassify();
		return { classifyStarted: true };
	},
	/** JSON-Datei nur prüfen und zeigen, was passieren würde */
	checkFile: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		requireFeature('json');
		return { fileCheck: await checkRecipeFile((await request.formData()).get('file'), locals.user.id) };
	},
	importFile: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		requireFeature('json');
		const done = importCheckedFile(String((await request.formData()).get('token') ?? ''), locals.user);
		return done ? { fileImported: done } : { fileExpired: true };
	},
	addExamples: async ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		redirect(303, addExamples(locals.user.name, locals.uiLang) ? '/?beispiele=1' : '/');
	},
	removeExamples: async ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		return { examplesRemoved: removeExamples() };
	}
};
