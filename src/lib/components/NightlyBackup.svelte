<script lang="ts">
	import { onMount } from 'svelte';
	import { msg } from '#lib/i18n/messages.ts';
	import { t, uiLang, uiLocale } from '#lib/i18n/t.ts';

	/** Stand des nächtlichen Backups in „Daten & Backup“ mit den vorhandenen Ständen zum Herunterladen */
	let {
		status,
		done
	}: {
		status: {
			copies: { name: string; at: string; size: number }[];
			running: boolean;
			error: string | null;
			next: string;
			dir: string;
			sameVolume: boolean;
		};
		done?: boolean;
	} = $props();

	// Zeiten erst im Browser formatieren – in seiner Zeitzone
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});
	const time = (iso: string) => (mounted ? new Date(iso).toLocaleString(uiLocale(), { dateStyle: 'medium', timeStyle: 'short' }) : '…');
	const bytes = (n: number) =>
		n >= 1024 ** 2
			? `${(n / 1024 ** 2).toLocaleString(uiLocale(), { maximumFractionDigits: 1 })} MB`
			: `${Math.max(1, Math.round(n / 1024)).toLocaleString(uiLocale())} KB`;
	let last = $derived(status.copies[0]);
</script>

<section class="card" id="nachtbackup">
	<h2>{t('nightly.title')}</h2>
	{#if done && !status.error}<p class="notice" role="status">{t('nightly.done')}</p>{/if}
	{#if status.error}<p class="error" role="alert">{t('nightly.failed', msg(uiLang(), status.error))}</p>{/if}
	<p>
		{#if last}{t('nightly.last', time(last.at), bytes(last.size))}<br /><span class="muted">{t('nightly.next', time(status.next))}</span>
		{:else if !status.error && !status.running}{t('nightly.soon')}
		{:else}{t('nightly.none')}{/if}
	</p>
	{#if status.running}
		<p class="muted"><strong>{t('admin.running')}</strong> {t('admin.reloadLater')}</p>
	{/if}
	<div class="buttons">
		{#if !status.running}<form method="POST" action="?/backupNow"><button>{t('nightly.now')}</button></form>{/if}
		<a href="/verwaltung/einstellungen/nachtbackup">{t('nightly.settings')}</a>
	</div>
	{#if last}
		<details>
			<summary>{t('nightly.copies', status.copies.length)}</summary>
			<p class="muted">{t('nightly.copiesHint')}</p>
			<ul>
				{#each status.copies as c (c.name)}
					<li>
						<a href="/verwaltung/nachtbackup/{c.name}" download aria-label={t('nightly.download', time(c.at))}>{time(c.at)}</a>
						<span class="muted">{t('nightly.dbSize', bytes(c.size))}</span>
					</li>
				{/each}
			</ul>
		</details>
	{/if}
	<p class="muted where">{t('nightly.where')}<code>{status.dir}</code>{#if status.sameVolume}<br />{t('nightly.sameVolume')}{/if}</p>
</section>

<style>
	section {
		display: grid;
		gap: 0.75rem;
		margin-bottom: 2rem;
	}
	h2,
	p {
		margin: 0;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}
	ul {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
		max-height: 20rem;
		overflow-y: auto;
	}
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		min-height: 40px;
	}
	li + li {
		border-top: 1px solid var(--border);
	}
	code {
		overflow-wrap: anywhere;
	}
	.where {
		font-size: 0.88rem;
	}
</style>
