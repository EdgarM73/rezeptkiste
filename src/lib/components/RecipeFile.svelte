<script lang="ts">
	import { t } from '#lib/i18n/t.ts';
	import type { FileProblem } from '#lib/recipe-file.ts';
	import type { FileCheck } from '#lib/server/recipe-file.ts';

	interface Props {
		check?: FileCheck;
		imported?: { added: number; skipped: number };
		expired?: boolean;
	}
	let { check, imported, expired }: Props = $props();

	const where = (p: FileProblem) => (p.recipe === null ? t('json.inFile') : t('json.inRecipe', p.recipe, p.title));
</script>

<section class="card stack" id="rezepte-json">
	<h2>{t('json.title')}</h2>
	<p>{t('json.text')}</p>
	<div class="row">
		<a class="button" href="/verwaltung/rezepte-json/vorlage" download>{t('json.template')}</a>
		<a class="button" href="/verwaltung/rezepte-json/export" download>{t('json.export')}</a>
	</div>

	{#if imported}
		<p class="notice" role="status">
			{t('json.imported', imported.added, imported.skipped)} <a href="/?sort=neu">{t('json.show')}</a>
		</p>
	{:else if expired}
		<p class="error" role="alert">{t('json.expired')}</p>
	{/if}

	{#if check?.ok}
		<div class="result stack" role="status">
			{#if check.freshCount}
				<p><strong>{t('json.fresh', check.freshCount)}</strong></p>
				<ul>
					{#each check.fresh as title, i (i)}<li>{title}</li>{/each}
					{#if check.freshCount > check.fresh.length}<li class="muted">{t('json.more', check.freshCount - check.fresh.length)}</li>{/if}
				</ul>
			{:else}
				<p><strong>{t('json.nothingNew')}</strong></p>
			{/if}
			{#if check.knownCount}
				<details>
					<summary>{t('json.known', check.knownCount)}</summary>
					<ul>
						{#each check.known as title, i (i)}<li>{title}</li>{/each}
						{#if check.knownCount > check.known.length}<li class="muted">{t('json.more', check.knownCount - check.known.length)}</li>{/if}
					</ul>
				</details>
			{/if}
			<form method="POST" action="?/importFile" class="row">
				<input type="hidden" name="token" value={check.token} />
				{#if check.freshCount}<button class="primary">{t('json.import', check.freshCount)}</button>{/if}
				<a class="button" href="/verwaltung/daten#rezepte-json" data-sveltekit-reload>{t('json.cancel')}</a>
			</form>
		</div>
	{:else}
		{#if check?.error === 'problems'}
			<div class="error" role="alert">
				<strong>{t('json.problems')}</strong>
				<ul>
					{#each check.problems as p, i (i)}<li>{where(p)}: {t('json.problem', p.kind, p.field)}</li>{/each}
					{#if check.more}<li>{t('json.more', check.more)}</li>{/if}
				</ul>
			</div>
		{:else if check}
			<p class="error" role="alert">{t('json.error', check.error)}</p>
		{/if}
		<form method="POST" action="?/checkFile" enctype="multipart/form-data" class="stack">
			<label>
				{t('json.file')}
				<input type="file" name="file" accept=".json,application/json" required />
			</label>
			<button>{t('json.check')}</button>
		</form>
	{/if}
</section>

<style>
	section {
		margin-bottom: 2rem;
	}
	.stack {
		display: grid;
		gap: 0.75rem;
	}
	.stack h2,
	.stack p,
	ul {
		margin: 0;
	}
	ul {
		padding-left: 1.25rem;
	}
	li {
		overflow-wrap: anywhere;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.stack form.stack button {
		justify-self: start;
	}
	input[type='file'] {
		max-width: 100%;
	}
</style>
