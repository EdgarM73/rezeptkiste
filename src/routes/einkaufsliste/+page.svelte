<script lang="ts">
	import { t, uiLocale } from '#lib/i18n/t.ts';
	import { unitLang } from '#lib/languages.ts';
	import { dayDate, shoppingLine, type ShoppingItem } from '#lib/plan.ts';
	import { buildIngredientList, fileName, toListItem, toPlainText } from '#lib/ingredient-list.ts';
	import { onMount } from 'svelte';
	import type { Snapshot } from '@sveltejs/kit';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const ul = $derived(unitLang(data.lang));
	const line = (s: ShoppingItem) => shoppingLine(s, ul, t('plan.asNeeded'));
	const keyOf = (s: ShoppingItem) => `${s.item}|${s.unit ?? ''}`;
	const fmtDay = (day: string, opts: Intl.DateTimeFormatOptions) =>
		dayDate(day).toLocaleDateString(uiLocale(), { ...opts, timeZone: 'UTC' });
	const range = $derived(
		data.from === data.to
			? fmtDay(data.from, { weekday: 'short', day: 'numeric', month: 'short' })
			: `${fmtDay(data.from, { weekday: 'short', day: 'numeric', month: 'short' })} – ${fmtDay(data.to, { weekday: 'short', day: 'numeric', month: 'short' })}`
	);

	// Abgehakt = „habe ich schon“. Grundzutaten (Salz, Öl …) sind anfangs abgehakt.
	let have = $state<Record<string, boolean>>({});
	let rangeKey = '';
	$effect.pre(() => {
		const k = `${data.from}|${data.to}`;
		if (k === rangeKey) return;
		rangeKey = k;
		have = Object.fromEntries(data.items.map((s) => [keyOf(s), s.pantry]));
	});
	export const snapshot: Snapshot<Record<string, boolean>> = {
		capture: () => have,
		restore: (v) => (have = v)
	};

	const missing = $derived(data.items.filter((s) => !have[keyOf(s)]));
	let title = $state('');
	const defaultTitle = $derived(`${t('shop.title')} ${range}`);

	// Standardisierte Zutatenliste aus allem, was nicht abgehakt ist – für jedes Ziel dieselbe
	const list = $derived(
		buildIngredientList({
			title: title.trim() || defaultTitle,
			lang: ul,
			from: data.from,
			to: data.to,
			items: missing.map((s) => toListItem(s, ul, t('plan.asNeeded')))
		})
	);

	// Ziele im Browser: Teilen nur, wo das Gerät es kann (Handy: Bring!, Keep, Messenger …)
	let canShare = $state(false);
	onMount(() => (canShare = typeof navigator.share === 'function'));
	let done = $state<string | null>(null);
	function flash(key: string) {
		done = key;
		setTimeout(() => done === key && (done = null), 2000);
	}
	async function share() {
		try {
			await navigator.share({ title: list.title, text: toPlainText(list) });
		} catch {
			// abgebrochen – nichts zu tun
		}
	}
	async function copy() {
		await navigator.clipboard.writeText(toPlainText(list));
		flash('copy');
	}
	function download() {
		const url = URL.createObjectURL(new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' }));
		const a = Object.assign(document.createElement('a'), { href: url, download: fileName(list) });
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
		flash('file');
	}

	const fmtCreated = (iso: string) =>
		new Date(iso.replace(' ', 'T') + 'Z').toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
</script>

<svelte:head><title>{t('shop.title')} · Rezeptkiste</title></svelte:head>

<p class="back"><a href="/wochenplan">← {t('plan.title')}</a></p>
<h1>{t('shop.title')}</h1>
<p class="muted intro">{t('shop.intro')}</p>

<form class="card range" data-sveltekit-replacestate data-sveltekit-keepfocus>
	<label>
		{t('shop.from')}
		<input type="date" name="von" value={data.from} onchange={(e) => e.currentTarget.form?.requestSubmit()} />
	</label>
	<label>
		{t('shop.days')}
		<select name="tage" value={String(data.days)} onchange={(e) => e.currentTarget.form?.requestSubmit()}>
			{#each Array.from({ length: data.maxDays }, (_, i) => i + 1) as n}
				<option value={String(n)}>{t('shop.dayCount', n)}</option>
			{/each}
		</select>
	</label>
	<noscript><button class="small">{t('shop.show')}</button></noscript>
</form>

<p class="muted summary">{range}: {t('shop.summary', data.recipeCount, data.dayCount)}</p>

{#if data.items.length}
	<section class="card checklist" aria-labelledby="check-title">
		<h2 id="check-title">{t('shop.checkTitle')}</h2>
		<p class="muted hint">{t('shop.checkHint')}</p>
		<ul>
			{#each data.items as s (keyOf(s))}
				<li class:have={have[keyOf(s)]}>
					<label>
						<input type="checkbox" bind:checked={have[keyOf(s)]} />
						<span>
							{line(s)}
							{#if s.pantry}<small class="muted tag">{t('plan.pantry')}</small>{/if}
							<small class="muted">{t('plan.forRecipes', s.recipes.join(', '))}</small>
						</span>
					</label>
				</li>
			{/each}
		</ul>
	</section>

	<form method="POST" action="?/send" class="card save">
		<p><strong>{t('shop.toBuy', missing.length, data.items.length)}</strong></p>
		<input type="hidden" name="list" value={JSON.stringify(list)} />
		<label>
			{t('shop.listName')}
			<input name="title" bind:value={title} placeholder={defaultTitle} maxlength="100" />
		</label>
		<h3>{t('shop.sendTo')}</h3>
		<div class="targets">
			{#each data.targets as target, i (target.id)}
				<button name="target" value={target.id} class:primary={i === 0} disabled={!missing.length}>{t(target.label)}</button>
			{/each}
			{#if canShare}<button type="button" onclick={share} disabled={!missing.length}>{t('shop.share')}</button>{/if}
			<button type="button" onclick={copy} disabled={!missing.length}>{done === 'copy' ? t('plan.copied') : t('shop.copyText')}</button>
			<button type="button" onclick={download} disabled={!missing.length}>{done === 'file' ? t('shop.downloaded') : t('shop.download')}</button>
		</div>
		<p class="muted small-print">{t('shop.formatHint')}</p>
		{#if form?.shopError}<p class="error" role="alert">{form.shopError}</p>{/if}
		{#if form?.sent}<p class="ok" role="status">{form.sent}</p>{/if}
	</form>
{:else}
	<p class="card">{data.recipeCount ? t('plan.noIngredients') : t('shop.nothingPlanned')} <a href="/wochenplan">{t('shop.toPlan')}</a></p>
{/if}

{#if data.lists.length}
	<section class="saved" aria-labelledby="saved-title">
		<h2 id="saved-title">{t('shop.saved')}</h2>
		<ul>
			{#each data.lists as l (l.id)}
				<li>
					<a href="/einkaufsliste/{l.id}" class="card">
						<strong>{l.title}</strong>
						<small class="muted">
							{t('shop.openOf', l.open, l.total)} · {fmtCreated(l.created_at)}{#if l.created_by} · {l.created_by}{/if}
						</small>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.back {
		margin: 0 0 0.5rem;
	}
	h1 {
		margin-bottom: 0.25rem;
	}
	.intro {
		margin-top: 0;
	}
	.range {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: end;
	}
	.range label {
		display: grid;
		gap: 0.25rem;
	}
	.summary {
		margin: 0.75rem 0;
	}
	ul {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.checklist h2,
	.saved h2 {
		margin: 0;
		font-size: 1.2rem;
	}
	.hint {
		margin: 0.25rem 0 0.75rem;
	}
	.checklist ul {
		display: grid;
		gap: 0.15rem;
	}
	.checklist label {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
		padding: 0.4rem 0;
		font-weight: 400;
		cursor: pointer;
	}
	.checklist input {
		width: 1.3rem;
		min-height: 1.3rem;
		height: 1.3rem;
		margin-top: 0.1rem;
		flex: none;
		accent-color: var(--accent);
	}
	.checklist small {
		display: block;
		font-size: 0.8rem;
	}
	.checklist small.tag {
		display: inline;
		margin-left: 0.3rem;
	}
	.have span {
		text-decoration: line-through;
		color: var(--muted);
	}
	.save {
		display: grid;
		gap: 0.6rem;
		margin-top: 0.75rem;
	}
	.save p {
		margin: 0;
	}
	.save label {
		display: grid;
		gap: 0.25rem;
	}
	.save h3 {
		font-size: 1rem;
		margin: 0.25rem 0 0;
	}
	.targets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.small-print {
		font-size: 0.8rem;
		margin: 0;
	}
	.ok {
		color: var(--ok);
		margin: 0;
	}
	.saved {
		margin-top: 1.5rem;
	}
	.saved ul {
		display: grid;
		gap: 0.5rem;
		margin-top: 0.6rem;
	}
	.saved a {
		display: grid;
		gap: 0.15rem;
		color: inherit;
		text-decoration: none;
	}
	.saved a:hover {
		border-color: var(--accent);
	}
</style>
