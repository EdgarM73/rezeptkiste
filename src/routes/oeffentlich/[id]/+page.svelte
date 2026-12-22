<script lang="ts">
	import { t, courseName, tagName } from '#lib/i18n/t.ts';
	import { formatQty as fmtQty, unitLabel as unitName } from '#lib/units.ts';
	import { unitLang } from '#lib/languages.ts';
	import type { Ingredient } from '#lib/recipe.ts';
	import WakeLockButton from '#lib/components/WakeLockButton.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let r = $derived(data.recipe);
	const formatQty = (q: number | null) => fmtQty(q, unitLang(r.lang));
	const unitLabel = (u: Parameters<typeof unitName>[0], q: number | null) => unitName(u, q, unitLang(r.lang));

	function qty(i: Ingredient) {
		const q = formatQty(i.qty) + (i.qty_max !== null ? `–${formatQty(i.qty_max)}` : '');
		return [q, unitLabel(i.unit, i.qty_max ?? i.qty)].filter(Boolean).join(' ');
	}
	function host(url: string) {
		try {
			return new URL(url).host.replace(/^www\./, '');
		} catch {
			return url;
		}
	}

	let times = $derived(
		[
			r.prep_min ? `${t('recipe.prep')} ${t('pub.min', r.prep_min)}` : null,
			r.cook_min ? `${t('recipe.cook')} ${t('pub.min', r.cook_min)}` : null,
			r.rest_min ? `${t('recipe.rest')} ${t('pub.min', r.rest_min)}` : null
		].filter(Boolean)
	);
	// Zutaten nach Zwischenüberschrift gruppieren
	let groups = $derived(
		r.ingredients.reduce<{ name: string | null; items: Ingredient[] }[]>((acc, i) => {
			const name = i.group ?? null;
			if (!acc.length || acc[acc.length - 1].name !== name) acc.push({ name, items: [] });
			acc[acc.length - 1].items.push(i);
			return acc;
		}, [])
	);
</script>

<svelte:head><title>{r.title} · Rezeptkiste</title></svelte:head>

<a class="back" href="/oeffentlich">‹ {t('recipe.all')}</a>

<article>
	<h1>{r.title}</h1>
	<p class="meta muted">
		{[r.course ? courseName(r.course) : null, r.origin ? t('common.from', r.origin) : null].filter(Boolean).join(' · ')}
	</p>
	{#if r.photos.length}
		<div class="photos">
			{#each r.photos as p (p)}<img src="/oeffentlich/foto/{p}/view" alt={t('pub.photoOf', r.title)} />{/each}
		</div>
	{/if}
	{#if r.description}<p class="desc">{r.description}</p>{/if}

	{#if r.servings_qty || times.length}
		<p class="facts">
			{#if r.servings_qty}<span>{t('pub.for', formatQty(r.servings_qty), r.servings_unit ?? t('pub.servings'))}</span>{/if}
			{#each times as tm (tm)}<span>{tm}</span>{/each}
		</p>
	{/if}

	<div class="cols">
		{#if r.ingredients.length}
			<section class="ingredients">
				<h2>{t('recipe.ingredients')}</h2>
				{#each groups as g, gi (gi)}
					{#if g.name}<h3>{g.name}</h3>{/if}
					<table>
						<tbody>
							{#each g.items as i, ii (ii)}
								<tr>
									<td class="q">{qty(i)}</td>
									<td>{i.item}{i.note ? `, ${i.note}` : ''}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/each}
			</section>
		{/if}
		{#if r.steps.length}
			<section class="steps">
				<div class="steps-head">
					<h2>{t('recipe.steps')}</h2>
					<WakeLockButton />
				</div>
				<ol>
					{#each r.steps as s, si (si)}<li>{s.text}</li>{/each}
				</ol>
			</section>
		{/if}
	</div>

	{#if r.notes}
		<section>
			<h2>{t('recipe.notes')}</h2>
			<p class="notes">{r.notes}</p>
		</section>
	{/if}

	{#if r.tags.length}<p class="tags">{#each r.tags as tg (tg)}<span class="badge">{tagName(tg)}</span>{/each}</p>{/if}
	{#if r.source_url}
		<p class="muted">{t('recipe.source')} <a href={r.source_url} rel="noopener noreferrer nofollow">{host(r.source_url)}</a></p>
	{/if}
</article>

<style>
	.back {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}
	h1 {
		margin: 0.25rem 0 0.2rem;
		overflow-wrap: anywhere;
	}
	.meta {
		margin: 0 0 1rem;
	}
	.photos {
		display: flex;
		gap: 0.5rem;
		overflow-x: auto;
		margin-bottom: 1rem;
	}
	.photos img {
		max-height: 320px;
		max-width: 100%;
		border-radius: 8px;
		object-fit: cover;
	}
	.desc {
		font-size: 1.05rem;
	}
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1rem;
		color: var(--muted, inherit);
	}
	.facts span {
		white-space: nowrap;
	}
	.cols {
		display: grid;
		gap: 1.5rem;
	}
	@media (min-width: 800px) {
		.cols {
			grid-template-columns: minmax(240px, 1fr) 2fr;
			align-items: start;
		}
	}
	h2 {
		margin: 1rem 0 0.5rem;
	}
	h3 {
		margin: 0.75rem 0 0.25rem;
		font-size: 1rem;
	}
	table {
		border-collapse: collapse;
		width: 100%;
	}
	td {
		padding: 0.3rem 0;
		vertical-align: top;
		border-bottom: 1px solid var(--border);
	}
	td.q {
		width: 1%;
		padding-right: 0.75rem;
		white-space: nowrap;
		text-align: right;
		font-weight: 600;
	}
	.steps-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		margin: 1rem 0 0.5rem;
	}
	.steps-head h2 {
		margin: 0;
	}
	/* Knopf ist höher als die Überschrift – nicht die Zeile aufblähen, sonst steht „Zubereitung“ tiefer als „Zutaten“ */
	.steps-head :global(.awake) {
		margin-block: -0.35rem;
	}
	ol {
		padding-left: 1.3rem;
		margin: 0;
	}
	ol li {
		margin-bottom: 0.75rem;
		white-space: pre-line;
		line-height: 1.5;
	}
	.notes {
		white-space: pre-line;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-top: 1.5rem;
	}
	@media print {
		.back {
			display: none;
		}
	}
</style>
