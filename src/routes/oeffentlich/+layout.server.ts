import { error } from '@sveltejs/kit';
import { publicEnabled } from '#lib/server/public.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => {
	if (!publicEnabled()) error(404, 'Nicht gefunden');
	return {};
};
