import type { Course } from '#lib/course.ts';
import type { Ingredient, Step } from '#lib/recipe.ts';
import { config } from './config.ts';
import { db } from './db.ts';
import { getRecipe, listRecipes } from './recipes.ts';

/**
 * Öffentliche Leseansicht (PUBLIC_RECIPES=1): alle fertigen Rezepte ohne Anmeldung, nur lesen.
 * Gibt bewusst nur Rezeptinhalt heraus – keine Namen der Erfasser, keinen Rohtext der Erkennung.
 */

const VISIBLE = `status IN ('ready', 'review')`;

export function publicEnabled() {
	return !!config.publicRecipes;
}

export function publicPhotoMode() {
	return config.publicRecipes?.photos ?? 'none';
}

export function isPublicPath(path: string) {
	return publicEnabled() && (path === '/oeffentlich' || path.startsWith('/oeffentlich/'));
}

export interface PublicListItem {
	id: number;
	title: string;
	course: Course | null;
	origin: string | null;
	photo: number | null;
}

export function publicList(opts: { q?: string; course?: Course } = {}): PublicListItem[] {
	const mode = publicPhotoMode();
	const dish =
		mode === 'dish'
			? new Map(
					(db().prepare(`SELECT id, dish_photo_id FROM recipes WHERE dish_photo_id IS NOT NULL`).all() as { id: number; dish_photo_id: number }[]).map(
						(r) => [r.id, r.dish_photo_id]
					)
				)
			: null;
	// Ohne Anmeldung gibt es keine eigene Sprache: die erste eingestellte
	return listRecipes({ q: opts.q, courses: opts.course ? [opts.course] : undefined, sort: 'az', lang: config.recipeLanguages[0] })
		.filter((r) => r.status === 'ready' || r.status === 'review')
		.map((r) => ({
			id: r.id,
			title: r.title,
			course: r.course,
			origin: r.origin,
			photo: mode === 'all' ? r.thumb_photo_id : mode === 'dish' ? (dish!.get(r.id) ?? null) : null
		}));
}

export interface PublicRecipe {
	id: number;
	/** Sprache der gezeigten Texte */
	lang: string;
	title: string;
	description: string | null;
	course: Course | null;
	origin: string | null;
	source_url: string | null;
	servings_qty: number | null;
	servings_unit: string | null;
	prep_min: number | null;
	cook_min: number | null;
	rest_min: number | null;
	ingredients: Ingredient[];
	steps: Step[];
	notes: string | null;
	tags: string[];
	photos: number[];
}

export function publicRecipe(id: number): PublicRecipe | null {
	const r = getRecipe(id, config.recipeLanguages[0]);
	if (!r || (r.status !== 'ready' && r.status !== 'review')) return null;
	const mode = publicPhotoMode();
	const photos: number[] = [];
	if (mode !== 'none' && r.dish_photo_id) photos.push(r.dish_photo_id);
	if (mode === 'all') for (const p of r.photos) if (p.mime !== 'application/pdf' && !photos.includes(p.id)) photos.push(p.id);
	return {
		id: r.id,
		lang: r.lang,
		title: r.title,
		description: r.description,
		course: r.course,
		origin: r.origin,
		source_url: r.source_url,
		servings_qty: r.servings_qty,
		servings_unit: r.servings_unit,
		prep_min: r.prep_min,
		cook_min: r.cook_min,
		rest_min: r.rest_min,
		ingredients: r.ingredients,
		steps: r.steps,
		notes: r.notes,
		tags: r.tags,
		photos
	};
}

/** Darf dieses Foto öffentlich ausgeliefert werden? Nur Fotos sichtbarer Rezepte, je nach Schalter. */
export function isPublicPhoto(photoId: number) {
	const mode = publicPhotoMode();
	if (mode === 'none') return false;
	const asDish = db().prepare(`SELECT 1 FROM recipes WHERE dish_photo_id = ? AND ${VISIBLE} LIMIT 1`).get(photoId);
	if (asDish) return true;
	if (mode !== 'all') return false;
	return !!db()
		.prepare(
			`SELECT 1 FROM recipe_photos rp JOIN recipes r ON r.id = rp.recipe_id JOIN photos p ON p.id = rp.photo_id
			 WHERE rp.photo_id = ? AND r.${VISIBLE} AND p.mime <> 'application/pdf' LIMIT 1`
		)
		.get(photoId);
}
