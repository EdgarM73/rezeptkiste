import { error } from '@sveltejs/kit';
import { backupStream } from '#lib/server/backup.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	const { stream, name } = await backupStream();
	console.log(`Backup heruntergeladen von ${locals.user.name}`);
	return new Response(stream, {
		headers: {
			'Content-Type': 'application/x-tar',
			'Content-Disposition': `attachment; filename="${name}"`,
			'Cache-Control': 'no-store'
		}
	});
};
