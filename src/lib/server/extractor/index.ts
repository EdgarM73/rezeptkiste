import { config } from '../config.ts';
import { ClaudeExtractor } from './claude.ts';
import { GeminiExtractor } from './gemini.ts';
import { MockExtractor } from './mock.ts';
import { OpenAIExtractor } from './openai.ts';
import type { RecipeExtractor } from './types.ts';

const DEFAULT_MODEL: Record<string, string> = { claude: 'claude-opus-5-5', gemini: 'gemini-3.6-flash' };

let instance: RecipeExtractor | undefined;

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
	return { label, model, detail };
}

export function extractor(): RecipeExtractor {
	if (instance) return instance;
	switch (config.extractor) {
		case 'claude':
			instance = new ClaudeExtractor(config.extractorModel ?? DEFAULT_MODEL.claude, config.extractorEffort);
			break;
		case 'gemini':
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
	return instance;
}

export type { RecipeExtractor } from './types.ts';
