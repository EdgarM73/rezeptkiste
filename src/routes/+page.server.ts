import { COURSES, type Course } from '#lib/course.ts';
import { runningBakes } from '#lib/server/bakes.ts';
import { featureEnabled } from '#lib/server/features.ts';
import { filterOptions, listRecipes, type RecipeFilter } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url, locals }) => {
	const p = url.searchParams;
	const filter = {
		q: p.get('q')?.trim() ?? '',
		tags: p.getAll('tag').map((t) => t.trim()).filter(Boolean),
		courses: p.getAll('gang').filter((c): c is Course => (COURSES as readonly string[]).includes(c)),
		quick: p.get('schnell') === '1',
		origin: p.get('von')?.trim() ?? '',
		creator: p.get('erfasst')?.trim() ?? '',
		status: p.get('status') === 'offen' ? 'offen' : undefined,
		sort: p.get('sort') === 'neu' ? 'neu' : 'az'
	} satisfies RecipeFilter;
	return {
		filter,
		recipes: listRecipes({ ...filter, lang: locals.user?.lang, uiLang: locals.uiLang }),
		options: filterOptions(),
		bakes: locals.user && featureEnabled('backen') ? runningBakes(locals.user.id) : []
	};
};
