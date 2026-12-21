import { error } from '@sveltejs/kit';
import { msg } from '#lib/i18n/messages.ts';
import { publicEnabled } from '#lib/server/public.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => {
	if (!publicEnabled()) error(404, msg(locals.uiLang, 'Nicht gefunden'));
	return {};
};
