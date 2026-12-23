import type { ClassifyResult, ExtractionResult, TranslateResult } from '#lib/recipe.ts';

export interface ExtractorImage {
	data: Buffer;
	mime: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
}

export interface ExtractorHints {
	cookbook?: string | null;
	page?: string | null;
	/** Adresse der Webseite beim Import */
	url?: string | null;
}

export interface ExtractionOutput {
	result: ExtractionResult;
	provider: string;
	model: string;
	tokensIn?: number;
	tokensOut?: number;
	raw?: unknown;
}

/** KI gerade nicht nutzbar: Kontingent, Überlastung, nicht erreichbar oder zu langsam – eine andere kann helfen. */
export class UnavailableError extends Error {
	override readonly name = 'UnavailableError';
}

/** Austauschbare Rezept-Erkennung (Claude, später z. B. lokal per Ollama). */
export interface RecipeExtractor {
	readonly name: string;
	extract(images: ExtractorImage[], hints: ExtractorHints): Promise<ExtractionOutput>;
	/** Rezept aus Text (z. B. von einer Webseite) ins Rezeptformat bringen. */
	extractText(text: string, hints: ExtractorHints): Promise<ExtractionOutput>;
	/** Gang und feste Kategorien für bestehende Rezepte bestimmen – nur Text, kein Foto. */
	classify(items: ClassifyItem[]): Promise<ClassifyResult>;
	/** Texte eines Rezepts in eine andere Sprache übertragen – nur Text, kein Foto. */
	translate(content: TranslateInput, from: string, to: string): Promise<TranslateOutput>;
}

/** Was übersetzt wird: nur die Texte (Mengen und Einheiten bleiben beim Original). */
export interface TranslateInput {
	title: string;
	description: string | null;
	ingredients: { group: string | null; item: string; note: string | null }[];
	steps: string[];
	notes: string | null;
}

export interface TranslateOutput {
	result: TranslateResult;
	model: string;
}

export function translateUserPrompt(content: TranslateInput, from: string, to: string) {
	return `Von: ${from}\nNach: ${to}\n\n${JSON.stringify(content)}`;
}

export interface ClassifyItem {
	id: number;
	title: string;
	description?: string | null;
	ingredients: string[];
	/** Schritte, gekürzt */
	steps?: string;
	tags: string[];
}

export function classifyUserPrompt(items: ClassifyItem[]) {
	return JSON.stringify(
		items.map((i) => ({
			id: i.id,
			titel: i.title,
			beschreibung: i.description || undefined,
			zutaten: i.ingredients.slice(0, 25),
			zubereitung: i.steps || undefined,
			bisher: i.tags
		}))
	);
}
