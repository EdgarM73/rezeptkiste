import { error, json } from '@sveltejs/kit';
import { BackupError, restoreUpload } from '#lib/server/backup.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, url, locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	if (request.headers.get('origin') !== url.origin) error(403, 'Ungültige Herkunft');
	const body = (await request.json().catch(() => ({}))) as { id?: string; confirm?: string };
	// Bestätigungswort je nach Sprache der Oberfläche
	if (body.confirm !== 'EINSPIELEN' && body.confirm !== 'RESTORE') return json({ error: 'Bitte zur Bestätigung EINSPIELEN eintippen.' }, { status: 400 });
	try {
		console.log(`Backup wird eingespielt von ${locals.user.name}`);
		return json({ ok: true, ...(await restoreUpload(String(body.id ?? ''))) });
	} catch (err) {
		if (err instanceof BackupError) return json({ error: err.message }, { status: 400 });
		console.error('Backup einspielen:', err);
		return json({ error: 'Einspielen fehlgeschlagen (siehe Log).' }, { status: 500 });
	}
};
