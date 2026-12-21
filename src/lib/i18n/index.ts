/**
 * Sprache der Oberfläche (Deutsch/Englisch) – unabhängig von der Sprache der Rezepte (languages.ts).
 * Texte stehen in de.ts; en.ts hat dieselben Schlüssel (npm run check meldet fehlende).
 * Die Sprache kommt immer aus der Anfrage (locals.uiLang bzw. page.data.ui) – nie in einer
 * Modul-Variable merken, der Server bedient mehrere Personen gleichzeitig.
 */
import de from './de.ts';
import en from './en.ts';

export const UI_LANGS = ['de', 'en'] as const;
export type UiLang = (typeof UI_LANGS)[number];
export const DEFAULT_UI_LANG: UiLang = 'de';
export const UI_LANG_LABEL: Record<UiLang, string> = { de: 'Deutsch', en: 'English' };

export const isUiLang = (v: unknown): v is UiLang => v === 'de' || v === 'en';

export type Dict = typeof de;
export type Key = keyof Dict;
type Args<K extends Key> = Dict[K] extends (...a: infer A) => string ? A : [];

const DICTS: Record<UiLang, Dict> = { de, en };

export function translate<K extends Key>(lang: UiLang, key: K, ...args: Args<K>): string {
	const v = (DICTS[lang] ?? de)[key] as string | ((...a: unknown[]) => string);
	return typeof v === 'function' ? v(...args) : v;
}

/** Übersetzer für eine feste Sprache – im Server-Code: const t = translator(locals.uiLang) */
export const translator =
	(lang: UiLang) =>
	<K extends Key>(key: K, ...args: Args<K>) =>
		translate(lang, key, ...args);

/** Für Datum und Zahlen */
export const locale = (lang: UiLang) => (lang === 'en' ? 'en-GB' : 'de-DE');
