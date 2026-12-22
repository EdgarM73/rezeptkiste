import { translator } from '#lib/i18n/index.ts';
import { fail } from '@sveltejs/kit';
import { createInvite, findAccount, hasOwnLogin, INVITE_DAYS, inviteStatus, listAccounts, listInvites, revokeInvite } from '#lib/server/accounts.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	const me = locals.user!;
	return {
		days: INVITE_DAYS,
		// Namen aus der Zeit mit gemeinsamem Passwort, die noch kein Konto haben
		legacyNames: listAccounts()
			.filter((a) => !a.has_password && !a.disabled && (me.role === 'admin' || a.role !== 'admin'))
			.map((a) => a.name),
		invites: listInvites({ createdBy: me.id })
			.filter((i) => i.kind === 'invite')
			.map((i) => ({ ...i, status: inviteStatus(i) }))
	};
};

export const actions: Actions = {
	create: async ({ request, locals, url }) => {
		const me = locals.user!;
		const name = String((await request.formData()).get('name') ?? '').trim().slice(0, 40);
		let personId: number | null = null;
		if (name) {
			const existing = findAccount(name);
			// Eigener Zugang (Passwort oder PocketID): nicht übernehmbar – Reset-Links gibt es nur in der Verwaltung
			if (existing && hasOwnLogin(existing)) return fail(400, { name, error: translator(locals.uiLang)('invite.hasAccount', existing.name) });
			if (existing?.disabled) return fail(400, { name, error: translator(locals.uiLang)('invite.blocked', existing.name) });
			// Admin-Konten ohne eigenen Zugang vergibt nur ein Admin (Verwaltung)
			if (existing?.role === 'admin' && me.role !== 'admin') return fail(400, { name, error: translator(locals.uiLang)('invite.adminOnly', existing.name) });
			// alter Name ohne Konto: Einladung daran knüpfen, damit „Erfasst von“ erhalten bleibt
			personId = existing?.id ?? null;
		}
		const { code } = createInvite({ kind: 'invite', createdBy: me.id, name: name || null, personId });
		return {
			created: { code, url: `${url.origin}/einladung/${code}`, name: name || null, linked: personId !== null }
		};
	},
	revoke: async ({ request, locals }) => {
		const id = Number((await request.formData()).get('id'));
		revokeInvite(id, locals.user!);
	}
};
