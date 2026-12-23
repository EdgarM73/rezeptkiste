/**
 * Einkaufsliste an eine To-do-Liste in Home Assistant senden (REST-API mit langlebigem Zugangstoken).
 * Adresse, Token und Entität setzt der Admin (HA_URL, HA_TOKEN, HA_TODO_ENTITY) – Home Assistant läuft meist
 * im Heimnetz, daher gilt hier wie bei Mealie die Sperrliste für interne Adressen nicht.
 *
 * Genutzt werden nur Kern-Endpunkte: GET /api/states/<entität> (Name, Fähigkeiten, Token prüfen),
 * POST /api/services/todo/get_items?return_response (offene Einträge, gegen Doppelte) und
 * POST /api/services/todo/add_item (je Zutat ein Eintrag).
 */
import type { IngredientList } from '#lib/ingredient-list.ts';
import { translate, type UiLang } from '#lib/i18n/index.ts';
import { config } from './config.ts';

/** TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM: die Liste kann Beschreibungen speichern */
const SET_DESCRIPTION = 64;
const TIMEOUT_MS = 15_000;

export type HaResult = { ok: true; text: string } | { ok: false; message: string };

class HaError extends Error {
	/** Token abgelehnt – dann nicht ohne Abgleich weitermachen */
	auth: boolean;
	constructor(message: string, auth = false) {
		super(message);
		this.auth = auth;
	}
}

export async function sendToHomeAssistant(list: IngredientList, lang: UiLang): Promise<HaResult> {
	const ha = config.homeAssistant;
	if (!ha) return { ok: false, message: translate(lang, 'shop.errTarget') };
	const host = new URL(ha.url).host;

	async function call(path: string, body?: unknown): Promise<Response> {
		let res: Response;
		try {
			res = await fetch(`${ha!.url}${path}`, {
				method: body === undefined ? 'GET' : 'POST',
				headers: { Authorization: `Bearer ${ha!.token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
				body: body === undefined ? undefined : JSON.stringify(body),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
		} catch {
			throw new HaError(translate(lang, 'shop.haUnreachable', host));
		}
		if (res.status === 401 || res.status === 403) throw new HaError(translate(lang, 'shop.haToken'), true);
		return res;
	}

	try {
		const stateRes = await call(`/api/states/${ha.entity}`);
		if (stateRes.status === 404) return { ok: false, message: translate(lang, 'shop.haEntity', ha.entity) };
		if (!stateRes.ok) return { ok: false, message: translate(lang, 'shop.haStatus', stateRes.status) };
		const state = (await stateRes.json().catch(() => null)) as { attributes?: { friendly_name?: string; supported_features?: number } } | null;
		const name = state?.attributes?.friendly_name || ha.entity;
		const withDescription = ((state?.attributes?.supported_features ?? 0) & SET_DESCRIPTION) !== 0;

		// Was schon offen auf der Liste steht, nicht noch einmal eintragen (z. B. beim zweiten Senden)
		const open = new Set<string>();
		try {
			const r = await call('/api/services/todo/get_items?return_response', { entity_id: ha.entity, status: 'needs_action' });
			if (r.ok) {
				const data = (await r.json()) as { service_response?: Record<string, { items?: { summary?: string }[] }> };
				for (const i of data.service_response?.[ha.entity]?.items ?? []) if (i.summary) open.add(i.summary.trim().toLowerCase());
			}
		} catch (err) {
			if (err instanceof HaError && err.auth) throw err;
			// sonst ohne Abgleich weiter – lieber doppelt als gar nicht
		}

		let added = 0;
		let skipped = 0;
		for (const item of list.items) {
			if (open.has(item.text.trim().toLowerCase())) {
				skipped++;
				continue;
			}
			const body: Record<string, string> = { entity_id: ha.entity, item: item.text };
			if (withDescription && item.recipes.length) body.description = item.recipes.join(', ');
			const r = await call('/api/services/todo/add_item', body);
			if (!r.ok) {
				const raw = await r.text().catch(() => '');
				let detail = raw;
				try {
					detail = (JSON.parse(raw) as { message?: string }).message ?? raw;
				} catch {
					// kein JSON – Text so lassen
				}
				detail = detail.slice(0, 200);
				return {
					ok: false,
					message: translate(lang, 'shop.haPartial', added, list.items.length, detail || `HTTP ${r.status}`)
				};
			}
			added++;
			open.add(item.text.trim().toLowerCase());
		}
		return { ok: true, text: translate(lang, 'shop.sentHa', added, skipped, name) };
	} catch (err) {
		if (err instanceof HaError) return { ok: false, message: err.message };
		throw err;
	}
}
