import { error } from '@sveltejs/kit';
import { msg } from '#lib/i18n/messages.ts';
import { getRecipe } from '#lib/server/recipes.ts';
import { isLang } from '#lib/languages.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url, locals }) => {
	const asked = url.searchParams.get('sprache');
	const recipe = getRecipe(Number(params.id), isLang(asked) ? asked : locals.user?.lang);
	if (!recipe || (recipe.status !== 'ready' && recipe.status !== 'review')) error(404, msg(locals.uiLang, 'Rezept nicht gefunden'));
	return { id: recipe.id, title: recipe.title };
};
