import crypto from 'node:crypto';

/**
 * Fingerabdruck der Texte eines Rezepts (so, wie sie in recipe_content stehen). Eine Übersetzung merkt
 * sich den Fingerabdruck des Originals, aus dem sie entstand – passt er nicht mehr, ist sie veraltet.
 */
export function contentHash(c: {
	title: string | null;
	description: string | null;
	ingredients: string | null;
	steps: string | null;
	notes: string | null;
}) {
	return crypto
		.createHash('sha256')
		.update(JSON.stringify([c.title, c.description, c.ingredients, c.steps, c.notes]))
		.digest('base64url')
		.slice(0, 22);
}
