/**
 * Sprachen, in denen Rezepte gespeichert werden können. Das Original bleibt immer erhalten; für jede
 * weitere eingestellte Sprache legt die KI im Hintergrund eine Übersetzung an.
 */
export const LANGUAGES = [
	{ code: 'de', label: 'Deutsch', de: 'Deutsch' },
	{ code: 'en', label: 'English', de: 'Englisch' },
	{ code: 'fr', label: 'Français', de: 'Französisch' },
	{ code: 'it', label: 'Italiano', de: 'Italienisch' },
	{ code: 'es', label: 'Español', de: 'Spanisch' },
	{ code: 'nl', label: 'Nederlands', de: 'Niederländisch' },
	{ code: 'hr', label: 'Hrvatski / Bosanski / Srpski', de: 'Kroatisch/Bosnisch/Serbisch' },
	{ code: 'tr', label: 'Türkçe', de: 'Türkisch' }
] as const;

export type LangCode = (typeof LANGUAGES)[number]['code'];

// Standard nur Deutsch: Übersetzungen kosten KI-Anfragen, also nur, wer sie einschaltet
export const DEFAULT_LANGUAGES: LangCode[] = ['de'];

const CODES = new Set<string>(LANGUAGES.map((l) => l.code));

export const isLang = (v: unknown): v is LangCode => typeof v === 'string' && CODES.has(v);

/**
 * Sprachcode der KI („de“, „de-AT“, „German“?) auf die Liste abbilden. Bosnisch und Serbisch gehören zu
 * Kroatisch/Bosnisch/Serbisch. null = nicht in der Liste.
 */
export function normalizeLang(v: string | null | undefined): LangCode | null {
	const c = (v ?? '').trim().toLowerCase().slice(0, 2);
	const mapped = c === 'bs' || c === 'sr' ? 'hr' : c;
	return isLang(mapped) ? mapped : null;
}

/** „de,en“ → ['de', 'en']; Unbekanntes fällt weg, leer → Standard. */
export function parseLanguages(v: string | null | undefined): LangCode[] {
	const list = [...new Set((v ?? '').split(',').map((x) => x.trim().toLowerCase()))].filter(isLang);
	return list.length ? list : [...DEFAULT_LANGUAGES];
}

/** Name der Sprache in ihr selbst („English“) – für die Auswahl. Unbekannte Codes bleiben, wie sie sind. */
export const langLabel = (code: string) => LANGUAGES.find((l) => l.code === code)?.label ?? code;

/** Name auf Deutsch („Englisch“) – für Texte wie „übersetzt aus dem Englischen“. */
export const langNameDe = (code: string) => LANGUAGES.find((l) => l.code === code)?.de ?? code;

/** Einheiten und Zahlen gibt es auf Deutsch und Englisch; alle anderen Sprachen bekommen die englischen. */
export const unitLang = (code: string): 'de' | 'en' => (code === 'de' ? 'de' : 'en');
