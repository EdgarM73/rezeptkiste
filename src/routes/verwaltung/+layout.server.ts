import { error } from '@sveltejs/kit';
import { hiddenSections } from '#lib/server/features.ts';
import { adminBadges } from '#lib/server/admin-status.ts';
import type { LayoutServerLoad } from './$types';

// Zugriff nur für Admins – zusätzlich in hooks.server.ts abgesichert
export const load: LayoutServerLoad = ({ locals }) => {
	if (locals.user?.role !== 'admin') error(403);
	return { hiddenSections: hiddenSections(), badges: adminBadges() };
};
