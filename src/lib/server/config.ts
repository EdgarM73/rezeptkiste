import path from 'node:path';
import { parseLanguages } from '#lib/languages.ts';
import { DEFAULT_UI_LANG, isUiLang } from '#lib/i18n/index.ts';
import { setting as s } from './settings.ts';
import { featureEnabled } from './features.ts';

function env(name: string, fallback?: string): string {
	const v = process.env[name];
	if (v === undefined || v === '') {
		if (fallback !== undefined) return fallback;
		throw new Error(`Umgebungsvariable ${name} fehlt`);
	}
	return v;
}

const dataDir = path.resolve(env('DATA_DIR', './data'));

const on = (v: string | undefined) => v === '1' || v === 'true';

/**
 * Feste Werte (Pfade, SESSION_SECRET) kommen nur aus der Umgebung. Alles andere lässt sich in der
 * Verwaltung unter „Einstellungen“ ändern – dort gespeicherte Werte gehen vor (siehe settings.ts).
 * Darum sind das Getter: Änderungen wirken ohne Neustart.
 */
export const config = {
	dataDir,
	dbPath: path.join(dataDir, 'rezeptkiste.db'),
	photoDir: path.join(dataDir, 'photos'),
	/** Gemeinsames Familien-Passwort: Klartext aus der Umgebung oder scrypt-Hash aus der Verwaltung; null = keins */
	get appPassword() {
		return s('APP_PASSWORD') ?? null;
	},
	get sessionSecret() {
		return env('SESSION_SECRET');
	},
	get sessionDays() {
		const n = Number(s('SESSION_DAYS'));
		return Number.isFinite(n) && n >= 1 ? Math.min(n, 3650) : 180;
	},
	get extractor() {
		return s('EXTRACTOR') ?? 'gemini';
	},
	/** leer = Standardmodell des jeweiligen Anbieters */
	get extractorModel() {
		return s('EXTRACTOR_MODEL');
	},
	get geminiApiKey() {
		return s('GEMINI_API_KEY') ?? null;
	},
	get anthropicApiKey() {
		return s('ANTHROPIC_API_KEY') ?? null;
	},
	get geminiFallback() {
		return (s('GEMINI_FALLBACK_MODEL') ?? 'gemini-3.5-flash,gemini-3.5-flash-lite')
			.split(',')
			.map((x) => x.trim())
			.filter((x) => x && x !== '-');
	},
	get extractorEffort() {
		const e = s('EXTRACTOR_EFFORT');
		return (['low', 'medium', 'high', 'xhigh', 'max'].includes(e ?? '') ? e : 'high') as 'low' | 'medium' | 'high' | 'xhigh' | 'max';
	},
	/** OpenAI-kompatible API: OpenAI, Azure OpenAI (…/openai/v1) oder lokal, z. B. Ollama (http://host:11434/v1) */
	get openaiBaseUrl() {
		return s('OPENAI_BASE_URL') ?? 'https://api.openai.com/v1';
	},
	/** bei lokalen Modellen meist nicht nötig */
	get openaiApiKey() {
		return s('OPENAI_API_KEY');
	},
	/** Ausweich-KI (OpenAI-kompatibel, z. B. lokales Ollama), wenn der gewählte Anbieter ausfällt; null = keine */
	get fallbackAi() {
		const url = s('FALLBACK_BASE_URL');
		const model = s('FALLBACK_MODEL');
		if (!url || !model) return null;
		const min = Number(s('FALLBACK_TIMEOUT_MIN'));
		return {
			url,
			model,
			apiKey: s('FALLBACK_API_KEY'),
			timeoutMs: (Number.isFinite(min) && min >= 1 ? Math.min(min, 120) : 15) * 60_000
		};
	},
	/** Rezepte aus einer Mealie-Instanz übernehmen (Verwaltung); null = aus */
	get mealie() {
		if (!featureEnabled('mealie')) return null;
		const url = s('MEALIE_URL');
		const token = s('MEALIE_TOKEN');
		return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
	},
	/** Einkaufsliste an eine To-do-Liste in Home Assistant senden; null = aus oder nicht vollständig eingerichtet */
	get homeAssistant() {
		if (!featureEnabled('einkaufsliste')) return null;
		const url = s('HA_URL');
		const token = s('HA_TOKEN');
		const entity = s('HA_TODO_ENTITY');
		if (!url || !token || !entity || !/^todo\.[a-z0-9_]+$/.test(entity)) return null;
		return { url: url.replace(/\/+$/, ''), token, entity };
	},
	/** Anmeldung über einen OpenID-Connect-Anbieter (z. B. PocketID); null = aus */
	get oidc() {
		if (!featureEnabled('pocketid')) return null;
		const issuer = s('OIDC_ISSUER');
		const clientId = s('OIDC_CLIENT_ID');
		if (!issuer || !clientId) return null;
		return {
			issuer: issuer.replace(/\/+$/, ''),
			clientId,
			/** leer = öffentlicher Client (nur PKCE) */
			clientSecret: s('OIDC_CLIENT_SECRET') ?? '',
			label: s('OIDC_LABEL') ?? 'PocketID',
			scopes: s('OIDC_SCOPES') ?? 'openid profile email',
			/** Unbekannte Anbieter-Konten beim ersten Login anlegen? Sonst nur vorher verknüpfte Konten. */
			autoCreate: on(s('OIDC_AUTO_CREATE')),
			/** Nur noch über den Anbieter anmelden: kein Passwort-Login, Anmeldeseite wird übersprungen */
			only: on(s('OIDC_ONLY'))
		};
	},
	/** Sprachen, in denen Rezepte vorliegen sollen (Original + Übersetzungen); die erste ist der Standard. */
	get recipeLanguages() {
		return parseLanguages(s('RECIPE_LANGUAGES'));
	},
	/** Sprache der Oberfläche für alle, die keine gewählt haben, und vor der Anmeldung */
	get uiLanguage() {
		const v = s('UI_LANGUAGE');
		return isUiLang(v) ? v : DEFAULT_UI_LANG;
	},
	/** Alle Rezepte ohne Anmeldung lesbar unter /oeffentlich; null = aus.
	 *  photos: none = nur Text, dish = Fotos vom fertigen Gericht, all = auch Fotos der Vorlagen */
	get publicRecipes() {
		if (!on(s('PUBLIC_RECIPES'))) return null;
		const p = s('PUBLIC_PHOTOS');
		return { photos: (p === 'alle' ? 'all' : on(p) ? 'dish' : 'none') as 'none' | 'dish' | 'all' };
	}
};
