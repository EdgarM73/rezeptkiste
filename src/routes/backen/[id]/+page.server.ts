import { error, fail, redirect } from '@sveltejs/kit';
import { msg } from '#lib/i18n/messages.ts';
import { parseHM } from '#lib/bake.ts';
import { addBakePhoto, finishBake, getBake, nextPhase, removeBakePhoto, setBakeNote, setRemaining } from '#lib/server/bakes.ts';
import { savePhoto } from '#lib/server/photos.ts';
import type { Actions, PageServerLoad } from './$types';
import { requireFeature } from '#lib/server/features.ts';

// Fremde Backvorgänge gibt es für niemanden – auch nicht für Admins
function own(params: { id: string }, locals: App.Locals) {
	const bake = getBake(Number(params.id), locals.user!.id);
	if (!bake) error(404, msg(locals.uiLang, 'Backvorgang nicht gefunden'));
	return bake;
}

export const load: PageServerLoad = ({ params, locals }) => {
	requireFeature('backen');
	return { bake: own(params, locals) };
};

export const actions: Actions = {
	next: ({ params, locals }) => {
		const b = own(params, locals);
		if (b.status === 'running') nextPhase(b);
	},
	time: async ({ params, locals, request }) => {
		const b = own(params, locals);
		const seconds = parseHM(String((await request.formData()).get('rest') ?? ''));
		if (seconds === null) return fail(400, { timeError: 'Bitte als Stunden:Minuten angeben, z. B. 1:30.' });
		if (b.status === 'running') setRemaining(b, seconds);
		return { timeOk: true };
	},
	photo: async ({ params, locals, request }) => {
		const b = own(params, locals);
		// Kamera- und Galerie-Feld heißen beide "photo"; das leere wird mitgeschickt
		const file = (await request.formData()).getAll('photo').find((f) => f instanceof File && f.size > 0);
		if (!(file instanceof File)) return fail(400, { photoError: 'Bitte ein Foto auswählen.' });
		try {
			const photo = await savePhoto(file, { kind: 'bake', uploadedBy: locals.user!.name });
			addBakePhoto(b.id, photo.id);
		} catch (err) {
			return fail(400, { photoError: err instanceof Error ? err.message : 'Upload fehlgeschlagen.' });
		}
	},
	removePhoto: async ({ params, locals, request }) => {
		const b = own(params, locals);
		removeBakePhoto(b.id, Number((await request.formData()).get('id')));
	},
	note: async ({ params, locals, request }) => {
		const b = own(params, locals);
		const note = String((await request.formData()).get('note') ?? '').trim().slice(0, 2000);
		setBakeNote(b.id, note || null);
		return { noteOk: true };
	},
	finish: async ({ params, locals, request }) => {
		const b = own(params, locals);
		const keep = (await request.formData()).get('keep') === '1';
		finishBake(b.id, keep);
		redirect(303, keep ? `/backen/${b.id}` : b.recipe_id ? `/rezept/${b.recipe_id}` : '/');
	}
};
