import type { Course } from '#lib/course.ts';
import type { UnitCode } from '#lib/units.ts';

/** Text auf Deutsch und Englisch */
type Both = [de: string, en: string];

export interface ExampleRecipe {
	title: Both;
	description: Both;
	course: Course;
	tags: string[];
	servings_qty: number;
	servings_unit: Both;
	prep_min: number;
	cook_min: number;
	rest_min: number | null;
	origin: string | null;
	/** Menge, Einheit, Zutat, Zusatz, Zwischenüberschrift */
	ingredients: [qty: number, unit: UnitCode, item: Both, note: Both | null, group: Both | null][];
	steps: Both[];
}

/** Erfundene Beispielrezepte zum Ausprobieren – so gewählt, dass Backen, Restekiste und Wochenplan etwas zu zeigen haben. */
export const EXAMPLE_RECIPES: ExampleRecipe[] = [
	{
		title: ['Bauernbrot mit Sauerteig', 'Farmhouse sourdough bread'],
		description: ['Kräftige Kruste, saftige Krume.', 'Crisp crust, moist crumb.'],
		course: 'gebaeck',
		tags: ['Brot & Brötchen', 'Sauerteig'],
		servings_qty: 1,
		servings_unit: ['Laib', 'loaf'],
		prep_min: 40,
		cook_min: 50,
		rest_min: 840,
		origin: null,
		ingredients: [
			[100, 'g', ['Roggenmehl', 'rye flour'], ['Type 1150', 'medium'], ['Vorteig', 'Pre-ferment']],
			[100, 'ml', ['Wasser', 'water'], ['lauwarm', 'lukewarm'], ['Vorteig', 'Pre-ferment']],
			[20, 'g', ['Anstellgut', 'sourdough starter'], null, ['Vorteig', 'Pre-ferment']],
			[400, 'g', ['Weizenmehl', 'wheat flour'], ['Type 1050', 'strong'], ['Hauptteig', 'Main dough']],
			[260, 'ml', ['Wasser', 'water'], null, ['Hauptteig', 'Main dough']],
			[11, 'g', ['Salz', 'salt'], null, ['Hauptteig', 'Main dough']]
		],
		steps: [
			['Vorteig verrühren und 10 Stunden bei Raumtemperatur reifen lassen.', 'Mix the pre-ferment and leave to mature at room temperature for 10 hours.'],
			['Alle Zutaten für den Hauptteig mit dem Vorteig verkneten.', 'Knead all the main dough ingredients with the pre-ferment.'],
			['Teig abgedeckt 3 Stunden gehen lassen, dabei zweimal falten.', 'Cover and let the dough rise for 3 hours, folding it twice.'],
			['Laib formen und 1 Stunde im Gärkorb ruhen lassen.', 'Shape a loaf and let it rest in a proving basket for 1 hour.'],
			['Bei 240 °C mit Dampf 50 Minuten backen.', 'Bake with steam at 240 °C for 50 minutes.']
		]
	},
	{
		title: ['Linsen mit Spätzle', 'Lentils with spaetzle'],
		description: ['Mit Saitenwürsten, wie es sich in Schwaben gehört.', 'With frankfurters, the Swabian way.'],
		course: 'hauptgericht',
		tags: ['schwäbisch', 'Hülsenfrüchte', 'Nudeln', 'Schwein'],
		servings_qty: 4,
		servings_unit: ['Portionen', 'servings'],
		prep_min: 25,
		cook_min: 45,
		rest_min: null,
		origin: 'Opa Karl',
		ingredients: [
			[300, 'g', ['Tellerlinsen', 'brown lentils'], null, null],
			[1, 'piece', ['Zwiebel', 'onion'], null, null],
			[2, 'piece', ['Karotten', 'carrots'], null, null],
			[400, 'g', ['Spätzle', 'spaetzle'], null, null],
			[4, 'piece', ['Saitenwürste', 'frankfurters'], null, null],
			[3, 'tbsp', ['Rotweinessig', 'red wine vinegar'], null, null]
		],
		steps: [
			['Zwiebel und Karotten würfeln und in etwas Öl anschwitzen.', 'Dice the onion and carrots and soften them in a little oil.'],
			['Linsen mit 1 l Wasser dazugeben und 40 Minuten köcheln lassen.', 'Add the lentils and 1 l of water and simmer for 40 minutes.'],
			['Mit Essig, Salz und Pfeffer abschmecken.', 'Season with vinegar, salt and pepper.'],
			['Spätzle kochen, Würste in den Linsen erhitzen und alles zusammen servieren.', 'Cook the spaetzle, warm the sausages in the lentils and serve together.']
		]
	},
	{
		title: ['Kürbissuppe mit Ingwer', 'Pumpkin soup with ginger'],
		description: ['Wärmt an kalten Tagen.', 'Warming on cold days.'],
		course: 'suppe',
		tags: ['vegetarisch', 'Herbst'],
		servings_qty: 4,
		servings_unit: ['Portionen', 'servings'],
		prep_min: 15,
		cook_min: 25,
		rest_min: null,
		origin: null,
		ingredients: [
			[1, 'piece', ['Hokkaido-Kürbis', 'red kuri squash'], ['ca. 1 kg', 'about 1 kg'], null],
			[1, 'piece', ['Zwiebel', 'onion'], null, null],
			[20, 'g', ['Ingwer', 'ginger'], null, null],
			[750, 'ml', ['Gemüsebrühe', 'vegetable stock'], null, null],
			[200, 'ml', ['Kokosmilch', 'coconut milk'], null, null]
		],
		steps: [
			['Kürbis entkernen und würfeln, Zwiebel und Ingwer hacken.', 'Deseed and dice the squash, chop the onion and ginger.'],
			['Alles in etwas Öl anschwitzen.', 'Soften everything in a little oil.'],
			['Mit Brühe aufgießen und 20 Minuten kochen.', 'Add the stock and cook for 20 minutes.'],
			['Kokosmilch zugeben und pürieren.', 'Add the coconut milk and blend.']
		]
	},
	{
		title: ['Zucchini-Feta-Auflauf', 'Courgette and feta bake'],
		description: ['Schnell gemacht, wenn der Garten zu viel hergibt.', 'Quick to make when the garden gives too much.'],
		course: 'hauptgericht',
		tags: ['vegetarisch', 'Auflauf', 'griechisch'],
		servings_qty: 4,
		servings_unit: ['Portionen', 'servings'],
		prep_min: 20,
		cook_min: 35,
		rest_min: null,
		origin: 'Tante Rosa',
		ingredients: [
			[800, 'g', ['Zucchini', 'courgettes'], null, null],
			[200, 'g', ['Feta', 'feta'], null, null],
			[3, 'piece', ['Eier', 'eggs'], null, null],
			[150, 'g', ['Joghurt', 'yoghurt'], null, null],
			[2, 'clove', ['Knoblauch', 'garlic'], null, null],
			[1, 'bunch', ['Dill', 'dill'], null, null]
		],
		steps: [
			['Zucchini in Scheiben schneiden und in eine Form schichten.', 'Slice the courgettes and layer them in a baking dish.'],
			['Eier, Joghurt, Knoblauch und Dill verquirlen und darübergießen.', 'Whisk the eggs, yoghurt, garlic and dill and pour over.'],
			['Feta darüberbröseln.', 'Crumble the feta on top.'],
			['Bei 180 °C 35 Minuten backen.', 'Bake at 180 °C for 35 minutes.']
		]
	},
	{
		title: ['Kaiserschmarrn', 'Kaiserschmarrn (shredded pancake)'],
		description: ['Mit Zwetschgenröster oder Apfelmus.', 'With stewed plums or apple sauce.'],
		course: 'hauptgericht',
		tags: ['vegetarisch', 'österreichisch', 'Pfannengericht'],
		servings_qty: 2,
		servings_unit: ['Portionen', 'servings'],
		prep_min: 10,
		cook_min: 15,
		rest_min: null,
		origin: null,
		ingredients: [
			[4, 'piece', ['Eier', 'eggs'], null, null],
			[200, 'g', ['Mehl', 'flour'], null, null],
			[300, 'ml', ['Milch', 'milk'], null, null],
			[2, 'tbsp', ['Zucker', 'sugar'], null, null],
			[40, 'g', ['Butter', 'butter'], null, null],
			[50, 'g', ['Rosinen', 'raisins'], null, null]
		],
		steps: [
			['Eier trennen und das Eiweiß steif schlagen.', 'Separate the eggs and whisk the whites until stiff.'],
			['Eigelb, Mehl, Milch und Zucker verrühren, dann den Eischnee und die Rosinen unterheben.', 'Mix the yolks, flour, milk and sugar, then fold in the egg whites and raisins.'],
			['In der Butter 5 Minuten stocken lassen, wenden und in Stücke reißen.', 'Let it set in the butter for 5 minutes, turn it and tear it into pieces.'],
			['Goldbraun fertig braten und mit Puderzucker bestäuben.', 'Fry until golden and dust with icing sugar.']
		]
	},
	{
		title: ['Pasta mit Ofentomaten', 'Pasta with roasted tomatoes'],
		description: ['Fünf Zutaten, ein Blech.', 'Five ingredients, one tray.'],
		course: 'hauptgericht',
		tags: ['vegetarisch', 'italienisch', 'Nudeln'],
		servings_qty: 4,
		servings_unit: ['Portionen', 'servings'],
		prep_min: 10,
		cook_min: 20,
		rest_min: null,
		origin: null,
		ingredients: [
			[500, 'g', ['Kirschtomaten', 'cherry tomatoes'], null, null],
			[400, 'g', ['Spaghetti', 'spaghetti'], null, null],
			[3, 'clove', ['Knoblauch', 'garlic'], null, null],
			[5, 'tbsp', ['Olivenöl', 'olive oil'], null, null],
			[1, 'bunch', ['Basilikum', 'basil'], null, null]
		],
		steps: [
			['Tomaten mit Knoblauch und Öl bei 200 °C 20 Minuten rösten.', 'Roast the tomatoes with the garlic and oil at 200 °C for 20 minutes.'],
			['Inzwischen die Spaghetti bissfest kochen.', 'Meanwhile cook the spaghetti until al dente.'],
			['Alles mischen und mit Basilikum servieren.', 'Mix everything and serve with basil.']
		]
	},
	{
		title: ['Apfelkuchen vom Blech', 'Apple tray bake'],
		description: ['Reicht für das ganze Fest.', 'Enough for the whole party.'],
		course: 'gebaeck',
		tags: ['Kuchen', 'Obst', 'vegetarisch'],
		servings_qty: 20,
		servings_unit: ['Stück', 'pieces'],
		prep_min: 30,
		cook_min: 40,
		rest_min: null,
		origin: 'Oma Hilde',
		ingredients: [
			[1.5, 'kg', ['Äpfel', 'apples'], null, null],
			[400, 'g', ['Mehl', 'flour'], null, null],
			[1, 'packet', ['Backpulver', 'baking powder'], null, null],
			[250, 'g', ['Butter', 'butter'], ['weich', 'soft'], null],
			[200, 'g', ['Zucker', 'sugar'], null, null],
			[4, 'piece', ['Eier', 'eggs'], null, null]
		],
		steps: [
			['Butter, Zucker und Eier schaumig rühren, Mehl und Backpulver unterheben.', 'Cream the butter, sugar and eggs, then fold in the flour and baking powder.'],
			['Teig auf ein Blech streichen und mit Apfelspalten belegen.', 'Spread the batter on a tray and cover with apple wedges.'],
			['Bei 180 °C 40 Minuten backen.', 'Bake at 180 °C for 40 minutes.']
		]
	},
	{
		title: ['Rotkohl mit Apfel', 'Red cabbage with apple'],
		description: ['Am nächsten Tag noch besser.', 'Even better the next day.'],
		course: 'beilage',
		tags: ['vegetarisch', 'Kohl', 'Weihnachten'],
		servings_qty: 6,
		servings_unit: ['Portionen', 'servings'],
		prep_min: 20,
		cook_min: 60,
		rest_min: null,
		origin: 'Oma Hilde',
		ingredients: [
			[1, 'head', ['Rotkohl', 'red cabbage'], null, null],
			[2, 'piece', ['Äpfel', 'apples'], null, null],
			[1, 'piece', ['Zwiebel', 'onion'], null, null],
			[200, 'ml', ['Rotwein', 'red wine'], null, null],
			[4, 'tbsp', ['Essig', 'vinegar'], null, null]
		],
		steps: [
			['Rotkohl fein hobeln.', 'Finely shred the cabbage.'],
			['Zwiebel und Äpfel würfeln und anschwitzen, Rotkohl zugeben.', 'Dice and soften the onion and apples, then add the cabbage.'],
			['Mit Wein und Essig 60 Minuten schmoren.', 'Braise with the wine and vinegar for 60 minutes.']
		]
	}
];
