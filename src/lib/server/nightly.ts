import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';
import Database from 'better-sqlite3';
import { archive, workDir } from './backup.ts';
import { config } from './config.ts';
import { db } from './db.ts';
import { featureEnabled } from './features.ts';
import { setting } from './settings.ts';

/**
 * Nächtliches Backup in der App – statt des Containers „backup“ aus compose.yaml (Funktion „nachtbackup“).
 * Gleicher Aufbau wie deploy/backup.sh, beides lässt sich also austauschen:
 *   <BACKUP_DIR>/db/rezeptkiste-JJJJ-MM-TT_HHMM.db.gz   – je Lauf eine konsistente Kopie der Datenbank
 *   <BACKUP_DIR>/photos/{orig,thumb,view}/…             – Fotos, nur neue (Dateiname = Inhalt)
 *
 * Was schon gesichert ist, steht nur im Ordner selbst: Fehlt er (z. B. nicht eingehängt), fällt das auf.
 */

const NAME = /^rezeptkiste-\d{4}-\d{2}-\d{2}_\d{4}\.db\.gz$/;
const PHOTO = /^[A-Za-z0-9][A-Za-z0-9._-]{0,90}$/;
const PHOTO_DIRS = ['orig', 'thumb', 'view'];
const RETRY_MS = 15 * 60_000;

/** Zielordner: nur aus der Umgebung (Pfad), Standard ist ein Unterordner bei den Daten */
export const backupDir = () => path.resolve(process.env.BACKUP_DIR || path.join(config.dataDir, 'backups'));
const dbDir = () => path.join(backupDir(), 'db');

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const backupTime = () => {
	const v = setting('BACKUP_TIME') ?? '';
	return TIME.test(v) ? v : '03:30';
};
const keepDays = () => {
	const n = Number(setting('BACKUP_KEEP_DAYS'));
	return Number.isFinite(n) && n >= 1 ? Math.min(n, 3650) : 30;
};

let running: Promise<void> | null = null;
let lastError: string | null = null;
let lastAttempt = 0;

/** Letzter Termin vor jetzt bzw. der nächste (Ortszeit des Servers, siehe TZ) */
function due(now: Date, next = false) {
	const [h, m] = backupTime().split(':').map(Number);
	const at = (day: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, h, m);
	if (next) return at(0) > now ? at(0) : at(1);
	return at(0) <= now ? at(0) : at(-1);
}

export interface NightlyCopy {
	name: string;
	/** ISO-Zeit */
	at: string;
	size: number;
}

/** Vorhandene Stände, neuester zuerst */
export function nightlyCopies(): NightlyCopy[] {
	let files: string[];
	try {
		files = fs.readdirSync(dbDir());
	} catch {
		return [];
	}
	return files
		.filter((f) => NAME.test(f))
		.flatMap((name) => {
			const st = fs.statSync(path.join(dbDir(), name), { throwIfNoEntry: false });
			return st?.isFile() ? [{ name, at: st.mtime.toISOString(), size: st.size }] : [];
		})
		.sort((a, b) => b.at.localeCompare(a.at));
}

export function nightlyStatus() {
	const copies = nightlyCopies();
	return {
		copies,
		running: !!running,
		error: lastError,
		next: due(new Date(), true).toISOString(),
		dir: backupDir(),
		/** Backup liegt bei den Daten – hilft nicht, wenn das Volume verloren geht */
		sameVolume: (backupDir() + path.sep).startsWith(config.dataDir + path.sep)
	};
}

/** Offener Fehler für die Übersicht (nur solange eingeschaltet) */
export const nightlyError = () => (featureEnabled('nachtbackup') ? lastError : null);

function errorText(err: unknown) {
	const code = (err as NodeJS.ErrnoException)?.code;
	if (code === 'EACCES' || code === 'EPERM' || code === 'EROFS') return 'Der Backup-Ordner ist nicht beschreibbar.';
	if (code === 'ENOSPC' || code === 'EDQUOT') return 'Kein Speicherplatz mehr für das Backup.';
	return err instanceof Error ? err.message : String(err);
}

async function copyPhotos() {
	let canLink = true;
	let n = 0;
	for (const sub of PHOTO_DIRS) {
		const from = path.join(config.photoDir, sub);
		const to = path.join(backupDir(), 'photos', sub);
		await fsp.mkdir(to, { recursive: true });
		const have = new Set(await fsp.readdir(to));
		for (const f of await fsp.readdir(from).catch(() => [] as string[])) {
			if (have.has(f) || !PHOTO.test(f)) continue;
			const src = path.join(from, f);
			const target = path.join(to, f);
			try {
				// Auf demselben Laufwerk als Hardlink: kostet keinen Platz und bleibt, wenn das Foto gelöscht wird
				if (canLink) {
					try {
						await fsp.link(src, target);
						n++;
						continue;
					} catch (err) {
						if ((err as NodeJS.ErrnoException).code === 'ENOENT') throw err;
						canLink = false;
					}
				}
				await fsp.copyFile(src, `${target}.part`);
				await fsp.rename(`${target}.part`, target);
				n++;
			} catch (err) {
				await fsp.rm(`${target}.part`, { force: true }).catch(() => {});
				// zwischendurch gelöscht? Dann auslassen
				if ((err as NodeJS.ErrnoException).code !== 'ENOENT' || fs.existsSync(src)) throw err;
			}
		}
	}
	return n;
}

