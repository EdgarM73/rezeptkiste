import fs from 'node:fs/promises';
import path from 'node:path';
import { sharedLoginEnabled } from './accounts.ts';
import { config } from './config.ts';
import { db, schemaVersion } from './db.ts';
import { extractorInfo } from './extractor/index.ts';
import { secretSource } from './secret.ts';

/** Größe eines Ordners samt Unterordnern in Bytes (fehlt er, 0). */
async function dirSize(dir: string): Promise<number> {
	let entries;
	try {
		entries = await fs.readdir(dir, { withFileTypes: true });
	} catch {
		return 0;
	}
	let total = 0;
	for (const e of entries) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) total += await dirSize(p);
		else if (e.isFile()) total += (await fs.stat(p).catch(() => null))?.size ?? 0;
	}
	return total;
}

async function fileSize(file: string) {
	return (await fs.stat(file).catch(() => null))?.size ?? 0;
}

const count = (sql: string) => (db().prepare(sql).get() as { n: number }).n;

export interface JobError {
	id: number;
	type: string;
	error: string;
	/** ISO-Zeit (UTC) */
	finishedAt: string;
	recipeId: number | null;
	title: string | null;
	/** aktueller Status des Rezepts – z. B. „ready“, wenn es inzwischen erneut erkannt wurde */
	recipeStatus: string | null;
}

/** Die letzten fehlgeschlagenen Hintergrund-Jobs (7 Tage), neueste zuerst. */
export function recentJobErrors(limit = 10): JobError[] {
	const rows = db()
		.prepare(
			`SELECT j.id, j.type, j.error, j.finished_at, j.recipe_id, r.status AS recipe_status,
			        (SELECT c.title FROM recipe_content c WHERE c.recipe_id = j.recipe_id
			         ORDER BY c.lang = r.original_lang DESC LIMIT 1) AS title
			   FROM jobs j LEFT JOIN recipes r ON r.id = j.recipe_id
			  WHERE j.status = 'error' AND j.finished_at > datetime('now', '-7 days')
			  ORDER BY j.finished_at DESC, j.id DESC LIMIT ?`
		)
		.all(limit) as { id: number; type: string; error: string | null; finished_at: string; recipe_id: number | null; recipe_status: string | null; title: string | null }[];
	return rows.map((r) => ({
		id: r.id,
		type: r.type,
		error: (r.error ?? 'ohne Meldung').slice(0, 300),
		finishedAt: r.finished_at.replace(' ', 'T') + 'Z',
		recipeId: r.recipe_id,
		title: r.title,
		recipeStatus: r.recipe_status
	}));
}

/** „Über diese Installation“ in der Verwaltung: Version, Laufzeit, KI, Bestand, Speicher. */
export async function aboutInstallation() {
	const [photoBytes, dbBytes, walBytes] = await Promise.all([
		dirSize(config.photoDir),
		fileSize(config.dbPath),
		fileSize(`${config.dbPath}-wal`)
	]);
	return {
		version: __APP_VERSION__,
		// beim Image-Build gesetzt (Dockerfile), sonst leer = Entwicklung
		commit: process.env.REZEPTKISTE_COMMIT?.slice(0, 7) || null,
		built: process.env.REZEPTKISTE_BUILT || null,
		startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(),
		node: process.version,
		extractor: extractorInfo(),
		jobs: {
			queued: count(`SELECT COUNT(*) AS n FROM jobs WHERE status IN ('queued', 'running')`),
			errors7d: count(`SELECT COUNT(*) AS n FROM jobs WHERE status = 'error' AND finished_at > datetime('now', '-7 days')`),
			recentErrors: recentJobErrors()
		},
		stock: {
			recipes: count(`SELECT COUNT(*) AS n FROM recipes`),
			photos: count(`SELECT COUNT(*) AS n FROM photos`),
			persons: count(`SELECT COUNT(*) AS n FROM persons WHERE disabled = 0`)
		},
		storage: { photos: photoBytes, db: dbBytes + walBytes },
		schema: schemaVersion(),
		/** SESSION_SECRET aus der Umgebung oder selbst erzeugt im Datenordner */
		secretFromEnv: secretSource() === 'umgebung',
		login: {
			shared: sharedLoginEnabled(),
			ownLogins: count(`SELECT COUNT(*) AS n FROM persons WHERE disabled = 0 AND (password_hash IS NOT NULL OR oidc_sub IS NOT NULL)`)
		}
	};
}
