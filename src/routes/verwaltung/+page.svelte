<script lang="ts">
	import { t } from '#lib/i18n/t.ts';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AdminNav from '#lib/components/AdminNav.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// Alte Links auf Abschnitte dieser Seite (z. B. /verwaltung#backup) zur neuen Unterseite
	onMount(() => {
		if (location.hash === '#backup') goto('/verwaltung/daten', { replaceState: true });
	});
</script>

<svelte:head><title>{t('nav.admin')} · Rezeptkiste</title></svelte:head>

<h1>{t('nav.admin')}</h1>

{#if data.proxyHint}
	<p class="notice proxy-hint" role="status">
		{t('admin.proxyHint')}<br /><code>ADDRESS_HEADER=X-Forwarded-For</code> <code>XFF_DEPTH=1</code>
	</p>
{/if}

<AdminNav hidden={data.hiddenSections} current={page.url.pathname} variant="list" />

<style>
	.proxy-hint code {
		white-space: nowrap;
		margin-right: 0.5rem;
	}
</style>
