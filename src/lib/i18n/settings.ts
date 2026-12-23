/**
 * Englische Texte für die Einstellungen (settings-schema.ts ist deutsch und bleibt die Quelle).
 * Fehlt hier etwas, erscheint der deutsche Text.
 */
import { SETTING_SECTIONS, type SettingSection } from '../settings-schema.ts';
import type { UiLang } from './index.ts';

interface FieldEn {
	label?: string;
	help?: string;
	link?: string;
	placeholder?: string;
	options?: Record<string, string>;
}

const SECTIONS_EN: Record<string, { title: string; intro: string }> = {
	funktionen: {
		title: 'Features',
		intro:
			'Turn on what you want to use. Features that are off disappear from menus and buttons, and their settings are hidden. Saved data is kept.'
	},
	erkennung: {
		title: 'Recipe recognition',
		intro:
			'An AI reads photos, PDFs and web pages and turns them into recipes with ingredients and steps. This needs an API key from a provider. Without a key you can still create and edit recipes by hand.'
	},
	sprachen: {
		title: 'Languages',
		intro:
			'Which languages the recipes should be available in. The original is always kept; for every further language the AI translates in the background – after recognition and after every change. That costs one request per recipe and language. If older recipes are missing a translation, you can add it on this page with one click. Each person chooses under “My profile” which language they see recipes in.'
	},
	anmeldung: {
		title: 'Sign-in',
		intro:
			'Ideally everyone has their own account – you send invitations under “Invite someone”. To start with, the family can also use a shared password: you sign in with your name until you set your own password.'
	},
	pocketid: {
		title: 'Sign-in via PocketID',
		intro:
			'Instead of a password, everyone can sign in via an OpenID Connect provider such as PocketID (e.g. with a passkey). Create a client there and enter the callback address below. Then each person links their account under “My profile”.'
	},
	oeffentlich: {
		title: 'Public recipe page',
		intro:
			'If you like, all finished recipes can be read without signing in at /oeffentlich – as a simple page for sharing and printing, without editing and without family members’ names. Search engines stay out, but anyone who knows the link can read everything.'
	},
	mealie: {
		title: 'Recipes from Mealie',
		intro:
			'If you already have recipes in Mealie, you can import them in Admin with one click. This needs the address and an API token (in Mealie under Profile → API Tokens). Mealie stays unchanged.'
	},
	nachtbackup: {
		title: 'Nightly backup',
		intro:
			'Once a day the app backs up the database and new photos on the server. Missed runs are caught up. You can download the copies under “Data & backup”.'
	}
};

