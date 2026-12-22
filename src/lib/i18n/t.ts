/** Übersetzen in Svelte-Komponenten: Sprache aus page.data.ui (Root-Layout), pro Anfrage. */
import { page } from '$app/state';
import { isUiLang, locale, translate, DEFAULT_UI_LANG, type Key, type UiLang, type Dict } from './index.ts';
import { courseLabel, groupLabel, tagLabel } from './tags.ts';

type Args<K extends Key> = Dict[K] extends (...a: infer A) => string ? A : [];

export function uiLang(): UiLang {
	const l = page.data?.ui;
	return isUiLang(l) ? l : DEFAULT_UI_LANG;
}

export function t<K extends Key>(key: K, ...args: Args<K>): string {
	return translate(uiLang(), key, ...args);
}

export const uiLocale = () => locale(uiLang());

/** Kategorie, Gruppe und Gang in der Sprache der Oberfläche */
export const tagName = (key: string) => tagLabel(uiLang(), key);
export const groupName = (key: string, label: string) => groupLabel(uiLang(), key, label);
export const courseName = (key: string) => courseLabel(uiLang(), key);
