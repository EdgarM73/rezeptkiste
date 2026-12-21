import { COURSES, type Course } from '#lib/course.ts';
import { publicList } from '#lib/server/public.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const g = url.searchParams.get('gang');
	const course = COURSES.includes(g as Course) ? (g as Course) : undefined;
	const all = publicList();
	const recipes = q || course ? publicList({ q: q || undefined, course }) : all;
	// Nur Gänge anbieten, die es auch gibt
	const courses = COURSES.filter((c) => all.some((r) => r.course === c));
	return { recipes, total: all.length, q, course: course ?? null, courses };
};
