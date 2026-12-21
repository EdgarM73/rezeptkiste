<script lang="ts">
	import { enhance } from '$app/forms';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import { SETTING_SECTIONS, type SettingField } from '#lib/settings-schema.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Aktuelle Auswahl (für Felder, die nur bei bestimmten Werten erscheinen)
	const fromData = () => Object.fromEntries(Object.entries(data.fields).map(([k, f]) => [k, f.value]));
	let vals = $state<Record<string, string>>(fromData());
	// nach dem Speichern die neuen Werte übernehmen
	$effect(() => {
		vals = fromData();
	});

	const visible = (f: SettingField) => !f.when || f.when.is.includes(vals[f.when.key] ?? '');
	const total = SETTING_SECTIONS.length;
	let sections = $derived(data.step === null ? SETTING_SECTIONS : SETTING_SECTIONS.slice(data.step, data.step + 1));
	const stepUrl = (n: number) => `/verwaltung/einstellungen?einrichtung=1&schritt=${n}`;
</script>

<svelte:head><title>{data.step === null ? 'Einstellungen' : 'Einrichtung'} · Rezeptkiste</title></svelte:head>

{#if data.step === null}
	<a class="back" href="/verwaltung">‹ Verwaltung</a>
	<h1>Einstellungen</h1>
	<p class="muted">
		Hier gespeicherte Werte gehen den Umgebungsvariablen vor. „Zurücksetzen“ entfernt den Wert hier wieder – dann gilt die
		Konfiguration bzw. der Standard. Änderungen wirken sofort, ohne Neustart.
	</p>
{:else if data.step < total}
	<p class="steps muted">Einrichtung · Schritt {data.step + 1} von {total}</p>
	{#if data.step === 0}
		<div class="notice welcome">
			<strong>Willkommen, dein Admin-Konto ist angelegt!</strong>
			Jetzt ein paar Einstellungen – jeden Schritt kannst du überspringen und später unter
			<em>Verwaltung → Einstellungen</em> ändern.
		</div>
	{/if}
{/if}

{#if data.safeMode}
	<p class="error" role="alert">
		<strong>Notfallmodus (SETTINGS_SAFE_MODE):</strong> Werte von hier werden gerade ignoriert, es gelten nur die
		Umgebungsvariablen. Zum Beenden die Variable entfernen und neu starten.
	</p>
{/if}

{#if data.step !== null && data.step >= total}
	<section class="card stack done">
		<h1>Fertig eingerichtet</h1>
		<p>Die Rezeptkiste ist bereit. Als Nächstes:</p>
		<ul>
			<li><a href="/neu">Erstes Rezept anlegen</a> – Foto, PDF, Webseite oder von Hand</li>
			<li><a href="/einladen">Familienmitglieder einladen</a></li>
			<li><a href="/verwaltung/einstellungen">Alle Einstellungen</a> jederzeit ändern</li>
		</ul>
		<a class="button primary" href="/?willkommen=1">Zur Rezeptkiste</a>
	</section>
{/if}

{#each sections as s (s.id)}
	<section class="card stack" id={s.id}>
		<h2>{s.title}</h2>
		<p class="intro">{s.intro}</p>
		{#if s.id === 'pocketid'}
			<p class="callback">
				Rückruf-Adresse für den Anbieter:<br /><code>{data.callbackUrl}</code>
			</p>
			{#if data.fields.OIDC_ISSUER.set && data.fields.OIDC_CLIENT_ID.set && !data.linked}
				<p class="muted">Dein Konto ist noch nicht verknüpft: <a href="/profil">Mein Profil → mit dem Anbieter verknüpfen</a>.</p>
			{/if}
		{/if}

		<form method="POST" action="?/save" use:enhance={() => ({ update }) => update({ reset: false })}>
			<input type="hidden" name="section" value={s.id} />
			{#if data.step !== null}<input type="hidden" name="weiter" value={stepUrl(data.step + 1)} />{/if}
			<div class="fields">
				{#each s.fields.filter(visible) as f (f.key)}
					{@const st = data.fields[f.key]}
					<input type="hidden" name="__field" value={f.key} />
					<div class="field">
						{#if f.type === 'bool'}
							<label class="check">
								<input
									type="checkbox"
									name={f.key}
									value="1"
									checked={vals[f.key] === '1'}
									onchange={(e) => (vals[f.key] = e.currentTarget.checked ? '1' : '')}
								/>
								<span>{f.label}</span>
							</label>
						{:else}
							{#if f.type === 'multi'}<span class="label">{f.label}</span>{:else}<label for="f-{f.key}">{f.label}</label>{/if}
							{#if f.type === 'multi'}
								<div class="multi" id="f-{f.key}" role="group" aria-label={f.label}>
									{#each f.options ?? [] as o (o.value)}
										<label class="check">
											<input type="checkbox" name={f.key} value={o.value} checked={st.value.split(',').includes(o.value)} />
											<span>{o.label}</span>
										</label>
									{/each}
								</div>
							{:else if f.type === 'select'}
								<select id="f-{f.key}" name={f.key} value={vals[f.key]} onchange={(e) => (vals[f.key] = e.currentTarget.value)}>
									{#each f.options ?? [] as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
								</select>
							{:else if f.type === 'secret' || f.type === 'password'}
								<PasswordInput
									id="f-{f.key}"
									name={f.key}
									autocomplete="new-password"
									placeholder={st.set ? 'gesetzt – leer lassen zum Behalten' : ''}
								/>
							{:else}
								<input
									id="f-{f.key}"
									name={f.key}
									type={f.type === 'number' ? 'number' : f.type === 'url' ? 'url' : 'text'}
									value={st.value}
									placeholder={f.placeholder ?? f.fallback ?? ''}
									inputmode={f.type === 'number' ? 'numeric' : undefined}
								/>
							{/if}
						{/if}
						{#if f.help}<small class="muted">{f.help}</small>{/if}
						{#if f.link}
							<a class="ext" href={f.link.href} target="_blank" rel="noopener noreferrer">{f.link.label} ↗</a>
						{/if}
						<small class="source">
							{#if (f.type === 'secret' || f.type === 'password') && st.set}<span class="badge">gesetzt</span>{/if}
							{#if st.source === 'verwaltung'}
								hier gespeichert ·
								<button class="link underline" formaction="?/reset" name="reset" value={f.key}>
									{st.envSet ? 'auf Konfiguration zurücksetzen' : 'zurücksetzen'}
								</button>
							{:else if st.source === 'konfiguration'}
								aus der Konfiguration (Umgebungsvariable {f.key})
							{/if}
							{#if (f.type === 'secret' || f.type === 'password') && st.set}
								<label class="clear"><input type="checkbox" name="{f.key}__clear" value="1" /> entfernen</label>
							{/if}
						</small>
					</div>
				{/each}
			</div>
			{#if form?.section === s.id}
				{#if form.error}<p class="error" role="alert">{form.error}</p>{/if}
				{#if 'saved' in form}<p class="ok" role="status">{form.saved ? 'Gespeichert.' : 'Nichts geändert.'}</p>{/if}
				{#if 'reset' in form}<p class="ok" role="status">„{form.reset}“ zurückgesetzt.</p>{/if}
			{/if}
			<div class="actions">
				{#if data.step === null}
					<button class="primary">Speichern</button>
				{:else}
					{#if data.step > 0}<a class="button" href={stepUrl(data.step - 1)}>Zurück</a>{/if}
					<a class="button" href={stepUrl(data.step + 1)}>Überspringen</a>
					<button class="primary">Speichern und weiter</button>
				{/if}
			</div>
		</form>
	</section>
{/each}

<style>
	.back {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}
	h1 {
		margin: 0.25rem 0 0.5rem;
	}
	section {
		margin-top: 1rem;
	}
	.steps {
		margin: 0;
		font-weight: 600;
	}
	.welcome {
		margin: 0.5rem 0;
	}
	.intro {
		margin: 0;
	}
	.callback code {
		overflow-wrap: anywhere;
		user-select: all;
	}
	.fields {
		display: grid;
		gap: 1rem;
		margin: 1rem 0;
	}
	.field {
		display: grid;
		gap: 0.3rem;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 600;
		min-height: 44px;
	}
	.multi .check {
		font-weight: 400;
		font-size: 1rem;
	}
	.label {
		font-weight: 600;
		font-size: 0.95rem;
	}
	.multi {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: 0.35rem 1rem;
	}
	.check input {
		width: 1.25rem;
		height: 1.25rem;
	}
	.source {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
		color: var(--muted, inherit);
		font-size: 0.85rem;
	}
	.source:empty {
		display: none;
	}
	.clear {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-weight: 400;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: flex-end;
	}
	.ext {
		justify-self: start;
		font-size: 0.92rem;
		font-weight: 600;
	}
	.ok {
		color: var(--accent);
		font-weight: 600;
	}
	.done ul {
		margin: 0;
		padding-left: 1.2rem;
	}
	.done li {
		margin-bottom: 0.4rem;
	}
</style>
