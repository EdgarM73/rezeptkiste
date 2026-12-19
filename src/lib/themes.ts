/** Farbvarianten der Oberfläche – die CSS-Werte stehen in app.css, hier nur Auswahl und Vorschau. */
export const THEMES = [
	{ key: 'zimt', label: 'Zimt', light: '#8a4b2a', dark: '#e09a6c' },
	{ key: 'salbei', label: 'Salbei', light: '#4a6a34', dark: '#a9c98c' },
	{ key: 'pflaume', label: 'Pflaume', light: '#7b3a5e', dark: '#dda2c4' },
	{ key: 'steingut', label: 'Steingut', light: '#33607e', dark: '#93bfdc' },
	{ key: 'safran', label: 'Safran', light: '#7f5a0c', dark: '#e3b85a' }
] as const;
export type Theme = (typeof THEMES)[number]['key'];
export const DEFAULT_THEME: Theme = 'zimt';

/** Hell/Dunkel: „auto“ folgt der Einstellung des Geräts */
export const COLOR_MODES = [
	{ key: 'auto', label: 'Wie Gerät' },
	{ key: 'hell', label: 'Hell' },
	{ key: 'dunkel', label: 'Dunkel' }
] as const;
export type ColorMode = (typeof COLOR_MODES)[number]['key'];

export const isTheme = (v: unknown): v is Theme => THEMES.some((t) => t.key === v);
export const isColorMode = (v: unknown): v is ColorMode => COLOR_MODES.some((m) => m.key === v);
/** Browser-Leiste im Dunkeln: wie die Kopfzeile (--surface dunkel) */
export const DARK_BAR = '#25211d';
export const themeColor = (t: Theme) => THEMES.find((x) => x.key === t)!.light;
