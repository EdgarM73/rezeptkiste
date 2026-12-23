<script lang="ts">
	import { t } from '#lib/i18n/t.ts';
	import BackupRestore from '#lib/components/BackupRestore.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{t('admin.data')} · {t('nav.admin')} · Rezeptkiste</title></svelte:head>

<h1>{t('admin.data')}</h1>

<section class="card stack">
	<h2>Backup</h2>
	<p>
		{t('admin.backupText', data.backup.recipes, data.backup.photos)}<code>SESSION_SECRET</code>{t('admin.backupTextAfter')}
	</p>
	<div><a class="button" href="/verwaltung/backup/herunterladen" download>{t('admin.backupDownload')}</a></div>
	<details>
		<summary>{t('backup.restore')}</summary>
		<p>
			{t('admin.restoreA')}<strong>{t('admin.restoreAll')}</strong>{t('admin.restoreB')}<code>.backup/vorher-….db</code>{t('admin.restoreC')}<code>SETTINGS_SAFE_MODE=1</code>{t('admin.restoreD')}
		</p>
		<BackupRestore />
	</details>
</section>

<section class="card stack">
	<h2>{t('admin.classify')}</h2>
	<p>
		{t('admin.classifyText')}
	</p>
	{#if data.classifying}
		<p class="muted"><strong>{t('admin.running')}</strong> {t('admin.reloadLater')}</p>
	{:else if data.toClassify}
		<form method="POST" action="?/classify">
			<button>{t('admin.classifyButton', data.toClassify)}</button>
		</form>
		{#if data.classifyError}<p class="error">{t('admin.lastAttempt', data.classifyError)}</p>{/if}
	{:else}
		<p class="muted">{t('admin.classifyDone')}</p>
	{/if}
</section>

{#if data.languages.length > 1}
	<section class="card stack">
		<h2>{t('admin.translations')}</h2>
		<p>
			{t('admin.translationsA', data.languages.join(', '))}<a href="/verwaltung/einstellungen/sprachen">{t('admin.languages')}</a>{t('admin.translationsB')}
		</p>
		{#if data.translating}
			<p class="muted"><strong>{t('admin.running')}</strong> {t('admin.reloadLater')}</p>
		{:else if data.toTranslate}
			<form method="POST" action="?/translate">
				<button>{t('admin.translateButton', data.toTranslate)}</button>
			</form>
			{#if data.translateError}<p class="error">{t('admin.lastAttempt', data.translateError)}</p>{/if}
		{:else}
			<p class="muted">{t('admin.translateDone')}</p>
		{/if}
	</section>
{/if}

<style>
	section {
		margin-bottom: 2rem;
	}
	.stack {
		display: grid;
		gap: 0.75rem;
	}
	.stack h2,
	.stack p {
		margin: 0;
	}
	.stack form button {
		justify-self: start;
	}
</style>
