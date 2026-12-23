<script lang="ts">
	import { t, uiLang, uiLocale } from '#lib/i18n/t.ts';
	import { msg } from '#lib/i18n/messages.ts';
	import { onMount } from 'svelte';
	import BackupRestore from '#lib/components/BackupRestore.svelte';
	import ShareLink from '#lib/components/ShareLink.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	// Uhrzeiten erst im Browser formatieren – in seiner Zeitzone, nicht in der des Servers
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const dateTime = (iso: string | null) =>
		iso && mounted ? new Date(iso).toLocaleString(uiLocale(), { dateStyle: 'medium', timeStyle: 'short' }) : '';
	function since(iso: string) {
		const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
		if (min < 60) return `${min} min`;
		const h = Math.floor(min / 60);
		if (h < 48) return `${h} h ${min % 60} min`;
		return t('admin.days', Math.floor(h / 24));
	}
	const bytes = (n: number) =>
		n >= 1024 ** 3
			? `${(n / 1024 ** 3).toLocaleString(uiLocale(), { maximumFractionDigits: 1 })} GB`
			: n >= 1024 ** 2
				? `${Math.round(n / 1024 ** 2).toLocaleString(uiLocale())} MB`
				: `${Math.max(1, Math.round(n / 1024)).toLocaleString(uiLocale())} KB`;
	const n = (v: number, one: string, many: string) => `${v.toLocaleString(uiLocale())} ${v === 1 ? one : many}`;
	const date = (s: string | null) => (s ? new Date(s + 'Z').toLocaleDateString(uiLocale()) : '–');
	let withoutPassword = $derived(data.accounts.filter((a) => !a.has_password && !a.disabled).length);
</script>

<svelte:head><title>{t('nav.admin')} · Rezeptkiste</title></svelte:head>

<h1>{t('nav.admin')}</h1>

<a class="card settings-link" href="/verwaltung/einstellungen">
	<strong>{t('admin.settings')}</strong>
	<span class="muted">{t('admin.settingsHint')}</span>
</a>

