import { proxyWithoutAddressHeader } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	/** Proxy-Header gesehen, aber ADDRESS_HEADER fehlt (Login-Sperre gilt dann für alle gemeinsam) */
	proxyHint: proxyWithoutAddressHeader()
});
