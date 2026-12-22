/**
 * Standardisierte Zutatenliste: das Austauschformat, das die Rezeptkiste an Einkaufslisten übergibt –
 * an die eigene gespeicherte Liste ebenso wie an fremde Apps (Text, Datei, später Anbindungen).
 * Beschrieben in docs/zutatenliste.md. Änderungen am Format nur mit neuer `version`.
 */
import { z } from 'zod';
import { shoppingLine, type ShoppingItem } from './plan.ts';
import { UNIT_CODES, unitLabel } from './units.ts';

export const INGREDIENT_LIST_FORMAT = 'rezeptkiste/zutatenliste';
export const INGREDIENT_LIST_VERSION = 1;
export const MAX_LIST_ITEMS = 300;

export const IngredientListItemSchema = z.object({
	/** Name der Zutat, z. B. „Mehl“ */
	name: z.string().min(1).max(200),
	/** Menge als Zahl; null = ohne Mengenangabe */
	quantity: z.number().nonnegative().nullable(),
	/** Obergrenze bei Spannen („2–3“); sonst null */
	quantity_max: z.number().nonnegative().nullable(),
	/** Sprachneutraler Einheiten-Code aus units.ts (g, ml, tbsp, piece …); null = ohne Einheit */
	unit: z.enum(UNIT_CODES).nullable(),
	/** Einheit in der Sprache der Liste, z. B. „EL“ */
	unit_label: z.string().max(40),
	/** Fertige Zeile zum Anzeigen, z. B. „2 EL Butter“ – für Ziele, die nur Text kennen */
	text: z.string().min(1).max(200),
	/** Zusätzlich „nach Bedarf“ (mindestens ein Rezept nennt keine Menge) */
	as_needed: z.boolean(),
	/** Grundzutat, die man meist im Haus hat (Salz, Öl …) */
	pantry: z.boolean(),
	/** Rezepte, für die die Zutat gebraucht wird */
	recipes: z.array(z.string().max(200)).max(50)
});
export type IngredientListItem = z.infer<typeof IngredientListItemSchema>;

export const IngredientListSchema = z.object({
	format: z.literal(INGREDIENT_LIST_FORMAT),
	version: z.literal(INGREDIENT_LIST_VERSION),
	title: z.string().min(1).max(100),
	/** Sprache der Texte (Einheiten und „nach Bedarf“) */
	lang: z.enum(['de', 'en']),
	/** Zeitraum im Wochenplan ('YYYY-MM-DD'), aus dem die Liste stammt; null = keiner */
	from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
	to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
	items: z.array(IngredientListItemSchema).min(1).max(MAX_LIST_ITEMS)
});
export type IngredientList = z.infer<typeof IngredientListSchema>;

/** Eine zusammengefasste Zeile des Wochenplans ins Austauschformat bringen. */
export function toListItem(s: ShoppingItem, lang: 'de' | 'en', asNeeded: string): IngredientListItem {
	const max = s.qty_max !== null && s.qty !== null && Math.abs(s.qty_max - s.qty) > 1e-9 ? s.qty_max : null;
	return {
		name: s.item,
		quantity: s.qty,
		quantity_max: max,
		unit: s.unit,
		unit_label: unitLabel(s.unit, max ?? s.qty, lang),
		text: shoppingLine(s, lang, asNeeded),
		as_needed: s.unquantified,
		pantry: s.pantry,
		recipes: s.recipes
	};
}

export function buildIngredientList(opts: {
	title: string;
	lang: 'de' | 'en';
	from: string | null;
	to: string | null;
	items: IngredientListItem[];
}): IngredientList {
	return { format: INGREDIENT_LIST_FORMAT, version: INGREDIENT_LIST_VERSION, ...opts };
}

/** Als einfacher Text, eine Zutat pro Zeile („- 2 EL Butter“) – zum Kopieren und Teilen. */
export const toPlainText = (list: IngredientList) => list.items.map((i) => `- ${i.text}`).join('\n');

/** Dateiname für den Download, z. B. „zutatenliste-2026-12-22.json“ */
export const fileName = (list: IngredientList) => `zutatenliste-${list.from ?? 'liste'}.json`;
