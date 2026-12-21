import path from 'node:path';

function env(name: string, fallback?: string): string {
	const v = process.env[name];
	if (v === undefined || v === '') {
		if (fallback !== undefined) return fallback;
		throw new Error(`Umgebungsvariable ${name} fehlt`);
	}
	return v;
}

const dataDir = path.resolve(env('DATA_DIR', './data'));

export const config = {
	dataDir,
	dbPath: path.join(dataDir, 'rezeptkiste.db'),
	photoDir: path.join(dataDir, 'photos'),
	get appPassword() {
		return env('APP_PASSWORD');
	},
	get sessionSecret() {
		return env('SESSION_SECRET');
	},
	sessionDays: Number(env('SESSION_DAYS', '180')),
	extractor: env('EXTRACTOR', 'gemini'),
	/** leer = Standardmodell des jeweiligen Anbieters */
	extractorModel: process.env.EXTRACTOR_MODEL || undefined,
	get geminiApiKey() {
		return env('GEMINI_API_KEY');
	},
	geminiFallback: env('GEMINI_FALLBACK_MODEL', 'gemini-3.5-flash,gemini-3.5-flash-lite')
		.split(',')
		.map((s) => s.trim())
		.filter((s) => s && s !== '-'),
	/** OpenAI-kompatible API: OpenAI, Azure OpenAI (…/openai/v1) oder lokal, z. B. Ollama (http://host:11434/v1) */
	openaiBaseUrl: env('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
	/** bei lokalen Modellen meist nicht nötig */
	openaiApiKey: process.env.OPENAI_API_KEY || undefined,
	extractorEffort: env('EXTRACTOR_EFFORT', 'high') as 'low' | 'medium' | 'high' | 'xhigh' | 'max',
	/** Rezepte aus einer Mealie-Instanz übernehmen (Verwaltung); null = aus */
	mealie:
		process.env.MEALIE_URL && process.env.MEALIE_TOKEN
			? { url: process.env.MEALIE_URL.replace(/\/+$/, ''), token: process.env.MEALIE_TOKEN }
			: null,
	/** Anmeldung über einen OpenID-Connect-Anbieter (z. B. PocketID); null = aus */
	oidc:
		process.env.OIDC_ISSUER && process.env.OIDC_CLIENT_ID
			? {
					issuer: process.env.OIDC_ISSUER.replace(/\/+$/, ''),
					clientId: process.env.OIDC_CLIENT_ID,
					/** leer = öffentlicher Client (nur PKCE) */
					clientSecret: process.env.OIDC_CLIENT_SECRET || '',
					label: process.env.OIDC_LABEL || 'PocketID',
					scopes: process.env.OIDC_SCOPES || 'openid profile email',
					/** Unbekannte Anbieter-Konten beim ersten Login anlegen? Sonst nur vorher verknüpfte Konten. */
					autoCreate: process.env.OIDC_AUTO_CREATE === '1' || process.env.OIDC_AUTO_CREATE === 'true',
					/** Nur noch über den Anbieter anmelden: kein Passwort-Login, Anmeldeseite wird übersprungen */
					only: process.env.OIDC_ONLY === '1' || process.env.OIDC_ONLY === 'true'
				}
			: null,
	/** Alle Rezepte ohne Anmeldung lesbar unter /oeffentlich; null = aus.
	 *  photos: none = nur Text, dish = Fotos vom fertigen Gericht, all = auch Fotos der Vorlagen */
	publicRecipes: ['1', 'true'].includes(process.env.PUBLIC_RECIPES ?? '')
		? {
				photos: (process.env.PUBLIC_PHOTOS === 'alle'
					? 'all'
					: ['1', 'true'].includes(process.env.PUBLIC_PHOTOS ?? '')
						? 'dish'
						: 'none') as 'none' | 'dish' | 'all'
			}
		: null
};
