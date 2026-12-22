import { error, fail } from '@sveltejs/kit';
import { publicEnabled, publicPhotoMode } from '#lib/server/public.ts';
import { proxyWithoutAddressHeader } from '#lib/server/session.ts';
import { featureEnabled } from '#lib/server/features.ts';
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
import { aboutInstallation } from '#lib/server/about.ts';
import { backupStats } from '#lib/server/backup.ts';
import {
	classifyRunning,
	enqueueClassify,
	enqueueMealieImport,
	enqueueTranslateAll,
	lastClassifyError,
	lastMealieRun,
	lastTranslateAllError,
	mealieRunning,
	translateAllRunning
} from '#lib/server/jobs.ts';
import { langLabel } from '#lib/languages.ts';
import { config } from '#lib/server/config.ts';
import { oidcLabel, oidcOnly } from '#lib/server/oidc.ts';
import { countToClassify, recipesToTranslate } from '#lib/server/recipes.ts';
import type { Actions, PageServerLoad } from './$types';

// Zugriff nur für Admins – zusätzlich in hooks.server.ts abgesichert
export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	return {
		me: locals.user.id,
		shared: sharedLoginEnabled(),
		/** gemeinsames Passwort überhaupt festgelegt? */
		sharedSet: !!config.appPassword,
		/** OIDC_ONLY: Anbieter-Name, sonst null */
		oidcOnly: oidcOnly() ? oidcLabel() : null,
		oidcAutoCreate: !!config.oidc?.autoCreate,
		/** Proxy-Header gesehen, aber ADDRESS_HEADER fehlt (Login-Sperre gilt dann für alle gemeinsam) */
		proxyHint: proxyWithoutAddressHeader(),
		/** PUBLIC_RECIPES: Fotomodus der öffentlichen Seite, sonst null */
		publicPage: publicEnabled() ? publicPhotoMode() : null,
		backup: backupStats(),
		accounts: listAccounts(),
		invites: listInvites().map((i) => ({ ...i, status: inviteStatus(i) })),
		toClassify: countToClassify(),
		languages: config.recipeLanguages.map(langLabel),
		toTranslate: recipesToTranslate().length,
		translating: translateAllRunning(),
		translateError: lastTranslateAllError(),
		classifying: classifyRunning(),
		classifyError: lastClassifyError(),
		about: await aboutInstallation(),
		mealieFeature: featureEnabled('mealie'),
		mealie: config.mealie
			? { host: new URL(config.mealie.url).host, running: mealieRunning(), last: lastMealieRun() }
			: null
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
	translate: async ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		enqueueTranslateAll();
		return { translateStarted: true };
	},
	classify: async ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		enqueueClassify();
		return { classifyStarted: true };
	},
	mealie: ({ locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		if (!config.mealie) return fail(400, { error: 'Mealie ist nicht eingerichtet.' });
		enqueueMealieImport(locals.user.name);
		return { mealieStarted: true };
	},
	shared: async ({ request, locals }) => {
		if (locals.user?.role !== 'admin') error(403);
		if (oidcOnly()) return fail(400, { error: 'Bei OIDC_ONLY gibt es kein gemeinsames Passwort.' });
		setSetting('shared_login', (await request.formData()).get('on') === '1' ? 'on' : 'off');
	}
};
