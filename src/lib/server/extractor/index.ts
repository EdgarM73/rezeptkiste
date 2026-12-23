import { config } from '../config.ts';
import { ClaudeExtractor } from './claude.ts';
import { FallbackExtractor } from './fallback.ts';
import { GeminiExtractor } from './gemini.ts';
import { MockExtractor } from './mock.ts';
import { OpenAIExtractor } from './openai.ts';
import type { RecipeExtractor } from './types.ts';

const DEFAULT_MODEL: Record<string, string> = { claude: 'claude-opus-5-5', gemini: 'gemini-3.6-flash' };

let instance: RecipeExtractor | undefined;
let built = '';
let withBackup: RecipeExtractor | undefined;
let builtBackup = '';

/** Anbieter und Modell für „Über diese Installation“ – ohne Schlüssel. */
export function extractorInfo() {
	const provider = config.extractor;
	const label = { claude: 'Claude', gemini: 'Gemini', openai: 'OpenAI-kompatibel', mock: 'Beispiel (ohne KI)' }[provider] ?? provider;
	const model = provider === 'mock' ? null : (config.extractorModel ?? DEFAULT_MODEL[provider] ?? null);
	let detail: string | null = null;
	if (provider === 'gemini' && config.geminiFallback.length) detail = `Ausweichmodelle: ${config.geminiFallback.join(', ')}`;
	if (provider === 'openai') {
		try {
			detail = `über ${new URL(config.openaiBaseUrl).host}`;
		} catch {
			detail = null;
		}
	}
	const backup = provider === 'mock' ? null : config.fallbackAi;
	return { label, model, detail, backup: backup?.model ?? null };
}

/**
 * Erkennung nach den aktuellen Einstellungen, mit Ausweich-KI, falls eingerichtet. Für einzelne Rezepte –
 * Läufe über viele Rezepte nehmen batchExtractor().
 */
export function extractor(): RecipeExtractor {
	const main = mainExtractor();
	const b = config.fallbackAi;
	if (!b || config.extractor === 'mock') return main;
	const sig = built + JSON.stringify(b);
	if (!withBackup || sig !== builtBackup) {
		withBackup = new FallbackExtractor(
			main,
			new OpenAIExtractor(b.url, b.apiKey, b.model, b.timeoutMs, { url: 'FALLBACK_BASE_URL', key: 'FALLBACK_API_KEY', model: 'FALLBACK_MODEL' })
		);
		builtBackup = sig;
	}
	return withBackup;
}

/**
 * Für Läufe über viele Rezepte: nur mit FALLBACK_BATCH auch die Ausweich-KI, sonst blockiert ein
 * langsames Modell stundenlang alles andere.
 */
export function batchExtractor(): RecipeExtractor {
	return config.fallbackBatch ? extractor() : mainExtractor();
}

/** Nur der gewählte Anbieter; nach einer Änderung in der Verwaltung neu aufgebaut. */
function mainExtractor(): RecipeExtractor {
	const sig = JSON.stringify([config.extractor, config.extractorModel, config.extractorEffort, config.geminiApiKey, config.anthropicApiKey, config.geminiFallback, config.openaiBaseUrl, config.openaiApiKey]);
	if (instance && sig === built) return instance;
	instance = undefined;
	switch (config.extractor) {
		case 'claude':
			if (!config.anthropicApiKey) throw new Error('Kein Anthropic-API-Key – in der Verwaltung unter „Rezept-Erkennung“ eintragen.');
			instance = new ClaudeExtractor(config.anthropicApiKey, config.extractorModel ?? DEFAULT_MODEL.claude, config.extractorEffort);
			break;
		case 'gemini':
			if (!config.geminiApiKey) throw new Error('Kein Gemini-API-Key – in der Verwaltung unter „Rezept-Erkennung“ eintragen.');
			instance = new GeminiExtractor(
				config.geminiApiKey,
				config.extractorModel ?? DEFAULT_MODEL.gemini,
				config.geminiFallback
			);
			break;
		case 'openai':
			if (!config.extractorModel) {
				throw new Error('Für EXTRACTOR=openai bitte EXTRACTOR_MODEL setzen (Modell bzw. bei Azure der Deployment-Name).');
			}
			instance = new OpenAIExtractor(config.openaiBaseUrl, config.openaiApiKey, config.extractorModel);
			break;
		case 'mock':
			instance = new MockExtractor();
			break;
		default:
			throw new Error(`Unbekannter EXTRACTOR: ${config.extractor}`);
	}
	built = sig;
	return instance;
}

export type { RecipeExtractor } from './types.ts';
