<script lang="ts">
	import { t } from '#lib/i18n/t.ts';
	import OriginCheck from '#lib/components/OriginCheck.svelte';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{data.state === 'ok' && data.kind === 'reset' ? t('profile.newPassword') : t('invite.created')} · Rezeptkiste</title></svelte:head>

<OriginCheck />
<div class="center">
	<div class="card">
		<h1>Rezeptkiste</h1>
		{#if data.state === 'ok'}
			{#if data.kind === 'reset'}
				<p>{t('redeem.resetBefore')}<strong>{data.fixedName}</strong>{t('redeem.resetAfter')}</p>
			{:else}
				<p>
					{#if data.invitedBy}<strong>{data.invitedBy}</strong>{t('redeem.invitedBy')}{:else}{t('redeem.invited')}{/if}
					{t('redeem.choose')}
				</p>
			{/if}
			{#if data.loggedInAs}
				<p class="notice small">{t('redeem.loggedInAs', data.loggedInAs)}</p>
			{/if}
			<form method="POST">
				{#if data.fixedName}
					<label>{t('profile.name')} <input value={data.fixedName} disabled /></label>
				{:else}
					<label>
						{t('login.yourName')}
						<input name="name" required maxlength="40" autocomplete="username" value={form?.name ?? data.suggestedName ?? ''} placeholder={t('redeem.namePlaceholder')} />
					</label>
				{/if}
				<label>
					{t('login.password')}
					<PasswordInput name="password" required minlength={data.minPassword} autocomplete="new-password" />
					<small class="muted">{t('redeem.minChars', data.minPassword)}</small>
				</label>
				<label>
					{t('redeem.repeat')}
					<PasswordInput name="confirm" required minlength={data.minPassword} autocomplete="new-password" />
				</label>
				{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
				<button class="primary" type="submit">{data.kind === 'reset' ? t('profile.savePassword') : t('redeem.createAccount')}</button>
			</form>
		{:else if data.state === 'limit'}
			<p class="error">{t('redeem.limit')}</p>
		{:else}
			<p>{t('redeem.invalid')}</p>
			<p class="muted">{t('redeem.askNew')}</p>
			<a class="button" href={data.loggedIn ? '/' : '/login'}>{data.loggedIn ? t('redeem.toApp') : t('redeem.toLogin')}</a>
		{/if}
	</div>
</div>

<style>
	.center {
		min-height: 80vh;
		display: grid;
		place-items: center;
	}
	.card {
		width: min(100%, 420px);
	}
	h1 {
		margin-top: 0;
	}
	form {
		display: grid;
		gap: 1rem;
	}
	label small {
		font-weight: 400;
	}
	.small {
		font-size: 0.9rem;
	}
</style>
