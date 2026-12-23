import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * SESSION_SECRET: signiert die Anmelde-Cookies und verschlüsselt gespeicherte API-Keys.
 *
 * Die Umgebungsvariable geht immer vor. Fehlt sie, erzeugt die App beim ersten Start einen Zufallswert
 * und merkt ihn sich in DATA_DIR/session-secret (nur für den eigenen Benutzer lesbar). Er liegt dann
 * neben den damit verschlüsselten Werten – die eigene Variable bleibt der sicherere Weg. Backups
 * enthalten die Datei bewusst nicht.
 */

const FILE = 'session-secret';
export const secretFile = () => path.join(path.resolve(process.env.DATA_DIR || './data'), FILE);

let fromFile: string | undefined;
let created = false;

function read(file: string): string | undefined {
	try {
		return fs.readFileSync(file, 'utf8').trim() || undefined;
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
		throw new Error(`${file} lässt sich nicht lesen (${(err as Error).message}). Rechte prüfen oder SESSION_SECRET setzen.`);
	}
}

function create(file: string): string {
	const secret = crypto.randomBytes(48).toString('base64');
	// Erst vollständig schreiben, dann umbenennen: Bei einem Absturz bleibt keine halbe Datei zurück
	const part = `${file}.${process.pid}.part`;
	try {
		fs.mkdirSync(path.dirname(file), { recursive: true });
		const fd = fs.openSync(part, 'w', 0o600);
		try {
			fs.writeSync(fd, secret + '\n');
			fs.fsyncSync(fd);
		} finally {
			fs.closeSync(fd);
		}
		fs.renameSync(part, file);
	} catch (err) {
		fs.rmSync(part, { force: true });
		throw new Error(`SESSION_SECRET fehlt, und ${file} lässt sich nicht anlegen (${(err as Error).message}).`);
	}
	created = true;
	return secret;
}

export function sessionSecret(): string {
	if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
	return (fromFile ??= read(secretFile()) ?? create(secretFile()));
}

/** Woher kommt das Geheimnis? „neu“ = bei diesem Start erzeugt. */
export function secretSource(): 'umgebung' | 'datei' | 'neu' {
	if (process.env.SESSION_SECRET) return 'umgebung';
	sessionSecret();
	return created ? 'neu' : 'datei';
}
