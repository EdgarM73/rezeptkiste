import { error, fail } from '@sveltejs/kit';
import {
	createInvite,
	getAccount,
	hasOwnLogin,
	INVITE_DAYS,
	inviteStatus,
	listAccounts,
	listInvites,
	RESET_DAYS,
	revokeInvite,
	setDisabled,
	setRole,
	setSetting,
	sharedLoginEnabled
} from '#lib/server/accounts.ts';
import { config } from '#lib/server/config.ts';
import { oidcLabel, oidcOnly } from '#lib/server/oidc.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	return {
		me: locals.user.id,
		shared: sharedLoginEnabled(),
		/** gemeinsames Passwort überhaupt festgelegt? */
		sharedSet: !!config.appPassword,
		/** OIDC_ONLY: Anbieter-Name, sonst null */
		oidcOnly: oidcOnly() ? oidcLabel() : null,
		oidcAutoCreate: !!config.oidc?.autoCreate,
		accounts: listAccounts(),
		invites: listInvites().map((i) => ({ ...i, status: inviteStatus(i) }))
	};
};

async function personFrom(request: Request) {
	const id = Number((await request.formData()).get('id'));
	const a = getAccount(id);
	if (!a) error(404, 'Person nicht gefunden');
	return a;
}

export const actions: Actions = {
	role: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		const a = await personFrom(request);
		const err = setRole(a.id, a.role === 'admin' ? 'member' : 'admin');
		if (err) return fail(400, { error: err });
	},
	disable: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		const a = await personFrom(request);
		if (a.id === locals.user.id) return fail(400, { error: 'Du kannst dich nicht selbst sperren.' });
		const err = setDisabled(a.id, !a.disabled);
		if (err) return fail(400, { error: err });
	},
	/** Mit eigenem Zugang (Passwort oder PocketID): Reset-Code. Ohne (alter Name): Einladung, die an den Namen geknüpft ist. */
	code: async ({ request, locals, url }) => {
		if (locals.user?.role !== 'admin') error(403);
		if (oidcOnly()) return fail(400, { error: 'Einladungen und Reset-Links gibt es nur mit Passwort-Anmeldung.' });
		const a = await personFrom(request);
		if (a.disabled) return fail(400, { error: `${a.name} ist gesperrt.` });
		const kind = hasOwnLogin(a) ? 'reset' : 'invite';
		const { code } = createInvite({ kind, createdBy: locals.user.id, personId: a.id, name: a.name });
		return { created: { code, url: `${url.origin}/einladung/${code}`, name: a.name, kind, days: kind === 'reset' ? RESET_DAYS : INVITE_DAYS } };
	},
	revoke: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		revokeInvite(Number((await request.formData()).get('id')), locals.user);
	},
	shared: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		if (oidcOnly()) return fail(400, { error: 'Bei OIDC_ONLY gibt es kein gemeinsames Passwort.' });
		setSetting('shared_login', (await request.formData()).get('on') === '1' ? 'on' : 'off');
	}
};
