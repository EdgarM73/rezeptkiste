<script lang="ts">
	import { t } from '#lib/i18n/t.ts';

	// Bildschirm anlassen (Screen Wake Lock) – nur in sicheren Kontexten (HTTPS) verfügbar
	let supported = $state(false);
	let awake = $state(false);
	let lock: WakeLockSentinel | null = null;

	async function requestLock() {
		try {
			lock = await navigator.wakeLock.request('screen');
			lock.addEventListener('release', () => {
				lock = null;
			});
		} catch {
			awake = false;
		}
	}

	async function toggle() {
		awake = !awake;
		if (awake) await requestLock();
		else await lock?.release();
	}

	$effect(() => {
		supported = 'wakeLock' in navigator;
		// Der Browser gibt die Sperre beim Wechsel in den Hintergrund frei – beim Zurückkommen neu anfordern
		const onVisible = () => document.visibilityState === 'visible' && awake && !lock && requestLock();
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			document.removeEventListener('visibilitychange', onVisible);
			lock?.release();
		};
	});
</script>

{#if supported}
	<button type="button" class="small awake" aria-pressed={awake} onclick={toggle}>
		{awake ? t('recipe.awakeOn') : t('recipe.awake')}
	</button>
{/if}

<style>
	.awake[aria-pressed='true'] {
		background: var(--accent-soft);
		border-color: var(--accent);
		color: var(--accent);
	}
	@media print {
		.awake {
			display: none;
		}
	}
</style>
