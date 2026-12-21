<script lang="ts">
	import { t, uiLang } from '#lib/i18n/t.ts';
	import { msg } from '#lib/i18n/messages.ts';
	/** Backup einspielen: Datei in Stücken hochladen (Größengrenzen von App und Proxy), dann einspielen. */
	const CHUNK = 16 * 1024 * 1024;

	let file: File | null = $state(null);
	let confirmText = $state('');
	let busy = $state(false);
	let progress = $state(0);
	let phase = $state('');
	let error = $state('');
	let done: { recipes: number; photos: number } | null = $state(null);

	const mb = (n: number) => `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;

	async function readError(res: Response) {
		try {
			const j = await res.json();
			return msg(uiLang(), j.error ?? j.message) || t('backup.httpError', res.status);
		} catch {
			return t('backup.httpError', res.status);
		}
	}

	async function start() {
		if (!file) return;
		busy = true;
		error = '';
		progress = 0;
		try {
			let id: string | null = null;
			phase = t('backup.uploading');
			for (let offset = 0; offset < file.size; offset += CHUNK) {
				const q = new URLSearchParams({ offset: String(offset) });
				if (id) q.set('id', id);
				const res = await fetch(`/verwaltung/backup/hochladen?${q}`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/octet-stream' },
					body: file.slice(offset, offset + CHUNK)
				});
				if (!res.ok) throw new Error(await readError(res));
				id = (await res.json()).id;
				progress = Math.min(1, (offset + CHUNK) / file.size);
			}
			phase = t('backup.applying');
			const res = await fetch('/verwaltung/backup/einspielen', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id, confirm: confirmText.trim() })
			});
			const j = await res.json().catch(() => ({}));
			if (!res.ok || !j.ok) throw new Error(j.error ? msg(uiLang(), j.error) : t('backup.httpError', res.status));
			done = { recipes: j.recipes, photos: j.photos };
		} catch (err) {
			error = err instanceof Error ? err.message : t('backup.failed');
		} finally {
			busy = false;
			phase = '';
		}
	}
</script>

{#if done}
	<div class="notice" role="status">
		<strong>{t('backup.done')}</strong>
		{t('backup.doneText', done.recipes, done.photos)}
		<a class="button primary small" href="/login">{t('backup.relogin')}</a>
	</div>
{:else}
	<div class="stack restore">
		<label for="backup-file">{t('backup.file')}</label>
		<input
			id="backup-file"
			type="file"
			accept=".tar,application/x-tar"
			disabled={busy}
			onchange={(e) => {
				file = e.currentTarget.files?.[0] ?? null;
				error = '';
			}}
		/>
		{#if file}<small class="muted">{file.name} · {mb(file.size)}</small>{/if}
		<label for="backup-confirm"><span>{t('backup.confirmBefore')}<strong>{t('backup.confirmWord')}</strong>{t('backup.confirmAfter')}</span></label>
		<input id="backup-confirm" bind:value={confirmText} autocomplete="off" autocapitalize="characters" spellcheck="false" disabled={busy} />
		{#if busy}
			<progress max="100" value={phase === t('backup.uploading') ? Math.round(progress * 100) : undefined} aria-label={phase}></progress>
			<small class="muted">{phase} … {phase === t('backup.uploading') ? `${Math.round(progress * 100)} %` : ''}</small>
		{/if}
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<div>
			<button class="danger" disabled={busy || !file || confirmText.trim() !== t('backup.confirmWord')} onclick={start}>{t('backup.restore')}</button>
		</div>
	</div>
{/if}

<style>
	.restore {
		margin-top: 0.5rem;
	}
	progress {
		width: 100%;
		accent-color: var(--accent);
	}
	.notice .button {
		margin-left: 0.5rem;
	}
</style>
