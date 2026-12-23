<script lang="ts">
	import { t } from '#lib/i18n/t.ts';
	import OriginCheck from '#lib/components/OriginCheck.svelte';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{t('login.title')} · Rezeptkiste</title></svelte:head>

<OriginCheck />
<div class="login">
	<div class="card">
		<h1>Rezeptkiste</h1>
		<p class="muted">{data.loggedOut ? t('login.loggedOut') : t('login.intro')}</p>
		{#if data.oidc}
			<!-- Link statt Formular: die Weiterleitung zum Anbieter verträgt sich so mit der CSP -->
			<a class="button primary sso" href="/login/oidc?next={encodeURIComponent(data.next)}" data-sveltekit-reload>{t('login.with', data.oidc)}</a>
			{#if data.oidcError}<p class="error" role="alert">{data.oidcError}</p>{/if}
			{#if !data.only}<p class="or muted"><span>{t('login.or')}</span></p>{/if}
		{/if}
		{#if !data.only}<form method="POST">
			<!-- Name ist zugleich der Benutzername -->
			<label>
				{t('login.yourName')}
				<input name="name" autocomplete="username" required maxlength="40" value={form?.name ?? ''} placeholder={t('login.namePlaceholder')} />
			</label>
			<label>
				{t('login.password')}
				<PasswordInput name="password" autocomplete="current-password" required />
			</label>
			{#if data.shared}
				<p class="muted hint">{t('login.sharedHint')}</p>
			{/if}
			{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
			<button class="primary" type="submit">{t('login.title')}</button>
		</form>{/if}
	</div>
</div>

<style>
	.login {
		min-height: 80vh;
		display: grid;
		place-items: center;
	}
	.card {
		width: min(100%, 380px);
	}
	h1 {
		margin-top: 0;
	}
	form {
		display: grid;
		gap: 1rem;
	}
	.hint {
		margin: -0.4rem 0 0;
		font-size: 0.9rem;
	}
	.sso {
		display: block;
		text-align: center;
		text-decoration: none;
	}
	.or {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.9rem;
		margin: 1.2rem 0 1rem;
	}
	.or::before,
	.or::after {
		content: '';
		flex: 1;
		border-top: 1px solid currentColor;
		opacity: 0.3;
	}
</style>