async function backup() {
	const work = workDir();
	// Reste eines abgebrochenen Laufs
	for (const f of fs.readdirSync(work)) if (f.startsWith('nacht-')) fs.rmSync(path.join(work, f), { force: true });
	await fsp.mkdir(dbDir(), { recursive: true });
	for (const f of await fsp.readdir(dbDir())) if (f.endsWith('.gz.part')) await fsp.rm(path.join(dbDir(), f), { force: true });

	const now = new Date();
	const p = (n: number) => String(n).padStart(2, '0');
	const name = `rezeptkiste-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}_${p(now.getHours())}${p(now.getMinutes())}.db.gz`;
	const snap = path.join(work, `nacht-${crypto.randomBytes(6).toString('hex')}.db`);
	const target = path.join(dbDir(), name);
	let photos: number;
	try {
		await db().backup(snap);
		// Fotos vor der Datenbank: Ein fertiger Stand hat so immer alle seine Fotos
		photos = await copyPhotos();
		await pipeline(fs.createReadStream(snap), createGzip(), fs.createWriteStream(`${target}.part`, { mode: 0o600, flush: true }));
		await fsp.rename(`${target}.part`, target);
	} finally {
		fs.rmSync(snap, { force: true });
		await fsp.rm(`${target}.part`, { force: true }).catch(() => {});
	}

	// Aufräumen erst nach einem geglückten Lauf; der neue Stand bleibt immer
	const oldest = Date.now() - keepDays() * 86_400_000;
	for (const c of nightlyCopies()) {
		if (c.name !== name && Date.parse(c.at) < oldest) await fsp.rm(path.join(dbDir(), c.name), { force: true });
	}
	console.log(`Nächtliches Backup: ${path.join(dbDir(), name)}, ${photos} neue Fotos`);
}

/** Jetzt sichern; läuft schon eins, auf dieses warten. Fehler landen im Status, nicht beim Aufrufer. */
export function runNightly(): Promise<void> {
	lastAttempt = Date.now();
	running ??= backup()
		.then(() => {
			lastError = null;
		})
		.catch((err) => {
			lastError = errorText(err);
			console.error('Nächtliches Backup fehlgeschlagen:', err);
		})
		.finally(() => {
			running = null;
		});
	return running;
}

/** Fällig, wenn seit dem letzten Termin kein Stand entstanden ist – so wird ein verpasster Lauf nachgeholt. */
function tick() {
	if (running || !featureEnabled('nachtbackup')) return;
	const newest = nightlyCopies()[0];
	if (newest && Date.parse(newest.at) >= due(new Date()).getTime()) return;
	if (Date.now() - lastAttempt < RETRY_MS) return;
	void runNightly();
}

let started = false;
export function startNightly() {
	if (started) return;
	started = true;
	setInterval(() => {
		try {
			tick();
		} catch (err) {
			console.error('Nächtliches Backup:', err);
		}
	}, 20_000).unref();
}

/** Einen Stand als .tar, wie „Backup herunterladen“ – lässt sich über „Backup einspielen“ zurückholen. */
export async function nightlyStream(name: string) {
	if (!NAME.test(name)) return null;
	const file = path.join(dbDir(), name);
	if (!fs.existsSync(file)) return null;
	const snap = path.join(workDir(), `export-${crypto.randomBytes(6).toString('hex')}.db`);
	const clean = () => {
		for (const ext of ['', '-wal', '-shm']) fs.rmSync(snap + ext, { force: true });
	};
	try {
		await pipeline(fs.createReadStream(file), createGunzip(), fs.createWriteStream(snap, { mode: 0o600 }));
		const d = new Database(snap, { readonly: true, fileMustExist: true });
		let info;
		let photos: Set<string>;
		try {
			const n = (t: string) => (d.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
			info = { schema: d.pragma('user_version', { simple: true }) as number, recipes: n('recipes'), photos: n('photos') };
			photos = new Set(d.prepare('SELECT sha256 FROM photos').pluck().all() as string[]);
		} finally {
			d.close();
		}
		return archive(snap, {
			...info,
			created: fs.statSync(file).mtime,
			photoRoot: path.join(backupDir(), 'photos'),
			// nur die Fotos dieses Stands – der Ordner sammelt auch inzwischen gelöschte
			only: (f) => photos.has(f.split('.')[0]),
			name: name.replace(/\.db\.gz$/, '.tar'),
			clean
		});
	} catch (err) {
		clean();
		throw err;
	}
}
