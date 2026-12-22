import { fail, redirect } from '@sveltejs/kit';
import { translate } from '#lib/i18n/index.ts';
import { addDays, combineIngredients, planFactor, isDay, today } from '#lib/plan.ts';
import { planEntries } from '#lib/server/plan.ts';
import { createShoppingList, MAX_ITEMS, shoppingLists } from '#lib/server/shopping.ts';
import type { Actions, PageServerLoad } from './$types';

const MAX_DAYS = 14;

function parseDays(v: string | null) {
	const n = Math.round(Number(v));
	return Number.isFinite(n) && n >= 1 && n <= MAX_DAYS ? n : 7;
}

/** Checkliste: alle Zutaten der geplanten Rezepte von „von“ an für „tage“ Tage. */
export const load: PageServerLoad = ({ url, locals }) => {
	const von = url.searchParams.get('von');
	const from = isDay(von) ? von : today();
	const days = parseDays(url.searchParams.get('tage'));
	const to = addDays(from, days - 1);
	const entries = planEntries(from, to, locals.user!.lang);
	return {
		from,
		to,
		days,
		maxDays: MAX_DAYS,
		lang: locals.user!.lang,
		recipeCount: entries.length,
		dayCount: new Set(entries.map((e) => e.day)).size,
		items: combineIngredients(
			entries.map((e) => ({
				title: e.title,
				ingredients: e.ingredients,
				factor: planFactor(e.servings, e.recipe_servings)
			}))
		),
		lists: shoppingLists()
	};
};

export const actions: Actions = {
	/** Was nicht abgehakt ist, als Einkaufsliste speichern. */
	save: async ({ request, locals }) => {
		const form = await request.formData();
		const texts = form.getAll('text').map(String);
		const notes = form.getAll('note').map(String);
		const items = texts
			.map((text, i) => ({ text: text.trim(), note: notes[i]?.trim() || null }))
			.filter((it) => it.text)
			.slice(0, MAX_ITEMS);
		if (!items.length) return fail(400, { shopError: translate(locals.uiLang, 'shop.errEmpty') });
		const from = String(form.get('from') ?? '');
		const to = String(form.get('to') ?? '');
		// leeres Namensfeld: der vorgeschlagene Name kommt als zweites Feld mit
		const title = form.getAll('title').map((v) => String(v).trim()).find(Boolean) ?? translate(locals.uiLang, 'shop.title');
		const id = createShoppingList(title, isDay(from) ? from : null, isDay(to) ? to : null, items, locals.user!.id);
		redirect(303, `/einkaufsliste/${id}`);
	}
};
