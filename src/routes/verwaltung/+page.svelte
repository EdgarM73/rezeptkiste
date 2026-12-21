<script lang="ts">
	import { onMount } from 'svelte';
	import BackupRestore from '#lib/components/BackupRestore.svelte';
	import ShareLink from '#lib/components/ShareLink.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	// Uhrzeiten erst im Browser formatieren – in seiner Zeitzone, nicht in der des Servers
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const dateTime = (iso: string | null) =>
		iso && mounted ? new Date(iso).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) : '';
	function since(iso: string) {
		const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
		if (min < 60) return `${min} min`;
		const h = Math.floor(min / 60);
		if (h < 48) return `${h} h ${min % 60} min`;
		return `${Math.floor(h / 24)} Tagen`;
	}
	const bytes = (n: number) =>
		n >= 1024 ** 3
			? `${(n / 1024 ** 3).toLocaleString('de-DE', { maximumFractionDigits: 1 })} GB`
			: n >= 1024 ** 2
				? `${Math.round(n / 1024 ** 2).toLocaleString('de-DE')} MB`
				: `${Math.max(1, Math.round(n / 1024)).toLocaleString('de-DE')} KB`;
	const JOB_LABEL: Record<string, string> = {
		extract: 'Erkennung',
		import: 'Übernahme',
		classify: 'Einordnen',
		mealie: 'Mealie-Abgleich',
		translate: 'Übersetzung'
	};
	const n = (v: number, one: string, many: string) => `${v.toLocaleString('de-DE')} ${v === 1 ? one : many}`;
	const date = (s: string | null) => (s ? new Date(s + 'Z').toLocaleDateString('de-DE') : '–');
	let withoutPassword = $derived(data.accounts.filter((a) => !a.has_password && !a.disabled).length);
</script>

<svelte:head><title>Verwaltung · Rezeptkiste</title></svelte:head>

<h1>Verwaltung</h1>

<a class="card settings-link" href="/verwaltung/einstellungen">
	<strong>Einstellungen</strong>
	<span class="muted">Rezept-Erkennung, Anmeldung, PocketID, öffentliche Seite, Mealie</span>
</a>

