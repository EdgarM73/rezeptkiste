<script lang="ts">
	import { onMount } from 'svelte';
	import { dateLabel } from '#lib/bake.ts';
	import BakeTile from '#lib/components/BakeTile.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let now = $state(0);
	onMount(() => {
		now = Date.now();
		const t = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(t);
	});
</script>

<svelte:head><title>Backen · Rezeptkiste</title></svelte:head>

<h1>Backen</h1>
{#if data.running.length}
	<h2 class="sec">Wird gerade gebacken</h2>
	<ul class="bakes">
		{#each data.running as b (b.id)}<li><BakeTile bake={b} {now} /></li>{/each}
	</ul>
{:else if !data.filtered}
	<p class="muted">Gerade läuft nichts. Einen Backvorgang startest du bei einem Rezept mit „🍞 Backen“.</p>
{/if}

<h2 class="sec">Backprotokoll{#if data.filtered && data.log[0]}: {data.log[0].title}{/if}</h2>
{#if data.log.length}
	<ul class="card log">
		{#each data.log as b (b.id)}
			<li>
				<a href="/backen/{b.id}">
					{#if b.photos.length}<img src="/foto/{b.photos.at(-1)}/thumb" alt="" loading="lazy" />{/if}
					<span>
						<strong>{b.title}</strong>
						<small class="muted">{now ? dateLabel(b.finished_at ?? b.started_at) : ''}{b.photos.length ? ` · ${b.photos.length} ${b.photos.length === 1 ? 'Foto' : 'Fotos'}` : ''}</small>
						{#if b.note}<small class="note">{b.note}</small>{/if}
					</span>
				</a>
			</li>
		{/each}
	</ul>
	{#if data.filtered}<p><a href="/backen">Alle Backvorgänge</a></p>{/if}
{:else}
	<p class="muted">Noch nichts aufgehoben. Nach dem Backen kannst du einen Backvorgang mit Fotos und Notiz ins Protokoll übernehmen.</p>
{/if}

<style>
	.sec {
		font-size: 1.1rem;
		margin: 1.25rem 0 0.6rem;
	}
	.bakes {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
		gap: 0.6rem;
	}
	.log {
		list-style: none;
		margin: 0;
		padding: 0.25rem 1rem;
	}
	.log li + li {
		border-top: 1px dashed var(--border);
	}
	.log a {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		padding: 0.6rem 0;
		color: inherit;
		text-decoration: none;
	}
	.log img {
		width: 56px;
		height: 56px;
		object-fit: cover;
		border-radius: 8px;
		flex: none;
	}
	.log span {
		display: grid;
		gap: 0.1rem;
		min-width: 0;
	}
	.log strong {
		font-family: var(--serif);
	}
	.note {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