const FIELDS_EN: Record<string, FieldEn> = {
	EXTRACTOR: {
		label: 'Provider',
		options: { openai: 'OpenAI-compatible (OpenAI, Azure, Ollama …)', mock: 'Demo (no AI, returns sample recipes)' }
	},
	GEMINI_API_KEY: {
		label: 'Gemini API key',
		help: 'Free: sign in to Google AI Studio with a Google account, accept the terms and choose “Create API key”. The free tier needs no credit card and has a daily quota that is usually enough for a family.',
		link: 'Create a free Gemini API key'
	},
	ANTHROPIC_API_KEY: { label: 'Anthropic API key', help: 'From the Claude Console under “API Keys”.' },
	OPENAI_BASE_URL: { label: 'API address', help: 'Empty = OpenAI. Azure OpenAI: …/openai/v1, Ollama: http://host:11434/v1.' },
	OPENAI_API_KEY: { label: 'API key', help: 'Usually not needed for local models (e.g. Ollama).' },
	EXTRACTOR_MODEL: {
		label: 'Model',
		placeholder: 'empty = default model',
		help: 'Only change this if you want a specific model. Required for “OpenAI-compatible” (for Azure the deployment name).'
	},
	GEMINI_FALLBACK_MODEL: { label: 'Fallback models', help: 'Tried in order when the main model is overloaded or out of quota. “-” = none.' },
	EXTRACTOR_EFFORT: { label: 'Thoroughness' },
	FALLBACK_BASE_URL: {
		label: 'Backup AI: API address',
		help: 'A second, OpenAI-compatible AI (e.g. Ollama on your own network). It only steps in when the provider above is out of quota, overloaded or unreachable – it then receives the photos or texts. Empty = none.'
	},
	FALLBACK_MODEL: { label: 'Backup AI: model', help: 'Must understand images if it should recognize photos too.' },
	FALLBACK_API_KEY: { label: 'Backup AI: API key', help: 'Usually not needed for local models.' },
	FALLBACK_TIMEOUT_MIN: {
		label: 'Backup AI: wait at most (minutes)',
		help: 'Without a graphics card a photo often takes several minutes. Other recognitions wait that long too. At most 120.'
	},
	FALLBACK_BATCH: {
		label: 'Backup AI: also for runs over many recipes',
		help: 'Applies to “Translate recipes” and re-categorizing. Only useful with a fast model: all other recognitions wait until the run is finished.'
	},
	RECIPE_LANGUAGES: {
		label: 'Recipe languages',
		help: 'The first selected language (in the order of the list) applies to everyone who hasn’t chosen yet, and to the public page.'
	},
	UI_LANGUAGE: {
		label: 'Interface language',
		help: 'For the sign-in page, the public page and everyone who hasn’t chosen under “My profile”. Costs nothing – menus and buttons are translated in advance.'
	},
	APP_PASSWORD: { label: 'Shared family password', help: 'Leave empty if everyone should sign in with their own account only.' },
	SESSION_DAYS: { label: 'Stay signed in (days)' },
	OIDC_ISSUER: { label: 'Provider address' },
	OIDC_CLIENT_ID: { label: 'Client ID' },
	OIDC_CLIENT_SECRET: { label: 'Client secret', help: 'Empty for a public client (PKCE only).' },
	OIDC_LABEL: { label: 'Button label' },
	OIDC_AUTO_CREATE: {
		label: 'Create new accounts automatically',
		help: 'Anyone allowed to sign in at the provider gets an account here the first time. Otherwise only accounts linked beforehand.'
	},
	OIDC_ONLY: {
		label: 'Sign in via the provider only',
		help: 'The sign-in page is skipped; passwords, the shared password and invitations are off. Only works if your own account is already linked.'
	},
	FEATURE_BACKEN: { label: 'Bread baking', help: 'Bakes with phases and alarms, a baking log with photos.' },
	FEATURE_RESTE: { label: 'Leftovers', help: 'Find recipes that match the ingredients you still have.' },
	FEATURE_WUERFELN: { label: 'Roll the dice', help: 'Get random recipe suggestions on the home page.' },
	PUBLIC_RECIPES: { label: 'Public recipe page', help: 'Finished recipes can be read without signing in at /oeffentlich.' },
	FEATURE_POCKETID: { label: 'Sign-in via PocketID', help: 'Sign in via an OpenID Connect provider, e.g. with a passkey.' },
	FEATURE_MEALIE: { label: 'Import recipes from Mealie', help: 'Import recipes from an existing Mealie installation.' },
	FEATURE_WOCHENPLAN: { label: 'Meal plan', help: 'Plan recipes for the week, with ingredients per day.' },
	FEATURE_EINKAUFSLISTE: { label: 'Shopping list', help: 'Save ingredients from the meal plan as a shopping list, share them or send them to other apps.' },
	FEATURE_JSON: { label: 'Recipes as JSON file', help: 'Import and export recipes in a fixed format, with a template. You find it under “Data & backup”.' },
	FEATURE_NACHTBACKUP: {
		label: 'Nightly backup in the app',
		help: 'The app backs itself up every night. Not needed if the “backup” container from the Compose file is running.'
	},
	BACKUP_TIME: { label: 'Time', help: 'In the server’s time zone, usually UTC in the container (TZ variable).' },
	BACKUP_KEEP_DAYS: { label: 'Keep (days)', help: 'Older database copies are deleted, photos stay.' },
	PUBLIC_PHOTOS: {
		label: 'Show photos',
		options: { '': 'No photos', '1': 'Photos of the finished dish', alle: 'All photos, including those of the originals' }
	},
	MEALIE_URL: { label: 'Mealie address' },
	MEALIE_TOKEN: { label: 'API token' }
};

/** Die Einstellungs-Abschnitte in der Sprache der Oberfläche – Schlüssel, Typen und Werte bleiben gleich. */
export function settingSections(lang: UiLang): SettingSection[] {
	if (lang === 'de') return SETTING_SECTIONS;
	return SETTING_SECTIONS.map((s) => ({
		...s,
		...SECTIONS_EN[s.id],
		fields: s.fields.map((f) => {
			const en = FIELDS_EN[f.key];
			if (!en) return f;
			return {
				...f,
				label: en.label ?? f.label,
				help: en.help ?? f.help,
				placeholder: en.placeholder ?? f.placeholder,
				link: f.link && en.link ? { ...f.link, label: en.link } : f.link,
				options: f.options?.map((o) => ({ ...o, label: en.options?.[o.value] ?? o.label }))
			};
		})
	}));
}
