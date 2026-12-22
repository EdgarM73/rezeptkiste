import { bakeLog, runningBakes } from '#lib/server/bakes.ts';
import type { PageServerLoad } from './$types';
import { requireFeature } from '#lib/server/features.ts';

export const load: PageServerLoad = ({ locals, url }) => {
	requireFeature('backen');
	const recipe = Number(url.searchParams.get('rezept')) || undefined;
	return { running: recipe ? [] : runningBakes(locals.user!.id), log: bakeLog(locals.user!.id, recipe), filtered: !!recipe };
};
