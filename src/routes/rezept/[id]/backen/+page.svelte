<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import { clockLabel, parseHM, toHM } from '#lib/bake.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	let rows = $state(data.phases.map((p) => ({ ...p, on: true, value: toHM(p.seconds) })));
	let now = $state(0);
	onMount(() => {
		now = Date.now();
		const t = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(t);
	});
	// Wann ist alles durch? Nur mit gültigen Zeiten
	let total = $derived(rows.reduce((sum, r) => sum + (r.on ? (parseHM(r.value) ?? 0) : 0), 0));
	let invalid = $derived(rows.some((r) => r.on && parseHM(r.value) === null));
	let busy = $state(false);
</script>

<svelte:head><title>Backen starten · {data.recipe.title}</title></svelte:head>

<p class="back"><a href="/rezept/{data.recipe.id}">← {data.recipe.title}</a></p>
<h1>Backen starten</h1>

{#if !rows.length}
	<p class="card">In den Schritten dieses Rezepts stehen keine Zeiten – daraus lassen sich keine Phasen bilden.</p>
{:else}
	<p class="muted intro">Die Phasen und Zeiten stammen aus den Schritten. Passe sie an oder nimm den Haken weg, um eine Phase zu überspringen.</p>
	<form
		method="POST"
		class="stack"
		use:enhance={() => {
			busy = true;
			return async ({ update }) => {
				await update();
				busy = false;
			};
		}}
	>
		<ol class="card phases">
			{#each rows as row (row.step)}
				<li class:off={!row.on}>
					<label class="check">
						<input type="checkbox" name="an-{row.step}" value="1" bind:checked={row.on} />
						<span class="n" aria-hidden="true">{row.step}</span>
						<span class="label">{row.label}</span>
					</label>
					<label class="dur">
						<span class="visually-hidden">Dauer für {row.label} (Stunden:Minuten)</span>
						<input
							name="dauer-{row.step}"
							bind:value={row.value}
							inputmode="numeric"
							autocomplete="off"
							disabled={!row.on}
							aria-invalid={row.on && parseHM(row.value) === null}
						/>
						<span class="unit" aria-hidden="true">h</span>
					</label>
				</li>
			{/each}
		</ol>
		{#if invalid}
			<p class="error" role="alert">Dauer bitte als Stunden:Minuten angeben, z. B. 4:30.</p>
		{:else if total && now}
			<p class="eta">Start jetzt → <strong>fertig {clockLabel(now + total * 1000, now)}</strong></p>
		{/if}
		{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
		<button class="primary" disabled={busy || invalid || !total}>🍞 Backen starten</button>
	</form>
{/if}

<style>
	.back {
		margin: 0 0 0.5rem;
	}
	.intro {
		margin-top: 0;
	}
	.stack {
		display: grid;
		gap: 0.9rem;
		max-width: 40rem;
	}
	.phases {
		list-style: none;
		margin: 0;
		padding: 0.25rem 1rem;
	}
	.phases li {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.5rem 0;
		border-bottom: 1px dashed var(--border);
	}
	.phases li:last-child {
		border-bottom: 0;
	}
	.check {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-weight: 400;
		min-height: 44px;
		cursor: pointer;
	}
	.check input {
		width: 1.3rem;
		min-height: 0;
		height: 1.3rem;
		flex: none;
		accent-color: var(--accent);
	}
	.n {
		display: inline-grid;
		place-items: center;
		width: 1.6rem;
		height: 1.6rem;
		flex: none;
		border-radius: 50%;
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 700;
		font-size: 0.85rem;
	}
	.off .label {
		text-decoration: line-through;
		color: var(--muted);
	}
	.dur {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		flex: none;
	}
	.dur input {
		width: 5rem;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.dur input[aria-invalid='true'] {
		border-color: var(--danger);
	}
	.unit {
		color: var(--muted);
	}
	.eta {
		margin: 0;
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
