<script lang="ts">
	import { t, uiLang } from '#lib/i18n/t.ts';
	import { msg } from '#lib/i18n/messages.ts';
	import { settingSections } from '#lib/i18n/settings.ts';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import type { SettingField } from '#lib/settings-schema.ts';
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
	// Abschnitte ausgeschalteter Funktionen ausblenden (auch in der Ersteinrichtung)
	let all = $derived(settingSections(uiLang()).filter((x) => !data.hiddenSections.includes(x.id)));
	let total = $derived(all.length);
	let sections = $derived(data.step !== null ? all.slice(data.step, data.step + 1) : all.filter((x) => x.id === data.section));
	let single = $derived(data.step === null ? sections[0] : undefined);
	// Ohne Abschnitt: alte Links wie …/einstellungen#mealie zur Unterseite, sonst zum ersten Abschnitt
	onMount(() => {
		if (data.step !== null || data.section) return;
		const wanted = location.hash.slice(1);
		const target = all.find((x) => x.id === wanted) ?? all[0];
		if (target) goto(`/verwaltung/einstellungen/${target.id}`, { replaceState: true });
	});
	const stepUrl = (n: number) => `/verwaltung/einstellungen?einrichtung=1&schritt=${n}`;
</script>

<svelte:head><title>{data.step !== null ? t('set.setup') : (single?.title ?? t('admin.settings'))} · {t('nav.admin')} · Rezeptkiste</title></svelte:head>

{#if data.step === null}
	<h1>{single?.title ?? t('admin.settings')}</h1>
	{#if !single}
		<ul class="fallback">
			{#each all as x (x.id)}<li><a href="/verwaltung/einstellungen/{x.id}">{x.title}</a></li>{/each}
		</ul>
	{/if}
{:else if data.step < total}
	<p class="steps muted">{t('set.step', data.step + 1, total)}</p>
	{#if data.step === 0}
		<div class="notice welcome">
			<strong>{t('set.welcome')}</strong>
			{t('set.welcomeText')}
			<em>{t('set.welcomePath')}</em>{t('set.welcomeAfter')}
		</div>
	{/if}
{/if}

{#if data.safeMode}
	<p class="error" role="alert">
		<strong>{t('set.safeMode')}</strong> {t('set.safeModeText')}
	</p>
{/if}

{#if data.step !== null && data.step >= total}
	<section class="card stack done">
		<h1>{t('set.done')}</h1>
		<p>{t('set.ready')}</p>
		<ul>
			<li><a href="/neu">{t('set.firstRecipe')}</a> {t('set.firstRecipeHow')}</li>
			<li><a href="/einladen">{t('set.inviteFamily')}</a></li>
			<li><a href="/verwaltung">{t('set.allSettings')}</a> {t('set.anytime')}</li>
		</ul>
		<a class="button primary" href="/?willkommen=1">{t('set.toApp')}</a>
	</section>
{/if}

{#each sections as s (s.id)}
	<section class="card stack" id={s.id}>
		{#if !single}<h2>{s.title}</h2>{/if}
		<p class="intro">{s.intro}</p>
		{#if s.id === 'oeffentlich' && data.publicOn}
			<p>
				{t('admin.publicOn')} <a href="/oeffentlich">/oeffentlich</a>. {t('admin.publicNoEdit')}
			</p>
		{/if}
		{#if s.id === 'pocketid'}
			<p class="callback">
				{t('set.callback')}<br /><code>{data.callbackUrl}</code>
			</p>
			{#if data.fields.OIDC_ISSUER.set && data.fields.OIDC_CLIENT_ID.set && !data.linked}
				<p class="muted">{t('set.notLinked')} <a href="/profil">{t('set.linkPath')}</a>.</p>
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
									placeholder={st.set ? t('set.keep') : ''}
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
							{#if (f.type === 'secret' || f.type === 'password') && st.set}<span class="badge">{t('set.set')}</span>{/if}
							{#if st.source === 'verwaltung'}
								{t('set.savedHere')} ·
								<button class="link underline" formaction="?/reset" name="reset" value={f.key}>
									{st.envSet ? t('set.resetToEnv') : t('set.reset')}
								</button>
							{:else if st.source === 'konfiguration'}
								{t('set.fromEnv', f.key)}
							{/if}
							{#if (f.type === 'secret' || f.type === 'password') && st.set}
								<label class="clear"><input type="checkbox" name="{f.key}__clear" value="1" /> {t('set.remove')}</label>
							{/if}
						</small>
					</div>
				{/each}
			</div>
			{#if form?.section === s.id}
				{#if form.error}<p class="error" role="alert">{msg(uiLang(), form.error)}</p>{/if}
				{#if 'saved' in form}<p class="ok" role="status">{form.saved ? t('set.saved') : t('set.unchanged')}</p>{/if}
				{#if 'reset' in form}<p class="ok" role="status">{t('set.wasReset', form.reset ?? '')}</p>{/if}
			{/if}
			<div class="actions">
				{#if data.step === null}
					<button class="primary">{t('common.save')}</button>
				{:else}
					{#if data.step > 0}<a class="button" href={stepUrl(data.step - 1)}>{t('common.back')}</a>{/if}
					<a class="button" href={stepUrl(data.step + 1)}>{t('set.skip')}</a>
					<button class="primary">{t('set.saveNext')}</button>
				{/if}
			</div>
		</form>
	</section>
	{#if s.id === 'mealie' && data.step === null}
		<section class="card mealie">
			<h2>{t('admin.mealie')}</h2>
			{#if form?.section === 'mealie' && form.error}<p class="error" role="alert">{msg(uiLang(), form.error)}</p>{/if}
			{#if data.mealie}
				<p class="intro">{t('admin.mealieBefore')}<code>{data.mealie.host}</code>{t('admin.mealieAfter')}</p>
				{#if data.mealie.running}
					<p class="muted"><strong>{t('admin.running')}</strong> {t('admin.reloadLater')}</p>
					{#if data.mealie.last?.status === 'done' && data.mealie.last.total}<p class="muted">{t('admin.mealieSoFar', data.mealie.last.imported, data.mealie.last.total)}</p>{/if}
				{:else}
					{#if data.mealie.last}
						{#if data.mealie.last.status === 'done'}<p class="muted">
							{t('admin.mealieLast', data.mealie.last.imported, data.mealie.last.total, data.mealie.last.failed ?? 0)}
						</p>{/if}
						{#if data.mealie.last.lastError}<p class="error">{t('admin.lastError', data.mealie.last.lastError)}</p>{/if}
					{/if}
					<form method="POST" action="?/mealie">
						<button>{data.mealie.last ? t('admin.mealieNew') : t('admin.mealieAll')}</button>
					</form>
				{/if}
			{:else}
				<p class="muted">{t('admin.mealieSetupAbove')}</p>
			{/if}
		</section>
	{/if}
{/each}

<style>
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
	.mealie {
		display: grid;
		gap: 0.75rem;
	}
	.mealie h2,
	.mealie p {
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
