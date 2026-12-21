<script lang="ts">
	import { enhance } from '$app/forms';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import { COLOR_MODES, THEMES } from '#lib/themes.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();

	// Darstellung: sofort anzeigen und im Hintergrund speichern
	let appearanceForm: HTMLFormElement | undefined = $state();
	// beschreibbar abgeleitet: folgt dem gespeicherten Wert, die Auswahl überschreibt ihn bis zum Speichern
	let theme = $derived(data.user!.theme);
	let mode = $derived(data.user!.colorMode);
	let saved = $state(false);
	function saveAppearance() {
		document.documentElement.dataset.theme = theme;
		document.documentElement.dataset.mode = mode;
		saved = false;
		appearanceForm?.requestSubmit();
	}
</script>

<svelte:head><title>Mein Profil · Rezeptkiste</title></svelte:head>

<h1>Mein Profil</h1>
<p class="muted">
	{data.role === 'admin' ? 'Admin' : 'Mitglied'} · dabei seit {new Date(data.created + 'Z').toLocaleDateString('de-DE')} ·
	<a href="/?erfasst={encodeURIComponent(data.name)}">{data.recipeCount} {data.recipeCount === 1 ? 'Rezept' : 'Rezepte'} erfasst</a>
</p>

<div class="cards">
	{#if !data.oidcOnly}<form method="POST" action="?/password" class="card stack" id="passwort">
		<h2>{data.hasPassword ? 'Passwort ändern' : 'Eigenes Passwort festlegen'}</h2>
		{#if !data.hasPassword && data.oidcLinked}
			<p class="muted small">Du meldest dich über {data.oidc ?? 'PocketID'} an. Ein Passwort brauchst du nur, wenn du dich auch ohne anmelden willst.</p>
		{:else if !data.hasPassword}
			<p class="notice">
				Du meldest dich noch mit dem gemeinsamen Familien-Passwort an. Mit einem eigenen Passwort gehört der Name „{data.name}“ nur
				dir – und du bleibst angemeldet, wenn das gemeinsame Passwort abgeschaltet wird.
			</p>
		{:else}
			<label>Bisheriges Passwort <PasswordInput name="current" required autocomplete="current-password" /></label>
		{/if}
		<input type="text" name="username" value={data.name} autocomplete="username" hidden />
		<label>
			Neues Passwort
			<PasswordInput name="password" required minlength={data.minPassword} autocomplete="new-password" />
			<small class="muted">mindestens {data.minPassword} Zeichen; andere Geräte werden danach abgemeldet</small>
		</label>
		<label>Neues Passwort wiederholen <PasswordInput name="confirm" required minlength={data.minPassword} autocomplete="new-password" /></label>
		{#if form?.pwError}<p class="error" role="alert">{form.pwError}</p>{/if}
		{#if form?.pwOk}<p class="ok" role="status">✓ Passwort gespeichert.{#if form.nowAdmin}{' '}Als erstes Konto bist du jetzt Admin.{/if}</p>{/if}
		<button class="primary">Passwort speichern</button>
	</form>{/if}

	{#if data.oidc}
		<div class="card stack" id="pocketid">
			<h2>{data.oidc}</h2>
			{#if data.oidcLinked}
				<p class="muted small">
					Dein Konto ist mit {data.oidc} verknüpft – {data.oidcOnly ? 'darüber meldest du dich an.' : 'du kannst dich dort mit einem Klick anmelden.'}
				</p>
				{#if data.hasPassword && !data.oidcOnly}
					<form method="POST" action="?/unlinkOidc" onsubmit={(e) => !confirm(`Verknüpfung mit ${data.oidc} lösen?`) && e.preventDefault()}>
						<button>Verknüpfung lösen</button>
					</form>
				{/if}
			{:else}
				<p class="muted small">Verknüpfe dein Konto, dann meldest du dich künftig über {data.oidc} an. Deine Rezepte bleiben bei „{data.name}“.</p>
				<!-- Link statt Formular: die Weiterleitung zum Anbieter verträgt sich so mit der CSP -->
				<a class="button" href="/login/oidc?verknuepfen=1" data-sveltekit-reload>Mit {data.oidc} verknüpfen</a>
			{/if}
			{#if data.oidcStatus === 'ok'}<p class="ok" role="status">✓ Verknüpft.</p>{/if}
			{#if data.oidcStatus === 'vergeben'}<p class="error" role="alert">Dieses {data.oidc}-Konto gehört schon zu einem anderen Namen in der Rezeptkiste.</p>{/if}
			{#if data.oidcStatus === 'fehler'}<p class="error" role="alert">Das hat nicht geklappt. Bitte noch einmal versuchen.</p>{/if}
			{#if form?.oidcError}<p class="error" role="alert">{form.oidcError}</p>{/if}
			{#if form?.oidcUnlinked}<p class="ok" role="status">✓ Verknüpfung gelöst.</p>{/if}
		</div>
	{/if}

	<form method="POST" action="?/name" class="card stack">
		<h2>Name</h2>
		<label>So sehen dich die anderen <input name="name" value={data.name} required maxlength="40" /></label>
		<p class="muted small">Damit meldest du dich auch an. Bei deinen Rezepten wird der Name mitgeändert.</p>
		{#if form?.nameError}<p class="error" role="alert">{form.nameError}</p>{/if}
		{#if form?.nameOk}<p class="ok" role="status">✓ Name geändert.</p>{/if}
		<button>Name speichern</button>
	</form>

	<form
		method="POST"
		action="?/appearance"
		class="card stack"
		id="darstellung"
		bind:this={appearanceForm}
		use:enhance={() =>
			async ({ result, update }) => {
				await update({ reset: false });
				saved = result.type === 'success';
			}}
	>
		<h2>Darstellung</h2>
		<fieldset>
			<legend>Farbe</legend>
			<div class="swatches">
				{#each THEMES as t (t.key)}
					<label class="swatch">
						<input class="visually-hidden" type="radio" name="theme" value={t.key} bind:group={theme} onchange={saveAppearance} />
						<span class="dot" style="background: linear-gradient(135deg, {t.light} 50%, {t.dark} 50%)" aria-hidden="true"></span>
						<span>{t.label}</span>
					</label>
				{/each}
			</div>
		</fieldset>
		<fieldset>
			<legend>Hell oder dunkel</legend>
			<div class="modes">
				{#each COLOR_MODES as m (m.key)}
					<label>
						<input class="visually-hidden" type="radio" name="mode" value={m.key} bind:group={mode} onchange={saveAppearance} />
						<span>{m.label}</span>
					</label>
				{/each}
			</div>
		</fieldset>
		<p class="muted small">Gilt für dich auf allen Geräten. Die anderen behalten ihre eigene Auswahl.</p>
		{#if form && 'appearanceError' in form}<p class="error" role="alert">{form.appearanceError}</p>{/if}
		{#if saved}<p class="ok" role="status">✓ Gespeichert.</p>{/if}
		<noscript><button>Speichern</button></noscript>
	</form>

	{#if data.languages.length > 1}
		<form method="POST" action="?/language" class="card stack" id="sprache" use:enhance={() => ({ update }) => update({ reset: false })}>
			<h2>Sprache der Rezepte</h2>
			<label>
				Rezepte zeigen auf
				<select name="lang" value={data.user!.langChoice ?? ''}>
					<option value="">Standard ({data.languages[0].label})</option>
					{#each data.languages as l (l.code)}<option value={l.code}>{l.label}</option>{/each}
				</select>
			</label>
			<p class="muted small">
				Gibt es ein Rezept (noch) nicht in dieser Sprache, siehst du das Original. Beim Rezept kannst du jederzeit umschalten.
			</p>
			{#if form && 'langError' in form}<p class="error" role="alert">{form.langError}</p>{/if}
			{#if form?.langOk}<p class="ok" role="status">✓ Gespeichert.</p>{/if}
			<button>Sprache speichern</button>
		</form>
	{/if}

	<form method="POST" action="?/others" class="card stack">
		<h2>Angemeldete Geräte</h2>
		<p class="muted small">Handy verloren oder an einem fremden Rechner angemeldet? Hier meldest du alle anderen Geräte ab – dieses bleibt angemeldet.</p>
		{#if form?.othersOk}<p class="ok" role="status">✓ Alle anderen Geräte sind abgemeldet.</p>{/if}
		<button>Andere Geräte abmelden</button>
	</form>
</div>

<style>
	.cards {
		display: grid;
		gap: 1rem;
		grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
		align-items: start;
	}
	.stack {
		display: grid;
		gap: 0.9rem;
	}
	.stack h2 {
		margin: 0;
		font-size: 1.25rem;
	}
	.stack p {
		margin: 0;
	}
	.stack button,
	.stack .button {
		justify-self: start;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	fieldset {
		border: 0;
		padding: 0;
		margin: 0;
		min-width: 0;
	}
	legend {
		font-weight: 600;
		padding: 0;
		margin-bottom: 0.5rem;
	}
	.swatches {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 4.5rem));
		gap: 0.25rem;
	}
	.swatch {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		padding: 0.3rem 0;
		font-size: 0.8rem;
		font-weight: 400;
		cursor: pointer;
	}
	.dot {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		border: 1px solid var(--border);
	}
	.swatch:has(input:checked) .dot {
		box-shadow:
			0 0 0 3px var(--surface),
			0 0 0 5px var(--text);
	}
	.swatch:has(input:checked) {
		font-weight: 700;
	}
	.swatch:has(input:focus-visible) .dot,
	.modes label:has(input:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}
	.modes {
		display: inline-flex;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.modes label {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 0 0.9rem;
		font-weight: 400;
		cursor: pointer;
	}
	.modes label + label {
		border-left: 1px solid var(--border);
	}
	.modes label:has(input:checked) {
		background: var(--accent);
		color: var(--accent-contrast);
		font-weight: 600;
	}
	.small,
	label small {
		font-size: 0.88rem;
		font-weight: 400;
	}
	.ok {
		color: var(--ok);
		font-weight: 600;
	}
</style>
