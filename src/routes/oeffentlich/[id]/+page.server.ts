import { error } from '@sveltejs/kit';
import { publicRecipe } from '#lib/server/public.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const recipe = publicRecipe(Number(params.id));
	if (!recipe) error(404, 'Rezept nicht gefunden');
	return { recipe };
};
