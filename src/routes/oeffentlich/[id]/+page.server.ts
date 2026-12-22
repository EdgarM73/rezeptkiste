import { error } from '@sveltejs/kit';
import { msg } from '#lib/i18n/messages.ts';
import { publicRecipe } from '#lib/server/public.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, locals }) => {
	const recipe = publicRecipe(Number(params.id));
	if (!recipe) error(404, msg(locals.uiLang, 'Rezept nicht gefunden'));
	return { recipe };
};
