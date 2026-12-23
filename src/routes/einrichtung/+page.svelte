<script lang="ts">
	import { t } from '#lib/i18n/t.ts';
	import OriginCheck from '#lib/components/OriginCheck.svelte';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{t('setup.title')} · Rezeptkiste</title></svelte:head>

<OriginCheck setup />
<div class="wrap">
	<h1>{t('setup.heading')}</h1>
	<p>
		{t('setup.introBefore')}<em>{t('setup.introPath')}</em>{t('setup.introAfter')}
	</p>

	{#if data.blocked}
		<p class="error" role="alert">
			{t('setup.blockedBefore')}<code>OIDC_ONLY</code>{t('setup.blockedAfter')}
		</p>
	{:else}
		<form method="POST" class="card stack">
			<label for="code">{t('setup.code')}</label>
			<input id="code" name="code" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH" />
			<small class="muted">
				{t('setup.codeHint')}
			</small>

			<label for="name">{t('login.yourName')}</label>
			<input id="name" name="name" required maxlength="40" autocomplete="username" value={form?.name ?? ''} />

			<label for="password">{t('setup.password', data.minPassword)}</label>
			<PasswordInput id="password" name="password" required minlength={data.minPassword} autocomplete="new-password" />
			<label for="confirm">{t('redeem.repeat')}</label>
			<PasswordInput id="confirm" name="confirm" required minlength={data.minPassword} autocomplete="new-password" />

			{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
			<button class="primary">{t('setup.create')}</button>
		</form>
	{/if}
</div>

<style>
	.wrap {
		max-width: 32rem;
		margin: 1rem auto;
	}
	h1 {
		margin-bottom: 0.5rem;
	}
	form {
		margin-top: 1rem;
	}
	label {
		margin-top: 0.4rem;
	}
</style>
