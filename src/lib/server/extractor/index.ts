import { config } from '../config.ts';
import { ClaudeExtractor } from './claude.ts';
import { GeminiExtractor } from './gemini.ts';
import { MockExtractor } from './mock.ts';
import type { RecipeExtractor } from './types.ts';

let instance: RecipeExtractor | undefined;
let built = '';

/** Erkennung nach den aktuellen Einstellungen; nach einer Änderung in der Verwaltung neu aufgebaut. */
export function extractor(): RecipeExtractor {
	const sig = JSON.stringify([config.extractor, config.extractorModel, config.extractorEffort, config.geminiApiKey, config.anthropicApiKey, config.geminiFallback]);
	if (instance && sig === built) return instance;
	instance = undefined;
	switch (config.extractor) {
		case 'claude':
			if (!config.anthropicApiKey) throw new Error('Kein Anthropic-API-Key – in der Verwaltung unter „Einstellungen“ eintragen.');
			instance = new ClaudeExtractor(config.anthropicApiKey, config.extractorModel ?? 'claude-opus-5-5', config.extractorEffort);
			break;
		case 'gemini':
			if (!config.geminiApiKey) throw new Error('Kein Gemini-API-Key – in der Verwaltung unter „Einstellungen“ eintragen.');
			instance = new GeminiExtractor(
				config.geminiApiKey,
				config.extractorModel ?? 'gemini-3.6-flash',
				config.geminiFallback
			);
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
