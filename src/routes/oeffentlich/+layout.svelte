<script lang="ts">
	import { t } from '#lib/i18n/t.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
</script>

<header class="pub">
	<a href="/oeffentlich" class="brand">Rezeptkiste</a>
	<a href={data.user ? '/' : '/login'} class="button small">{data.user ? t('pub.toApp') : t('login.title')}</a>
</header>

{@render children()}

<style>
	.pub {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin: -0.25rem 0 1rem;
		padding-bottom: 0.6rem;
		border-bottom: 1px solid var(--border);
	}
	.brand {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-family: var(--serif);
		font-size: 1.35rem;
		font-weight: 700;
		color: var(--accent);
		text-decoration: none;
	}
	@media print {
		.pub .button {
			display: none;
		}
	}
</style>
