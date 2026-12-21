import { error, json } from '@sveltejs/kit';
import { appendChunk } from '#lib/server/backup.ts';
import type { RequestHandler } from './$types';

/** Ein Stück des Backups (roh, max. ~16 MB). SvelteKits CSRF-Schutz greift hier nicht – darum Origin selbst prüfen. */
export const POST: RequestHandler = async ({ request, url, locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	if (request.headers.get('origin') !== url.origin) error(403, 'Ungültige Herkunft');
	const offset = Number(url.searchParams.get('offset'));
	if (!Number.isInteger(offset) || offset < 0) error(400, 'offset fehlt');
	const chunk = Buffer.from(await request.arrayBuffer());
	if (chunk.length > 32 * 1024 * 1024) error(413, 'Stück zu groß');
	try {
		return json(appendChunk(url.searchParams.get('id'), offset, chunk));
	} catch (err) {
		error(400, err instanceof Error ? err.message : 'Upload fehlgeschlagen');
	}
};
