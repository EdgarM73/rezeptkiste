<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import { clockLabel, countdown, dateLabel, toHM } from '#lib/bake.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let b = $derived(data.bake);

	// Uhrzeiten nur im Browser (Zeitzone des Handys); vorher zeigt die Seite keine
	let now = $state(0);
	onMount(() => {
		now = Date.now();
		const t = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(t);
	});

	let cur = $derived(b.phases.find((p) => p.started_at !== null && p.done_at === null));
	let next = $derived(cur ? b.phases.find((p) => p.position > cur!.position) : undefined);
	let left = $derived(cur?.ends_at && now ? cur.ends_at - now : null);
	let due = $derived(left !== null && left <= 0);
	let progress = $derived(
		cur?.started_at && cur.ends_at && now ? Math.min(100, Math.max(0, ((now - cur.started_at) / (cur.ends_at - cur.started_at)) * 100)) : 0
	);
	// Voraussichtliche Zeiten der kommenden Phasen: hintereinander ab dem Ende der laufenden
	let planned = $derived.by(() => {
		const at = new Map<number, number>();
		let t = Math.max(now, cur?.ends_at ?? now);
		for (const p of b.phases) {
			if (p.started_at !== null) continue;
			at.set(p.position, t);
			t += p.seconds * 1000;
		}
		return { at, end: t };
	});

	let showTime = $state(false);
	let busy = $state(false);
	const busyEnhance: Parameters<typeof enhance>[1] = () => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
			showTime = false;
		};
	};
	let photoBusy = $state(false);
</script>

<svelte:head>
	<title>{due && cur ? `⏰ ${cur.label} ist fertig` : b.title} · Backen</title>
</svelte:head>

