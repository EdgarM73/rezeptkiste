import { error } from '@sveltejs/kit';
import { requireFeature } from '#lib/server/features.ts';
import { jsonDownload, templateFile } from '#lib/server/recipe-file.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	requireFeature('json');
	return jsonDownload(templateFile(locals.uiLang), locals.uiLang === 'en' ? 'recipes-template.json' : 'rezepte-vorlage.json');
};