{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

{#if form?.created}
	<section class="stack created">
		<h2>{form.created.kind === 'reset' ? `Passwort-Reset für ${form.created.name}` : `Einladung für ${form.created.name}`}</h2>
		<p class="muted">
			{form.created.kind === 'reset'
				? `Mit diesem Link legt ${form.created.name} ein neues Passwort fest (gültig ${form.created.days} Tage). Ältere Reset-Links verfallen.`
				: `${form.created.name} hat noch kein eigenes Passwort. Mit diesem Link wird eins festgelegt; die bisherigen Rezepte bleiben bei ${form.created.name} (gültig ${form.created.days} Tage).`}
		</p>
		<ShareLink
			url={form.created.url}
			code={form.created.code}
			title={form.created.kind === 'reset' ? 'Neues Passwort für die Rezeptkiste' : 'Einladung zur Rezeptkiste'}
			text={form.created.kind === 'reset'
				? `Hallo ${form.created.name}! Hier kannst du ein neues Passwort für die Rezeptkiste festlegen:`
				: `Hallo ${form.created.name}! Hier ist dein Zugang zur Rezeptkiste – einfach öffnen und ein Passwort festlegen:`}
		/>
	</section>
{/if}

<section>
	<h2>Personen</h2>
	<ul class="people">
		{#each data.accounts as a (a.id)}
			<li class="card" class:off={a.disabled}>
				<div class="who">
					<strong>{a.name}</strong>
					{#if a.role === 'admin'}<span class="badge">Admin</span>{/if}
					{#if a.disabled}<span class="badge error">gesperrt</span>{:else if data.oidcOnly && !a.has_oidc}<span class="badge processing">nicht verknüpft – kein Zugang</span>{:else if !a.has_password}<span class="badge processing">kein eigenes Passwort</span>{/if}
					{#if a.has_oidc}<span class="badge">PocketID</span>{/if}
					{#if a.id === data.me}<span class="muted">(du)</span>{/if}
					<div class="muted small">
						{a.recipes} {a.recipes === 1 ? 'Rezept' : 'Rezepte'} · zuletzt da {date(a.last_seen_at)}
					</div>
				</div>
				<div class="actions">
					{#if !a.disabled && !data.oidcOnly}
						<form method="POST" action="?/code">
							<input type="hidden" name="id" value={a.id} />
							<button class="small">{a.has_password ? 'Passwort-Reset' : 'Einladen'}</button>
						</form>
					{/if}
					{#if a.has_password && !a.disabled}
						<form method="POST" action="?/role">
							<input type="hidden" name="id" value={a.id} />
							<button class="small">{a.role === 'admin' ? 'Admin entziehen' : 'Zum Admin machen'}</button>
						</form>
					{/if}
					{#if a.id !== data.me}
						<form method="POST" action="?/disable" onsubmit={(e) => !a.disabled && !confirm(`${a.name} sperren? Alle Sitzungen werden sofort beendet.`) && e.preventDefault()}>
							<input type="hidden" name="id" value={a.id} />
							<button class="small" class:danger={!a.disabled}>{a.disabled ? 'Entsperren' : 'Sperren'}</button>
						</form>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	{#if data.oidcOnly}
		<p class="muted">
			Anmelden geht nur über {data.oidcOnly}.
			{data.oidcAutoCreate
				? `Neue Personen bekommen beim ersten Login automatisch ein Konto – wer hinein darf, regelst du in ${data.oidcOnly}.`
				: `Neue Personen kommen nur hinein, wenn OIDC_AUTO_CREATE gesetzt ist.`}
		</p>
	{:else}
		<p><a class="button" href="/einladen">+ Neue Person einladen</a></p>
	{/if}
</section>

{#if !data.oidcOnly}<section class="card stack">
	<h2>Gemeinsames Familien-Passwort</h2>
	{#if !data.sharedSet}
		<p class="muted">Keins festgelegt – anmelden geht nur mit eigenem Konto. Festlegen unter <a href="/verwaltung/einstellungen#anmeldung">Einstellungen</a>.</p>
	{:else if data.shared}
		<p>
			Ist noch <strong>aktiv</strong>: Wer es kennt, kann sich mit jedem Namen anmelden, der noch kein eigenes Passwort hat.
			{#if withoutPassword}Noch {withoutPassword} {withoutPassword === 1 ? 'Person nutzt' : 'Personen nutzen'} es – lade sie vorher über „Einladen“ ein.{/if}
		</p>
		<form method="POST" action="?/shared" onsubmit={(e) => !confirm('Gemeinsames Passwort abschalten? Wer kein eigenes Passwort hat, wird abgemeldet.') && e.preventDefault()}>
			<input type="hidden" name="on" value="0" />
			<button class="danger">Abschalten</button>
		</form>
	{:else}
		<p>Ist <strong>abgeschaltet</strong>. Anmelden geht nur noch mit eigenem Passwort.</p>
		<form method="POST" action="?/shared">
			<input type="hidden" name="on" value="1" />
			<button>Wieder einschalten</button>
		</form>
	{/if}
</section>{/if}

<section class="card stack">
	<h2>Öffentliche Rezeptseite</h2>
	{#if data.publicPage}
		<p>
			Alle fertigen und zu prüfenden Rezepte sind ohne Anmeldung lesbar unter
			<a href="/oeffentlich">/oeffentlich</a> –
			{data.publicPage === 'none' ? 'ohne Fotos' : data.publicPage === 'dish' ? 'mit Fotos vom fertigen Gericht' : 'mit allen Fotos, auch denen der Vorlagen'}.
			Bearbeiten geht dort nicht, Namen der Familienmitglieder erscheinen nicht.
		</p>
		<p class="muted">Ändern oder ausschalten unter <a href="/verwaltung/einstellungen#oeffentlich">Einstellungen</a>.</p>
	{:else}
		<p class="muted">
			Aus. Unter <a href="/verwaltung/einstellungen#oeffentlich">Einstellungen</a> lassen sich alle Rezepte ohne Anmeldung
			unter /oeffentlich lesbar machen, auf Wunsch mit Fotos.
		</p>
	{/if}
</section>

<section class="card stack">
	<h2>Aus Mealie übernehmen</h2>
	{#if data.mealie}
		<p>
			Holt alle Rezepte aus Mealie (<code>{data.mealie.host}</code>) samt Bild und legt sie hier als „zu prüfen“
			an – ohne KI. Schon übernommene Rezepte werden übersprungen, auch wenn sie hier inzwischen gelöscht sind.
			Mealie selbst bleibt unverändert.
		</p>
		{#if data.mealie.running}
			<p class="muted"><strong>Läuft gerade …</strong> Seite später neu laden.</p>
			{#if data.mealie.last?.status === 'done' && data.mealie.last.total}<p class="muted">Bisher {data.mealie.last.imported} von {data.mealie.last.total} übernommen.</p>{/if}
		{:else}
			{#if data.mealie.last}
				{#if data.mealie.last.status === 'done'}<p class="muted">
					Letzter Abgleich: {data.mealie.last.imported} von {data.mealie.last.total} Rezepten übernommen{data.mealie.last
						.failed
						? `, ${data.mealie.last.failed} fehlgeschlagen`
						: ''}.
				</p>{/if}
				{#if data.mealie.last.lastError}<p class="error">Letzter Fehler: {data.mealie.last.lastError}</p>{/if}
			{/if}
			<form method="POST" action="?/mealie">
				<button>{data.mealie.last ? 'Neue Rezepte aus Mealie holen' : 'Rezepte aus Mealie übernehmen'}</button>
			</form>
		{/if}
	{:else}
		<p class="muted">
			Nicht eingerichtet. Adresse und API-Token (in Mealie unter <em>Profil → API-Tokens</em>) unter
			<a href="/verwaltung/einstellungen#mealie">Einstellungen</a> eintragen.
		</p>
	{/if}
</section>

<section class="card stack" id="backup">
	<h2>Backup</h2>
	<p>
		Lädt alles herunter – {data.backup.recipes} Rezepte, {data.backup.photos} Fotos, Konten und Einstellungen – als eine
		Datei (.tar). Gut aufheben: Sie enthält auch Passwort-Hashes. Hier gespeicherte API-Keys lassen sich nach dem
		Einspielen nur mit demselben <code>SESSION_SECRET</code> lesen.
	</p>
	<div><a class="button" href="/verwaltung/backup/herunterladen" download>Backup herunterladen</a></div>
	<details>
		<summary>Backup einspielen</summary>
		<p>
			Ersetzt <strong>alle</strong> Rezepte, Konten und Einstellungen durch den Stand aus dem Backup; Fotos werden
			ergänzt. Der jetzige Stand bleibt auf dem Server als Sicherheitskopie (<code>.backup/vorher-….db</code>) liegen.
			Danach sind alle abgemeldet. Kommt nach dem Einspielen niemand mehr hinein (z. B. andere PocketID-Daten im Backup),
			hilft <code>SETTINGS_SAFE_MODE=1</code> in der Konfiguration.
		</p>
		<BackupRestore />
	</details>
</section>

<section class="card stack">
	<h2>Gang und Kategorien</h2>
	<p>
		Kategorien kommen aus einer festen Liste in Gruppen (Ernährung, Küche, Hauptzutat, Art, Anlass). Neue Rezepte
		bekommen sie bei der Erkennung zusammen mit dem Gang. Ältere Rezepte kann die KI nachträglich einordnen – nur
		Titel, Zutaten und Zubereitung, ohne Fotos. Freie Schlagwörter bleiben dabei erhalten, ein schon gesetzter Gang
		auch. Korrigieren geht jederzeit beim Bearbeiten.
	</p>
	{#if data.classifying}
		<p class="muted"><strong>Läuft gerade …</strong> Seite später neu laden.</p>
	{:else if data.toClassify}
		<form method="POST" action="?/classify">
			<button>{data.toClassify} {data.toClassify === 1 ? 'Rezept' : 'Rezepte'} neu einordnen</button>
		</form>
		{#if data.classifyError}<p class="error">Letzter Versuch fehlgeschlagen: {data.classifyError}</p>{/if}
	{:else}
		<p class="muted">Alle Rezepte sind eingeordnet. ✓</p>
	{/if}
</section>

{#if data.languages.length > 1}
	<section class="card stack">
		<h2>Übersetzungen</h2>
		<p>
			Rezepte sollen auf {data.languages.join(', ')} vorliegen (ändern unter <a href="/verwaltung/einstellungen#sprachen">Einstellungen</a>).
			Neue und geänderte Rezepte übersetzt die KI von selbst. Ältere Rezepte und Rezepte für eine neu hinzugefügte Sprache
			übersetzt sie hier auf einen Klick – pro Rezept und Sprache eine Anfrage, nur Text, ohne Fotos.
		</p>
		{#if data.translating}
			<p class="muted"><strong>Läuft gerade …</strong> Seite später neu laden.</p>
		{:else if data.toTranslate}
			<form method="POST" action="?/translate">
				<button>{data.toTranslate} {data.toTranslate === 1 ? 'Rezept' : 'Rezepte'} übersetzen</button>
			</form>
			{#if data.translateError}<p class="error">Letzter Versuch fehlgeschlagen: {data.translateError}</p>{/if}
		{:else}
			<p class="muted">Alle Rezepte sind übersetzt. ✓</p>
		{/if}
	</section>
{/if}

{#if data.invites.length && !data.oidcOnly}
	<section>
		<h2>Einladungen und Reset-Links</h2>
		<ul class="people">
			{#each data.invites as i (i.id)}
				<li class="card">
					<div class="who">
						<strong>{i.person_name ?? i.name ?? 'ohne Namen'}</strong>
						<span class="badge {i.status === 'offen' ? 'processing' : ''}">{i.kind === 'reset' ? 'Reset' : 'Einladung'} · {i.status}</span>
						<div class="muted small">
							von {i.created_by ?? '–'} am {date(i.created_at)}{#if i.used_by}{' '}· eingelöst von {i.used_by}{:else if i.status === 'offen'}{' '}· gültig bis {date(i.expires_at)}{/if}
						</div>
					</div>
					{#if i.status === 'offen'}
						<form method="POST" action="?/revoke">
							<input type="hidden" name="id" value={i.id} />
							<button class="small">Zurückziehen</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<section class="card about">
	<h2>Über diese Installation</h2>
	<dl>
		<dt>Version</dt>
		<dd>
			<strong>{data.about.version}</strong>
			{#if data.about.commit}
				<span class="muted">(Commit {data.about.commit}{#if data.about.built && mounted}, gebaut {dateTime(data.about.built)}{/if})</span>
			{:else}
				<span class="muted">(Entwicklung)</span>
			{/if}
			<br /><a href="https://github.com/asautermeister/rezeptkiste/releases" target="_blank" rel="noopener">Alle Versionen und Änderungen</a>
		</dd>
		<dt>Läuft seit</dt>
		<dd>{#if mounted}{dateTime(data.about.startedAt)} <span class="muted">({since(data.about.startedAt)})</span>{/if}</dd>
		<dt>Rezept-Erkennung</dt>
		<dd>
			{data.about.extractor.label}{#if data.about.extractor.model}{' '}· {data.about.extractor.model}{/if}
			{#if data.about.extractor.detail}<br /><span class="muted">{data.about.extractor.detail}</span>{/if}
		</dd>
		<dt>Hintergrund</dt>
		<dd>
			{data.about.jobs.queued ? `${data.about.jobs.queued} in Arbeit` : 'nichts in Arbeit'} ·
			<span class:error-text={data.about.jobs.errors7d > 0}>{n(data.about.jobs.errors7d, 'Fehler', 'Fehler')} in 7 Tagen</span>
			{#if data.about.jobs.recentErrors.length}
				<details class="job-errors">
					<summary>{data.about.jobs.errors7d > data.about.jobs.recentErrors.length ? `Die letzten ${data.about.jobs.recentErrors.length} ansehen` : 'Ansehen'}</summary>
					<ul>
						{#each data.about.jobs.recentErrors as e (e.id)}
							<li>
								<span class="muted">{#if mounted}{dateTime(e.finishedAt)}{' · '}{/if}{JOB_LABEL[e.type] ?? e.type}</span>
								{#if e.recipeId}
									· <a href="/rezept/{e.recipeId}">{e.title || `Rezept ${e.recipeId}`}</a>
									{#if (e.type === 'extract' || e.type === 'import') && e.recipeStatus && e.recipeStatus !== 'error'}<span class="muted">(inzwischen {e.recipeStatus === 'processing' ? 'in Arbeit' : 'erledigt'})</span>{/if}
								{:else if e.type === 'extract' || e.type === 'import'}
									<span class="muted">· Rezept gelöscht</span>
								{/if}
								<br /><span class="error-text">{e.error}</span>
							</li>
						{/each}
					</ul>
				</details>
			{/if}
		</dd>
		<dt>Bestand</dt>
		<dd>
			{n(data.about.stock.recipes, 'Rezept', 'Rezepte')} · {n(data.about.stock.photos, 'Foto', 'Fotos')} ·
			{n(data.about.stock.persons, 'Person', 'Personen')}
		</dd>
		<dt>Speicher</dt>
		<dd>Fotos {bytes(data.about.storage.photos)} · Datenbank {bytes(data.about.storage.db)}</dd>
		<dt>Datenbank</dt>
		<dd>
			Schema-Version {data.about.schema.current}{#if data.about.schema.current !== data.about.schema.latest}
				<span class="error-text">(erwartet {data.about.schema.latest})</span>{/if}
		</dd>
		<dt>Anmeldung</dt>
		<dd>
			Gemeinsames Passwort {data.about.login.shared ? 'an' : 'aus'} ·
			{n(data.about.login.ownLogins, 'eigener Zugang', 'eigene Zugänge')}
		</dd>
		<dt>Laufzeit</dt>
		<dd>Node.js {data.about.node}</dd>
	</dl>
</section>

<style>
	.settings-link {
		display: grid;
		gap: 0.2rem;
		margin-bottom: 1rem;
		color: var(--text);
		text-decoration: none;
	}
	.settings-link strong {
		color: var(--accent);
	}
	section {
		margin-bottom: 2rem;
	}
	.stack {
		display: grid;
		gap: 0.75rem;
	}
	.stack h2,
	.stack p {
		margin: 0;
	}
	.stack form button {
		justify-self: start;
	}
	.people {
		list-style: none;
		padding: 0;
		margin: 0 0 1rem;
		display: grid;
		gap: 0.5rem;
	}
	.people li {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.6rem 1rem;
		padding: 0.75rem 1rem;
	}
	.off {
		opacity: 0.65;
	}
	.who strong {
		margin-right: 0.35rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.small {
		font-size: 0.88rem;
	}
	.about h2 {
		margin: 0 0 0.75rem;
	}
	.about dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.5rem 1.25rem;
		margin: 0;
	}
	.about dt {
		color: var(--muted);
	}
	.about dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.error-text {
		color: var(--danger);
	}
	.job-errors summary {
		cursor: pointer;
		margin-top: 0.3rem;
	}
	.job-errors ul {
		margin: 0.4rem 0 0;
		padding-left: 1.1rem;
		display: grid;
		gap: 0.5rem;
		font-size: 0.9rem;
	}
	@media (max-width: 520px) {
		.about dl {
			grid-template-columns: 1fr;
			gap: 0.1rem;
		}
		.about dd {
			margin-bottom: 0.6rem;
		}
	}
</style>
