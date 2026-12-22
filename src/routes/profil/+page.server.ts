import { isUiLang, translator } from '#lib/i18n/index.ts';
import { msg } from '#lib/i18n/messages.ts';
import { fail } from '@sveltejs/kit';
import {
	bumpSessions,
	getAccount,
	hasOwnLogin,
	MIN_PASSWORD,
	passwordProblem,
	renameAccount,
	setAppearance,
	setLanguage,
	setUiLanguage,
	setPassword,
	unlinkOidc,
	verifyPassword,
	type Account
} from '#lib/server/accounts.ts';
import { oidcLabel, oidcOnly } from '#lib/server/oidc.ts';
import { db } from '#lib/server/db.ts';
import { config } from '#lib/server/config.ts';
import { langLabel } from '#lib/languages.ts';
import { isColorMode, isTheme } from '#lib/themes.ts';
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	const me = getAccount(locals.user!.id)!;
	const { n } = db().prepare('SELECT COUNT(*) AS n FROM recipes WHERE created_by_id = ?').get(me.id) as { n: number };
	const status = url.searchParams.get('pocketid');
	return {
		name: me.name,
		role: me.role,
		hasPassword: !!me.password_hash,
		ownLogin: hasOwnLogin(me),
		oidc: oidcLabel(),
		oidcOnly: oidcOnly(),
		oidcLinked: !!me.oidc_sub,
		oidcStatus: status === 'ok' || status === 'vergeben' || status === 'fehler' ? status : null,
		created: me.created_at,
		recipeCount: n,
		minPassword: MIN_PASSWORD,
		languages: config.recipeLanguages.map((code) => ({ code, label: langLabel(code) })),
		uiDefault: config.uiLanguage
	};
};

export const actions: Actions = {
	appearance: async ({ request, locals }) => {
		const f = await request.formData();
		const theme = f.get('theme');
		const mode = f.get('mode');
		if (!isTheme(theme) || !isColorMode(mode)) return fail(400, { appearanceError: translator(locals.uiLang)('common.unknownChoice') });
		setAppearance(locals.user!.id, theme, mode);
		return { appearanceOk: true };
	},
	language: async ({ request, locals }) => {
		const f = await request.formData();
		const ui = String(f.get('ui') ?? '');
		if (ui !== '' && !isUiLang(ui)) return fail(400, { langError: translator(locals.uiLang)('common.unknownChoice') });
		// Rezeptsprache nur, wenn es mehrere gibt (sonst fehlt das Feld)
		if (f.has('lang')) {
			const v = String(f.get('lang') ?? '');
			if (v !== '' && !config.recipeLanguages.includes(v as never)) return fail(400, { langError: translator(locals.uiLang)('profile.langNotSet') });
			setLanguage(locals.user!.id, v || null);
		}
		setUiLanguage(locals.user!.id, isUiLang(ui) ? ui : null);
		return { langOk: true };
	},
	name: async ({ request, locals }) => {
		const name = String((await request.formData()).get('name') ?? '');
		const error = renameAccount(locals.user!.id, name);
		if (error) return fail(400, { nameError: msg(locals.uiLang, error) });
		return { nameOk: true };
	},
	password: async ({ request, locals, cookies, url }) => {
		const t = translator(locals.uiLang);
		if (oidcOnly()) return fail(400, { pwError: t('profile.passwordsOff') });
		const form = await request.formData();
		const me = getAccount(locals.user!.id)!;
		if (me.password_hash) {
			const ok = await verifyPassword(String(form.get('current') ?? ''), me.password_hash);
			if (!ok) return fail(400, { pwError: t('profile.currentWrong') });
		}
		const problem = passwordProblem(String(form.get('password') ?? ''), String(form.get('confirm') ?? ''));
		if (problem) return fail(400, { pwError: msg(locals.uiLang, problem) });
		const updated = await setPassword(me.id, String(form.get('password')));
		keepThisDevice(updated, cookies, url);
		return { pwOk: true, nowAdmin: updated.role === 'admin' && me.role !== 'admin' };
	},
	unlinkOidc: ({ locals }) => {
		if (oidcOnly()) return fail(400, { oidcError: translator(locals.uiLang)('profile.unlinkOnly') });
		const problem = unlinkOidc(locals.user!.id);
		if (problem) return fail(400, { oidcError: msg(locals.uiLang, problem) });
		return { oidcUnlinked: true };
	},
	others: ({ locals, cookies, url }) => {
		keepThisDevice(bumpSessions(locals.user!.id), cookies, url);
		return { othersOk: true };
	}
};

/** Nach dem Hochzählen der Sitzungs-Version bleibt nur dieses Gerät angemeldet. */
function keepThisDevice(a: Account, cookies: import('@sveltejs/kit').Cookies, url: URL) {
	cookies.set(SESSION_COOKIE, createSessionToken(a.id, a.session_version), sessionCookieOptions(url.protocol === 'https:'));
}
