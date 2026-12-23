import type { ClassifyResult } from '#lib/recipe.ts';
import {
	UnavailableError,
	type ClassifyItem,
	type ExtractionOutput,
	type ExtractorHints,
	type ExtractorImage,
	type RecipeExtractor,
	type TranslateInput,
	type TranslateOutput
} from './types.ts';

const text = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Auch die Ausweich-KI ist gescheitert; cause = ihr Fehler (der Text nennt beide). */
export class BackupError extends Error {}

/**
 * Haupt-KI mit Ausweich-KI: Ist die erste gerade nicht nutzbar (Kontingent, Überlastung, nicht
 * erreichbar – UnavailableError), übernimmt die zweite. Andere Fehler (falscher Schlüssel, falsches
 * Modell, unlesbare Antwort) gehen durch, sonst fiele eine falsche Einstellung nie auf.
 */
export class FallbackExtractor implements RecipeExtractor {
	readonly name: string;
	private readonly main: RecipeExtractor;
	private readonly backup: RecipeExtractor;

	constructor(main: RecipeExtractor, backup: RecipeExtractor) {
		this.name = main.name;
		this.main = main;
		this.backup = backup;
	}

	extract(images: ExtractorImage[], hints: ExtractorHints): Promise<ExtractionOutput> {
		return this.run((x) => x.extract(images, hints));
	}

	extractText(input: string, hints: ExtractorHints): Promise<ExtractionOutput> {
		return this.run((x) => x.extractText(input, hints));
	}

	classify(items: ClassifyItem[]): Promise<ClassifyResult> {
		return this.run((x) => x.classify(items));
	}

	translate(content: TranslateInput, from: string, to: string): Promise<TranslateOutput> {
		return this.run((x) => x.translate(content, from, to));
	}

	private async run<T>(call: (x: RecipeExtractor) => Promise<T>): Promise<T> {
		try {
			return await call(this.main);
		} catch (err) {
			if (!(err instanceof UnavailableError)) throw err;
			console.warn(`${err.message} Die Ausweich-KI übernimmt.`);
			try {
				return await call(this.backup);
			} catch (second) {
				throw new BackupError(`${err.message} Ausweich-KI: ${text(second)}`, { cause: second });
			}
		}
	}
}
