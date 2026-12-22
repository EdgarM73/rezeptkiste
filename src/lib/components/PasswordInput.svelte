<script lang="ts">
	import { t } from '#lib/i18n/t.ts';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Icon from './Icon.svelte';

	/** Passwortfeld mit Augen-Knopf zum Anzeigen; alle übrigen Attribute gehen ans <input>. */
	let props: Omit<HTMLInputAttributes, 'type'> = $props();
	let shown = $state(false);
	let input: HTMLInputElement;

	// Beim Absenden wieder verbergen, damit das Passwort nicht offen stehen bleibt
	$effect(() => {
		const form = input.form;
		const hide = () => (shown = false);
		form?.addEventListener('submit', hide);
		return () => form?.removeEventListener('submit', hide);
	});
</script>

<span class="pw">
	<input {...props} bind:this={input} type={shown ? 'text' : 'password'} spellcheck="false" autocapitalize="off" />
	<button
		type="button"
		class="toggle"
		aria-label={shown ? t('pw.hide') : t('pw.show')}
		aria-pressed={shown}
		title={shown ? t('pw.hide') : t('pw.show')}
		onclick={() => (shown = !shown)}
	>
		<Icon name={shown ? 'eye-off' : 'eye'} size={20} />
	</button>
</span>

<style>
	.pw {
		position: relative;
		display: block;
		font-weight: 400;
	}
	.pw input {
		padding-right: 3rem;
	}
	.toggle {
		position: absolute;
		top: 0;
		right: 0;
		width: 44px;
		min-height: 44px;
		height: 100%;
		padding: 0;
		border: none;
		background: none;
		color: var(--muted);
	}
	.toggle:hover {
		color: var(--text);
	}
</style>