<p class="back"><a href={b.recipe_id ? `/rezept/${b.recipe_id}` : '/backen'}>← {b.title}</a></p>
<h1>{b.status === 'done' ? 'Backprotokoll' : 'Wird gebacken'}</h1>
{#if b.status === 'done'}
	<p class="muted sub">{b.title} · gebacken am {now ? dateLabel(b.finished_at ?? b.started_at) : ''}</p>
{/if}

{#if b.status === 'running'}
	{#if cur}
		<section class="card current">
			<p class="muted fine">Phase {cur.position + 1} von {b.phases.length}</p>
			<h2>{cur.label}</h2>
			{#if due}
				<p class="notice due" role="alert">⏰ Die Zeit ist um{next ? ` – weiter mit „${next.label}“?` : ' – alles erledigt?'}</p>
			{:else}
				<p class="big" aria-label="Restzeit">{left !== null ? countdown(left) : ' '}</p>
				<div class="bar" aria-hidden="true"><i style:width="{progress}%"></i></div>
				<p class="muted fine">{cur.ends_at && now ? `fertig um ${clockLabel(cur.ends_at, now)}` : ' '}</p>
			{/if}
			<div class="buttons">
				<button type="button" onclick={() => (showTime = !showTime)} aria-expanded={showTime}>Zeit ändern</button>
				<form method="POST" action="?/next" use:enhance={busyEnhance}>
					<button class="primary" disabled={busy}>{next ? `Weiter → ${next.label}` : 'Fertig'}</button>
				</form>
			</div>
			{#if showTime}
				<form method="POST" action="?/time" class="time" use:enhance={busyEnhance}>
					<label>
						Noch wie lange? (Stunden:Minuten)
						<input name="rest" value={left !== null && left > 0 ? toHM(left / 1000) : '0:30'} inputmode="numeric" autocomplete="off" />
					</label>
					<button disabled={busy}>Übernehmen</button>
				</form>
			{/if}
			{#if form && 'timeError' in form}<p class="error" role="alert">{form.timeError}</p>{/if}
		</section>
	{:else}
		<section class="card current">
			<h2>Alle Phasen erledigt 🍞</h2>
			<p class="muted">Ins Backprotokoll aufheben – mit Fotos und Notiz – oder einfach abschließen?</p>
			<div class="buttons">
				<form method="POST" action="?/finish" use:enhance>
					<input type="hidden" name="keep" value="1" />
					<button class="primary">Ins Backprotokoll</button>
				</form>
				<form method="POST" action="?/finish" use:enhance>
					<button>Abschließen ohne Protokoll</button>
				</form>
			</div>
		</section>
	{/if}
{/if}

<h2 class="sec">Ablauf</h2>
<ol class="card timeline">
	{#each b.phases as p (p.position)}
		{@const state = p.done_at !== null ? 'done' : p === cur ? 'now' : 'later'}
		{@const at = p.started_at ?? planned.at.get(p.position) ?? null}
		<li class={state}>
			<span class="tm">{at && now ? `${state === 'later' ? '~' : ''}${clockLabel(at, now)}` : ''}</span>
			<span class="what">{state === 'done' ? '✓' : state === 'now' ? '▶' : '·'} {p.label}</span>
		</li>
	{/each}
	{#if b.status === 'running' && now}
		<li class="later end"><span class="tm">~{clockLabel(planned.end, now)}</span><span class="what">fertig</span></li>
	{/if}
</ol>

<h2 class="sec">Fotos</h2>
<p class="muted fine hint">Zum Beispiel vom Glas mit dem Vorteig – damit du später weißt, welcher zu welchem Brot gehört.</p>
{#if b.photos.length}
	<ul class="photos">
		{#each b.photos as id (id)}
			<li>
				<a href="/foto/{id}/view" target="_blank" rel="noopener"><img src="/foto/{id}/thumb" alt="Foto zum Backvorgang" /></a>
				<form method="POST" action="?/removePhoto" use:enhance>
					<input type="hidden" name="id" value={id} />
					<button class="link remove" aria-label="Foto entfernen">✕</button>
				</form>
			</li>
		{/each}
	</ul>
{/if}
<form
	method="POST"
	action="?/photo"
	enctype="multipart/form-data"
	class="upload"
	use:enhance={() => {
		photoBusy = true;
		return async ({ update }) => {
			await update({ reset: true });
			photoBusy = false;
		};
	}}
>
	{#each [['bake-camera', true], ['bake-gallery', false]] as [id, cam] (id)}
		<input
			id={String(id)}
			name="photo"
			type="file"
			accept="image/*"
			capture={cam ? 'environment' : undefined}
			class="visually-hidden"
			onchange={(e) => e.currentTarget.files?.length && e.currentTarget.form?.requestSubmit()}
		/>
	{/each}
	{#if photoBusy}
		<span class="button small" aria-disabled="true">Wird hochgeladen …</span>
	{:else}
		<label for="bake-camera" class="button small">📷 Foto</label>
		<label for="bake-gallery" class="button small">🖼 Aus Galerie</label>
	{/if}
</form>
{#if form && 'photoError' in form}<p class="error" role="alert">{form.photoError}</p>{/if}

<h2 class="sec">Notiz</h2>
<form method="POST" action="?/note" class="note" use:enhance={() => async ({ update }) => update({ reset: false })}>
	<textarea name="note" rows="3" maxlength="2000" placeholder="z. B. 10 Min. länger gegart, Kruste etwas zu dunkel">{b.note ?? ''}</textarea>
	<div class="row">
		<button class="small">Notiz speichern</button>
		{#if form && 'noteOk' in form}<span class="ok" role="status">✓ Gespeichert</span>{/if}
	</div>
</form>

<form
	method="POST"
	action="?/finish"
	class="drop"
	onsubmit={(e) => !confirm(b.status === 'done' ? 'Diesen Eintrag aus dem Backprotokoll löschen?' : 'Backvorgang abbrechen und löschen?') && e.preventDefault()}
>
	<button class="link danger">{b.status === 'done' ? 'Aus dem Backprotokoll löschen' : 'Backvorgang abbrechen'}</button>
</form>

<style>
	.back {
		margin: 0 0 0.5rem;
	}
	h1 {
		margin-bottom: 0.25rem;
	}
	.sub {
		margin-top: 0;
	}
	.current {
		text-align: center;
		margin-top: 1rem;
		max-width: 40rem;
	}
	.current h2 {
		margin: 0.1rem 0 0;
	}
	.current .fine {
		margin: 0;
	}
	.fine {
		font-size: 0.9rem;
	}
	.big {
		font-size: clamp(2.6rem, 12vw, 3.6rem);
		font-weight: 700;
		color: var(--accent);
		margin: 0.4rem 0 0;
		font-variant-numeric: tabular-nums;
		line-height: 1.1;
	}
	.bar {
		height: 8px;
		background: var(--border);
		border-radius: 4px;
		overflow: hidden;
		margin: 0.75rem 0 0.4rem;
	}
	.bar i {
		display: block;
		height: 100%;
		background: var(--accent);
	}
	.due {
		margin: 0.9rem 0 0;
		font-weight: 600;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: center;
		margin-top: 1rem;
	}
	.buttons form {
		display: contents;
	}
	.time {
		display: flex;
		gap: 0.5rem;
		align-items: end;
		justify-content: center;
		flex-wrap: wrap;
		margin-top: 0.9rem;
		text-align: left;
	}
	.time input {
		width: 8rem;
	}
	.sec {
		font-size: 1.05rem;
		margin: 1.5rem 0 0.5rem;
	}
	.timeline {
		list-style: none;
		margin: 0;
		padding: 0.5rem 1rem;
		max-width: 40rem;
	}
	/* Uhrzeit-Spalte so breit wie die längste („morgen 06:25“), nicht fest */
	.timeline {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.35rem 0.9rem;
	}
	.timeline li {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		align-items: baseline;
	}
	.tm {
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.done .what {
		color: var(--muted);
	}
	li.now .what {
		font-weight: 700;
		color: var(--accent);
	}
	.later .what {
		color: var(--muted);
	}
	.end .what {
		font-style: italic;
	}
	.hint {
		margin: -0.25rem 0 0.6rem;
	}
	.photos {
		list-style: none;
		padding: 0;
		margin: 0 0 0.6rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.photos li {
		position: relative;
	}
	.photos img {
		width: 96px;
		height: 96px;
		object-fit: cover;
		border-radius: 8px;
	}
	.remove {
		position: absolute;
		top: 0;
		right: 0;
		min-height: 32px;
		min-width: 32px;
		background: var(--surface);
		border-radius: 0 8px 0 8px;
		color: var(--text);
	}
	.upload {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.note {
		display: grid;
		gap: 0.5rem;
		max-width: 40rem;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.ok {
		color: var(--ok);
	}
	.drop {
		margin-top: 1.5rem;
	}
	.drop .danger {
		color: var(--danger);
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