{#if data.proxyHint}
	<p class="notice proxy-hint" role="status">
		{t('admin.proxyHint')}<br /><code>ADDRESS_HEADER=X-Forwarded-For</code> <code>XFF_DEPTH=1</code>
	</p>
{/if}

{#if form?.error}<p class="error" role="alert">{msg(uiLang(), form.error)}</p>{/if}

{#if form?.created}
	<section class="stack created">
		<h2>{form.created.kind === 'reset' ? t('admin.resetFor', form.created.name) : t('admin.inviteFor', form.created.name)}</h2>
		<p class="muted">
			{form.created.kind === 'reset'
				? t('admin.resetText', form.created.name, form.created.days)
				: t('admin.inviteText', form.created.name, form.created.days)}
		</p>
		<ShareLink
			url={form.created.url}
			code={form.created.code}
			title={form.created.kind === 'reset' ? t('admin.resetMailTitle') : t('invite.mailTitle')}
			text={form.created.kind === 'reset'
				? t('admin.resetMailText', form.created.name)
				: t('admin.inviteMailText', form.created.name)}
		/>
	</section>
{/if}

<section>
	<h2>{t('admin.people')}</h2>
	<ul class="people">
		{#each data.accounts as a (a.id)}
			<li class="card" class:off={a.disabled}>
				<div class="who">
					<strong>{a.name}</strong>
					{#if a.role === 'admin'}<span class="badge">{t('role.admin')}</span>{/if}
					{#if a.disabled}<span class="badge error">{t('admin.blocked')}</span>{:else if data.oidcOnly && !a.has_oidc}<span class="badge processing">{t('admin.notLinked')}</span>{:else if !a.has_password}<span class="badge processing">{t('admin.noPassword')}</span>{/if}
					{#if a.has_oidc}<span class="badge">PocketID</span>{/if}
					{#if a.id === data.me}<span class="muted">{t('admin.you')}</span>{/if}
					<div class="muted small">
						{t('common.recipes', a.recipes)} · {t('admin.lastSeen', date(a.last_seen_at))}
					</div>
				</div>
				<div class="actions">
					{#if !a.disabled && !data.oidcOnly}
						<form method="POST" action="?/code">
							<input type="hidden" name="id" value={a.id} />
							<button class="small">{a.has_password ? t('admin.reset') : t('admin.invite')}</button>
						</form>
					{/if}
					{#if a.has_password && !a.disabled}
						<form method="POST" action="?/role">
							<input type="hidden" name="id" value={a.id} />
							<button class="small">{a.role === 'admin' ? t('admin.revokeAdmin') : t('admin.makeAdmin')}</button>
						</form>
					{/if}
					{#if a.id !== data.me}
						<form method="POST" action="?/disable" onsubmit={(e) => !a.disabled && !confirm(t('admin.blockConfirm', a.name)) && e.preventDefault()}>
							<input type="hidden" name="id" value={a.id} />
							<button class="small" class:danger={!a.disabled}>{a.disabled ? t('admin.unblock') : t('admin.block')}</button>
						</form>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	{#if data.oidcOnly}
		<p class="muted">
			{t('login.onlyVia', data.oidcOnly)}
			{data.oidcAutoCreate ? t('admin.autoCreate', data.oidcOnly) : t('admin.noAutoCreate')}
		</p>
	{:else}
		<p><a class="button" href="/einladen">{t('admin.inviteNew')}</a></p>
	{/if}
</section>

{#if !data.oidcOnly}<section class="card stack">
	<h2>{t('admin.shared')}</h2>
	{#if !data.sharedSet}
		<p class="muted">{t('admin.sharedNone')} <a href="/verwaltung/einstellungen#anmeldung">{t('admin.settings')}</a>.</p>
	{:else if data.shared}
		<p>
			{t('admin.sharedActiveBefore')}<strong>{t('admin.active')}</strong>{t('admin.sharedActiveAfter')}
			{#if withoutPassword}{t('admin.stillUsing', withoutPassword)}{/if}
		</p>
		<form method="POST" action="?/shared" onsubmit={(e) => !confirm(t('admin.sharedOffConfirm')) && e.preventDefault()}>
			<input type="hidden" name="on" value="0" />
			<button class="danger">{t('admin.turnOff')}</button>
		</form>
	{:else}
		<p>{t('admin.isBefore')}<strong>{t('admin.off')}</strong>{t('admin.offAfter')}</p>
		<form method="POST" action="?/shared">
			<input type="hidden" name="on" value="1" />
			<button>{t('admin.turnOn')}</button>
		</form>
	{/if}
</section>{/if}

<section class="card stack">
	<h2>{t('admin.public')}</h2>
	{#if data.publicPage}
		<p>
			{t('admin.publicOn')}
			<a href="/oeffentlich">/oeffentlich</a> –
			{data.publicPage === 'none' ? t('admin.noPhotos') : data.publicPage === 'dish' ? t('admin.dishPhotos') : t('admin.allPhotos')}.
			{t('admin.publicNoEdit')}
		</p>
		<p class="muted">{t('admin.changeUnder')} <a href="/verwaltung/einstellungen#oeffentlich">{t('admin.settings')}</a>.</p>
	{:else}
		<p class="muted">
			{t('admin.publicOffBefore')}<a href="/verwaltung/einstellungen#funktionen">{t('admin.settings')}</a>{t('admin.publicOffAfter')}
		</p>
	{/if}
</section>

{#if data.mealieFeature}
	<section class="card stack">
		<h2>{t('admin.mealie')}</h2>
		{#if data.mealie}
			<p>
				{t('admin.mealieBefore')}<code>{data.mealie.host}</code>{t('admin.mealieAfter')}
			</p>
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
			<p class="muted">
				{t('admin.mealieSetupBefore')}<em>{t('admin.mealieSetupPath')}</em>{t('admin.mealieSetupMid')}
				<a href="/verwaltung/einstellungen#mealie">{t('admin.settings')}</a>{t('admin.mealieSetupAfter')}
			</p>
		{/if}
	</section>
{/if}

<section class="card stack" id="backup">
	<h2>Backup</h2>
	<p>
		{t('admin.backupText', data.backup.recipes, data.backup.photos)}<code>SESSION_SECRET</code>{t('admin.backupTextAfter')}
	</p>
	<div><a class="button" href="/verwaltung/backup/herunterladen" download>{t('admin.backupDownload')}</a></div>
	<details>
		<summary>{t('backup.restore')}</summary>
		<p>
			{t('admin.restoreA')}<strong>{t('admin.restoreAll')}</strong>{t('admin.restoreB')}<code>.backup/vorher-….db</code>{t('admin.restoreC')}<code>SETTINGS_SAFE_MODE=1</code>{t('admin.restoreD')}
		</p>
		<BackupRestore />
	</details>
</section>

<section class="card stack">
	<h2>{t('admin.classify')}</h2>
	<p>
		{t('admin.classifyText')}
	</p>
	{#if data.classifying}
		<p class="muted"><strong>{t('admin.running')}</strong> {t('admin.reloadLater')}</p>
	{:else if data.toClassify}
		<form method="POST" action="?/classify">
			<button>{t('admin.classifyButton', data.toClassify)}</button>
		</form>
		{#if data.classifyError}<p class="error">{t('admin.lastAttempt', data.classifyError)}</p>{/if}
	{:else}
		<p class="muted">{t('admin.classifyDone')}</p>
	{/if}
</section>

{#if data.languages.length > 1}
	<section class="card stack">
		<h2>{t('admin.translations')}</h2>
		<p>
			{t('admin.translationsA', data.languages.join(', '))}<a href="/verwaltung/einstellungen#sprachen">{t('admin.settings')}</a>{t('admin.translationsB')}
		</p>
		{#if data.translating}
			<p class="muted"><strong>{t('admin.running')}</strong> {t('admin.reloadLater')}</p>
		{:else if data.toTranslate}
			<form method="POST" action="?/translate">
				<button>{t('admin.translateButton', data.toTranslate)}</button>
			</form>
			{#if data.translateError}<p class="error">{t('admin.lastAttempt', data.translateError)}</p>{/if}
		{:else}
			<p class="muted">{t('admin.translateDone')}</p>
		{/if}
	</section>
{/if}

{#if data.invites.length && !data.oidcOnly}
	<section>
		<h2>{t('admin.invites')}</h2>
		<ul class="people">
			{#each data.invites as i (i.id)}
				<li class="card">
					<div class="who">
						<strong>{i.person_name ?? i.name ?? t('invite.noName')}</strong>
						<span class="badge {i.status === 'offen' ? 'processing' : ''}">{i.kind === 'reset' ? 'Reset' : t('invite.created')} · {t('invite.status', i.status)}</span>
						<div class="muted small">
							{t('common.from', i.created_by ?? '–')} {t('recipe.on', date(i.created_at))}{#if i.used_by}{' '}· {t('invite.usedBy', i.used_by)}{:else if i.status === 'offen'}{' '}· {t('invite.validUntil', date(i.expires_at))}{/if}
						</div>
					</div>
					{#if i.status === 'offen'}
						<form method="POST" action="?/revoke">
							<input type="hidden" name="id" value={i.id} />
							<button class="small">{t('invite.revoke')}</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<section class="card about">
	<h2>{t('admin.about')}</h2>
	<dl>
		<dt>Version</dt>
		<dd>
			<strong>{data.about.version}</strong>
			{#if data.about.commit}
				<span class="muted">(Commit {data.about.commit}{#if data.about.built && mounted}{t('admin.built', dateTime(data.about.built))}{/if})</span>
			{:else}
				<span class="muted">{t('admin.dev')}</span>
			{/if}
			<br /><a href="https://github.com/asautermeister/rezeptkiste/releases" target="_blank" rel="noopener">{t('admin.releases')}</a>
		</dd>
		<dt>{t('admin.upSince')}</dt>
		<dd>{#if mounted}{dateTime(data.about.startedAt)} <span class="muted">({since(data.about.startedAt)})</span>{/if}</dd>
		<dt>{t('admin.extractor')}</dt>
		<dd>
			{msg(uiLang(), data.about.extractor.label)}{#if data.about.extractor.model}{' '}· {data.about.extractor.model}{/if}
			{#if data.about.extractor.detail}<br /><span class="muted">{msg(uiLang(), data.about.extractor.detail)}</span>{/if}
			{#if data.about.extractor.backup}<br /><span class="muted">{t('admin.backupAi', data.about.extractor.backup)}</span>{/if}
		</dd>
		<dt>{t('admin.background')}</dt>
		<dd>
			{data.about.jobs.queued ? t('admin.queued', data.about.jobs.queued) : t('admin.idle')} ·
			<span class:error-text={data.about.jobs.errors7d > 0}>{t('admin.errors7d', data.about.jobs.errors7d)}</span>
			{#if data.about.jobs.recentErrors.length}
				<details class="job-errors">
					<summary>{data.about.jobs.errors7d > data.about.jobs.recentErrors.length ? t('admin.viewLast', data.about.jobs.recentErrors.length) : t('admin.view')}</summary>
					<ul>
						{#each data.about.jobs.recentErrors as e (e.id)}
							<li>
								<span class="muted">{#if mounted}{dateTime(e.finishedAt)}{' · '}{/if}{t('admin.job', e.type)}</span>
								{#if e.recipeId}
									· <a href="/rezept/{e.recipeId}">{e.title || `${t('recipe.recipe')} ${e.recipeId}`}</a>
									{#if (e.type === 'extract' || e.type === 'import') && e.recipeStatus && e.recipeStatus !== 'error'}<span class="muted">{e.recipeStatus === 'processing' ? t('admin.nowWorking') : t('admin.nowDone')}</span>{/if}
								{:else if e.type === 'extract' || e.type === 'import'}
									<span class="muted">{t('admin.recipeDeleted')}</span>
								{/if}
								<br /><span class="error-text">{e.error}</span>
							</li>
						{/each}
					</ul>
				</details>
			{/if}
		</dd>
		<dt>{t('admin.stock')}</dt>
		<dd>
			{n(data.about.stock.recipes, t('recipe.recipe'), t('admin.recipesWord'))} · {n(data.about.stock.photos, t('new.photo'), t('admin.photosWord'))} ·
			{n(data.about.stock.persons, t('admin.person'), t('admin.persons'))}
		</dd>
		<dt>{t('admin.storage')}</dt>
		<dd>{t('admin.photosWord')} {bytes(data.about.storage.photos)} · {t('admin.database')} {bytes(data.about.storage.db)}</dd>
		<dt>{t('admin.database')}</dt>
		<dd>
			{t('admin.schema', data.about.schema.current)}{#if data.about.schema.current !== data.about.schema.latest}
				<span class="error-text">{t('admin.expected', data.about.schema.latest)}</span>{/if}
		</dd>
		<dt>{t('admin.login')}</dt>
		<dd>
			{t('admin.sharedState', data.about.login.shared)} ·
			{n(data.about.login.ownLogins, t('admin.ownLogin'), t('admin.ownLogins'))}
		</dd>
		<dt>{t('admin.runtime')}</dt>
		<dd>Node.js {data.about.node}</dd>
	</dl>
</section>

<style>
	.proxy-hint code {
		white-space: nowrap;
		margin-right: 0.5rem;
	}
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
