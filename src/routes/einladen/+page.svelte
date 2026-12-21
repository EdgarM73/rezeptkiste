<script lang="ts">
	import { t, uiLocale } from '#lib/i18n/t.ts';
	import ShareLink from '#lib/components/ShareLink.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const date = (s: string) => new Date(s + 'Z').toLocaleDateString(uiLocale());
</script>

<svelte:head><title>{t('nav.invite')} · Rezeptkiste</title></svelte:head>

<h1>{t('nav.invite')}</h1>

{#if form?.created}
	<section class="stack">
		<p>
			{t('invite.created')}{#if form.created.name}&nbsp;{t('invite.for')} <strong>{form.created.name}</strong>{/if}{t('invite.valid', data.days)}
			{#if form.created.linked}{t('invite.linked', form.created.name ?? '')}{/if}
		</p>
		<ShareLink
			url={form.created.url}
			code={form.created.code}
			title={t('invite.mailTitle')}
			text={t('invite.mailText', form.created.name ?? '')}
		/>
		<p><a href="/einladen">{t('invite.another')}</a></p>
	</section>
{:else}
	<form method="POST" action="?/create" class="card stack">
		<p class="muted">
			{t('invite.intro')}
		</p>
		<label>
			{t('invite.nameOptional')}
			<input name="name" maxlength="40" list="legacy" value={form?.name ?? ''} placeholder={t('invite.namePlaceholder')} autocomplete="off" />
		</label>
		{#if data.legacyNames.length}
			<datalist id="legacy">{#each data.legacyNames as n}<option value={n}></option>{/each}</datalist>
			<p class="muted small">
				{t('invite.legacy', data.legacyNames.join(', '))}
			</p>
		{/if}
		{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
		<button class="primary">{t('invite.create')}</button>
	</form>
{/if}

{#if data.invites.length}
	<h2>{t('invite.yours')}</h2>
	<ul class="list">
		{#each data.invites as i (i.id)}
			<li class="card">
				<div>
					<strong>{i.person_name ?? i.name ?? t('invite.noName')}</strong>
					<span class="badge {i.status === 'offen' ? 'review' : ''}">{t('invite.status', i.status)}</span>
					<div class="muted small">
						{t('invite.createdOn', date(i.created_at))}{#if i.status === 'eingelöst'}{' '}· {t('invite.usedBy', i.used_by ?? '')}{:else if i.status === 'offen'}{' '}· {t('invite.validUntil', date(i.expires_at))}{/if}
					</div>
				</div>
				{#if i.status === 'offen'}
					<form method="POST" action="?/revoke">
						<input type="hidden" name="id" value={i.id} />
						<button class="small">{t('invite.revoke')}</button>
					</form>
				{/if}
			</li>
		{/each}
	</ul>
	<p class="muted small">{t('invite.cantShowAgain')}</p>
{/if}

<style>
	.stack {
		display: grid;
		gap: 1rem;
	}
	.stack p {
		margin: 0;
	}
	.stack button {
		justify-self: start;
	}
	.small {
		font-size: 0.88rem;
	}
	h2 {
		margin-top: 2rem;
	}
	.list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.5rem;
	}
	.list li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
	}
</style>
