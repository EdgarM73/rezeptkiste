import fs from 'node:fs';
import { Readable } from 'node:stream';
import { error } from '@sveltejs/kit';
import { getPhoto, photoPath } from '#lib/server/photos.ts';
import { isPublicPhoto } from '#lib/server/public.ts';
import type { RequestHandler } from './$types';

/** Öffentliche Fotos: nur verkleinerte Fassungen, nie das Original (Metadaten). */
const SIZES = ['thumb', 'view'] as const;

export const GET: RequestHandler = ({ params }) => {
	const size = params.size as (typeof SIZES)[number];
	if (!SIZES.includes(size)) error(404);
	const id = Number(params.id);
	if (!isPublicPhoto(id)) error(404);
	const photo = getPhoto(id);
	if (!photo) error(404);
	const { file, mime } = photoPath(photo, size);
	if (!fs.existsSync(file)) error(404);
	return new Response(Readable.toWeb(fs.createReadStream(file)) as ReadableStream, {
		headers: {
			'Content-Type': mime,
			'Content-Length': String(fs.statSync(file).size),
			'Cache-Control': 'public, max-age=3600'
		}
	});
};
