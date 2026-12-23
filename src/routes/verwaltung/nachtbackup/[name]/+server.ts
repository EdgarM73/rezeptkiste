import { error } from '@sveltejs/kit';
import { requireFeature } from '#lib/server/features.ts';
import { nightlyStream } from '#lib/server/nightly.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (locals.user?.role !== 'admin') error(403);
	requireFeature('nachtbackup');
	const out = await nightlyStream(params.name);
	if (!out) error(404, 'Nicht gefunden');
	console.log(`Nächtliches Backup ${params.name} heruntergeladen von ${locals.user.name}`);
	return new Response(out.stream, {
		headers: {
			'Content-Type': 'application/x-tar',
			'Content-Disposition': `attachment; filename="${out.name}"`,
			'Cache-Control': 'no-store'
		}
	});
};
