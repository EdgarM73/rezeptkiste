import type { UiLang } from '#lib/i18n/index.ts';
import type { Ingredient } from '#lib/recipe.ts';
import { TAG_VERSION } from '#lib/tags.ts';
import { getSetting, setSetting } from './accounts.ts';
import { config } from './config.ts';
import { db } from './db.ts';
import { EXAMPLE_RECIPES } from './example-recipes.ts';
import { createPendingRecipe, deleteRecipe, saveRecipe, saveTranslation, translationSource } from './recipes.ts';

/** Welche Rezepte als Beispiel angelegt wurden, samt Stand – Verändertes gehört der Familie und bleibt beim Entfernen. */
const KEY = 'example_recipes';
interface Mark {
	id: number;
	created: string;
	updated: string;
	hash: string;
}

const count = () => (db().prepare('SELECT COUNT(*) AS n FROM recipes').get() as { n: number }).n;

function mark(id: number): Mark | undefined {
	return db()
		.prepare(
			`SELECT r.id, r.created_at AS created, r.updated_at AS updated, c.source_hash AS hash
			 FROM recipes r JOIN recipe_content c ON c.recipe_id = r.id AND c.is_original = 1
			 WHERE r.id = ? AND r.dish_photo_id IS NULL AND NOT EXISTS (SELECT 1 FROM recipe_photos p WHERE p.recipe_id = r.id)`
		)
		.get(id) as Mark | undefined;
}

/** Beispielrezepte, die noch da und unverändert sind (Nummern werden nach dem Löschen neu vergeben, daher der volle Vergleich) */
function untouched(): number[] {
	const raw = getSetting(KEY);
	if (!raw) return [];
	return (JSON.parse(raw) as Mark[])
		.filter((m) => {
			const now = mark(m.id);
			return now && now.created === m.created && now.updated === m.updated && now.hash === m.hash;
		})
		.map((m) => m.id);
}

export const exampleStatus = () => ({ offer: count() === 0, present: untouched().length });

/**
 * Beispielrezepte in eine leere Kiste legen, ganz ohne KI. Original ist die Sprache der Oberfläche; die andere
 * kommt als Übersetzung dazu, wenn sie eingestellt ist. Rückgabe: angelegt?
 */
export function addExamples(by: string, uiLang: UiLang): boolean {
	return db().transaction(() => {
		if (count() > 0) return false;
		const main = uiLang === 'en' ? 1 : 0;
		const other: { index: 0 | 1; lang: UiLang } = main === 1 ? { index: 0, lang: 'de' } : { index: 1, lang: 'en' };
		const marks: Mark[] = [];
		for (const x of EXAMPLE_RECIPES) {
			const ingredients: Ingredient[] = x.ingredients.map(([qty, unit, item, note, group]) => ({
				group: group?.[main] ?? null,
				qty,
				qty_max: null,
				unit,
				item: item[main],
				note: note?.[main] ?? null,
				original: ''
			}));
			const id = createPendingRecipe([], by);
			saveRecipe(
				id,
				{
					title: x.title[main],
					description: x.description[main],
					servings_qty: x.servings_qty,
					servings_unit: x.servings_unit[main],
					prep_min: x.prep_min,
					cook_min: x.cook_min,
					rest_min: x.rest_min,
					source_text: null,
					source_url: null,
					origin: x.origin,
					course: x.course,
					ingredients,
					steps: x.steps.map((s) => ({ text: s[main] })),
					notes: null,
					tags: x.tags
				},
				{ status: 'ready', by, lang: uiLang, tagsVersion: TAG_VERSION }
			);
			const source = translationSource(id);
			if (source && config.recipeLanguages.includes(other.lang)) {
				const o = other.index;
				saveTranslation(
					id,
					other.lang,
					source.hash,
					{
						source_lang: uiLang,
						title: x.title[o],
						description: x.description[o],
						ingredients: x.ingredients.map(([, , item, note, group]) => ({ item: item[o], note: note?.[o] ?? null, group: group?.[o] ?? null })),
						steps: x.steps.map((s) => s[o]),
						notes: null
					},
					'' // kein Modell: nicht als automatisch übersetzt kennzeichnen
				);
			}
			marks.push(mark(id)!);
		}
		setSetting(KEY, JSON.stringify(marks));
		return true;
	})();
}

/** Unveränderte Beispielrezepte wieder entfernen */
export function removeExamples(): number {
	return db().transaction(() => {
		const ids = untouched();
		for (const id of ids) deleteRecipe(id);
		db().prepare('DELETE FROM settings WHERE key = ?').run(KEY);
		return ids.length;
	})();
}
