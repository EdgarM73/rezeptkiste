import { redirect } from '@sveltejs/kit';
import { oidcOnly } from '#lib/server/oidc.ts';
import { SESSION_COOKIE } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies }) => {
	cookies.delete(SESSION_COOKIE, { path: '/' });
	// Bei OIDC_ONLY nicht sofort wieder zum Anbieter – der würde gleich wieder anmelden
	redirect(303, oidcOnly() ? '/login?abgemeldet=1' : '/login');
};
