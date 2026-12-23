import { error, fail, redirect } from '@sveltejs/kit';
import { translate } from '#lib/i18n/index.ts';
import {
	addShoppingItem,
	deleteShoppingList,
	getShoppingList,
	removeShoppingItem,
	setItemDone
} from '#lib/server/shopping.ts';
import { requireFeature } from '#lib/server/features.ts';
import type { Actions, PageServerLoad } from './$types';

/** Liste gibt es nicht (mehr), z. B. weil jemand sie inzwischen gelöscht hat → 404 */
function listId(id: string): number {
	const list = getShoppingList(Number(id));
	if (!list) error(404);
	return list.id;
}

export const load: PageServerLoad = ({ params }) => {
	requireFeature('einkaufsliste');
	const list = getShoppingList(Number(params.id));
	if (!list) error(404);
	return { list };
};

export const actions: Actions = {
	/** Beim Einkaufen abhaken (oder wieder zurücknehmen) */
	toggle: async ({ params, request }) => {
		const id = listId(params.id);
		const form = await request.formData();
		setItemDone(id, Number(form.get('item')), form.get('done') === '1');
	},
	add: async ({ params, request, locals }) => {
		const id = listId(params.id);
		const text = String((await request.formData()).get('text') ?? '');
		if (!text.trim()) return fail(400, { shopError: translate(locals.uiLang, 'shop.errText') });
		if (!addShoppingItem(id, text)) return fail(400, { shopError: translate(locals.uiLang, 'shop.errFull') });
		return { added: true };
	},
	remove: async ({ params, request }) => {
		const id = listId(params.id);
		removeShoppingItem(id, Number((await request.formData()).get('item')));
	},
	delete: ({ params }) => {
		deleteShoppingList(Number(params.id));
		redirect(303, '/einkaufsliste');
	}
};
