import fs from 'node:fs/promises';
import path from 'node:path';
import { sharedLoginEnabled } from './accounts.ts';
import { config } from './config.ts';
import { db, schemaVersion } from './db.ts';
import { extractorInfo } from './extractor/index.ts';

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
			errors7d: count(`SELECT COUNT(*) AS n FROM jobs WHERE status = 'error' AND finished_at > datetime('now', '-7 days')`)
		},
		stock: {
			recipes: count(`SELECT COUNT(*) AS n FROM recipes`),
			photos: count(`SELECT COUNT(*) AS n FROM photos`),
			persons: count(`SELECT COUNT(*) AS n FROM persons WHERE disabled = 0`)
		},
		storage: { photos: photoBytes, db: dbBytes + walBytes },
		schema: schemaVersion(),
		login: {
			shared: sharedLoginEnabled(),
			ownLogins: count(`SELECT COUNT(*) AS n FROM persons WHERE disabled = 0 AND (password_hash IS NOT NULL OR oidc_sub IS NOT NULL)`)
		}
	};
}
