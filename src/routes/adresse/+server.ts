import type { RequestHandler } from './$types';

/**
 * Probe für OriginCheck.svelte: Passt ORIGIN nicht zur Adresse im Browser, weist SvelteKit diesen POST
 * wie jedes Formular schon vorher mit 403 ab. Hier anzukommen heißt also: alles in Ordnung.
 */
export const POST: RequestHandler = () => new Response(null, { status: 204 });
