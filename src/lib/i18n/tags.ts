/**
 * Anzeige der festen Kategorien (tags.ts) und Gänge auf Englisch. Gespeichert und in Filter-Adressen
 * bleibt immer der deutsche Schlüssel; freie Schlagwörter bleiben, wie sie eingegeben wurden.
 */
import type { UiLang } from './index.ts';

const TAGS_EN: Record<string, string> = {
	vegetarisch: 'vegetarian',
	vegan: 'vegan',
	glutenfrei: 'gluten-free',
	laktosefrei: 'lactose-free',
	'low carb': 'low carb',
	deutsch: 'German',
	fränkisch: 'Franconian',
	bayerisch: 'Bavarian',
	schwäbisch: 'Swabian',
	österreichisch: 'Austrian',
	italienisch: 'Italian',
	französisch: 'French',
	mediterran: 'Mediterranean',
	griechisch: 'Greek',
	spanisch: 'Spanish',
	türkisch: 'Turkish',
	orientalisch: 'Middle Eastern',
	indisch: 'Indian',
	asiatisch: 'Asian',
	amerikanisch: 'American',
	mexikanisch: 'Mexican',
	rind: 'Beef',
	schwein: 'Pork',
	hackfleisch: 'Minced meat',
	geflügel: 'Poultry',
	lamm: 'Lamb',
	wild: 'Game',
	fisch: 'Fish',
	meeresfrüchte: 'Seafood',
	kartoffeln: 'Potatoes',
	nudeln: 'Pasta',
	reis: 'Rice',
	hülsenfrüchte: 'Pulses',
	kohl: 'Cabbage',
	kürbis: 'Pumpkin',
	pilze: 'Mushrooms',
	gemüse: 'Vegetables',
	käse: 'Cheese',
	quark: 'Quark',
	obst: 'Fruit',
	schokolade: 'Chocolate',
	nüsse: 'Nuts',
	auflauf: 'Bake',
	eintopf: 'Stew',
	braten: 'Roast',
	pfannengericht: 'Pan dish',
	ofengericht: 'Oven dish',
	grillen: 'Barbecue',
	slowcooker: 'Slow cooker',
	kuchen: 'Cake',
	torte: 'Gateau',
	plätzchen: 'Biscuits',
	'brot & brötchen': 'Bread & rolls',
	hefeteig: 'Yeast dough',
	blätterteig: 'Puff pastry',
	mürbeteig: 'Shortcrust',
	sauerteig: 'Sourdough',
	'soße & dip': 'Sauce & dip',
	eingemachtes: 'Preserves',
	getränk: 'Drink',
	weihnachten: 'Christmas',
	ostern: 'Easter',
	silvester: 'New Year’s Eve',
	party: 'Party',
	gäste: 'Guests',
	kindergeburtstag: 'Children’s party',
	frühling: 'Spring',
	sommer: 'Summer',
	herbst: 'Autumn',
	winter: 'Winter'
};

const GROUPS: Record<UiLang, Record<string, string>> = {
	de: { weitere: 'Weitere Schlagwörter' },
	en: {
		ernaehrung: 'Diet',
		kueche: 'Cuisine',
		zutat: 'Main ingredient',
		art: 'Type & method',
		anlass: 'Occasion & season',
		weitere: 'More tags'
	}
};

const COURSES: Record<UiLang, Record<string, string>> = {
	de: {
		hauptgericht: 'Hauptgericht',
		vorspeise: 'Vorspeise',
		suppe: 'Suppe',
		salat: 'Salat',
		beilage: 'Beilage',
		nachspeise: 'Nachspeise',
		gebaeck: 'Kuchen & Gebäck',
		sonstiges: 'Sonstiges'
	},
	en: {
		hauptgericht: 'Main course',
		vorspeise: 'Starter',
		suppe: 'Soup',
		salat: 'Salad',
		beilage: 'Side dish',
		nachspeise: 'Dessert',
		gebaeck: 'Cakes & baking',
		sonstiges: 'Other'
	}
};

/** Kategorie anzeigen: feste auf Englisch übersetzt, freie unverändert */
export function tagLabel(lang: UiLang, key: string): string {
	return lang === 'en' ? (TAGS_EN[key.toLowerCase()] ?? key) : key;
}

/** Gruppe der Kategorien; label = deutscher Name aus tags.ts */
export function groupLabel(lang: UiLang, key: string, label: string): string {
	return GROUPS[lang][key] ?? label;
}

export function courseLabel(lang: UiLang, key: string): string {
	return COURSES[lang][key] ?? key;
}
