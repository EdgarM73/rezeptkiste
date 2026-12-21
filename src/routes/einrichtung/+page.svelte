<script lang="ts">
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Einrichtung · Rezeptkiste</title></svelte:head>

<div class="wrap">
	<h1>Rezeptkiste einrichten</h1>
	<p>
		Willkommen! Zuerst legst du das Konto an, mit dem du die Rezeptkiste verwaltest. Danach geht es durch die wichtigsten
		Einstellungen – alles lässt sich später unter <em>Verwaltung → Einstellungen</em> ändern.
	</p>

	{#if data.blocked}
		<p class="error" role="alert">
			In der Konfiguration ist <code>OIDC_ONLY</code> gesetzt. Damit ließe sich kein erster Admin anlegen. Bitte die Variable
			für die Einrichtung entfernen, neu starten und danach unter „Einstellungen“ wieder einschalten.
		</p>
	{:else}
		<form method="POST" class="card stack">
			<label for="code">Einrichtungs-Code</label>
			<input id="code" name="code" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH" />
			<small class="muted">
				Steht im Log des Containers („Neue Installation – Einrichtung … mit dem Code“). So kann niemand sonst, der die Adresse
				kennt, sich zum Admin machen.
			</small>

			<label for="name">Dein Name</label>
			<input id="name" name="name" required maxlength="40" autocomplete="username" value={form?.name ?? ''} />

			<label for="password">Passwort (mindestens {data.minPassword} Zeichen)</label>
			<PasswordInput id="password" name="password" required minlength={data.minPassword} autocomplete="new-password" />
			<label for="confirm">Passwort wiederholen</label>
			<PasswordInput id="confirm" name="confirm" required minlength={data.minPassword} autocomplete="new-password" />

			{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
			<button class="primary">Admin-Konto anlegen</button>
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
