import fs from 'node:fs';

/**
 * Minimales tar (ustar) für das Backup: nur normale Dateien mit kurzen, festen Namen.
 * Schreiben als Strom (Readable.from), Lesen aus einer Datei auf der Platte.
 */

const BLOCK = 512;

function octal(n: number, len: number) {
	return n.toString(8).padStart(len - 1, '0') + '\0';
}

export function tarHeader(name: string, size: number, mtime = Date.now()) {
	if (Buffer.byteLength(name) > 100) throw new Error(`Dateiname zu lang für tar: ${name}`);
	const h = Buffer.alloc(BLOCK);
	h.write(name, 0, 100, 'utf8');
	h.write(octal(0o644, 8), 100);
	h.write(octal(0, 8), 108);
	h.write(octal(0, 8), 116);
	h.write(octal(size, 12), 124);
	h.write(octal(Math.floor(mtime / 1000), 12), 136);
	h.write('        ', 148); // Prüfsumme: erst Leerzeichen
	h.write('0', 156);
	h.write('ustar\0', 257);
	h.write('00', 263);
	let sum = 0;
	for (const b of h) sum += b;
	h.write(octal(sum, 7) + ' ', 148);
	return h;
}

export function tarPadding(size: number) {
	const rest = size % BLOCK;
	return rest ? Buffer.alloc(BLOCK - rest) : Buffer.alloc(0);
}

export const TAR_END = Buffer.alloc(BLOCK * 2);

export interface TarEntry {
	name: string;
	size: number;
	/** Position der Daten in der Datei */
	offset: number;
}

/** Inhaltsverzeichnis einer tar-Datei. Wirft bei allem außer normalen Dateien (keine Links, keine Sonderfälle). */
export async function readTarIndex(file: string): Promise<TarEntry[]> {
	const fh = await fs.promises.open(file, 'r');
	try {
		const total = (await fh.stat()).size;
		const entries: TarEntry[] = [];
		const h = Buffer.alloc(BLOCK);
		let pos = 0;
		while (pos + BLOCK <= total) {
			await fh.read(h, 0, BLOCK, pos);
			if (h.every((b) => b === 0)) return entries; // Ende
			let sum = 0;
			for (let i = 0; i < BLOCK; i++) sum += i >= 148 && i < 156 ? 32 : h[i];
			if (parseInt(h.toString('latin1', 148, 156).trim(), 8) !== sum) throw new Error('Datei ist kein gültiges Backup (Prüfsumme).');
			const name = h.toString('utf8', 0, 100).replace(/\0.*$/s, '');
			const prefix = h.toString('utf8', 345, 500).replace(/\0.*$/s, '');
			const size = parseInt(h.toString('latin1', 124, 136).replace(/\0.*$/s, '').trim() || '0', 8);
			const type = String.fromCharCode(h[156] || 48);
			if (!Number.isFinite(size) || size < 0) throw new Error('Datei ist kein gültiges Backup (Größe).');
			pos += BLOCK;
			if (type === '5') continue; // Ordner
			if (type !== '0') throw new Error(`Backup enthält nicht erlaubten Eintrag: ${name}`);
			if (pos + size > total) throw new Error('Backup ist unvollständig (abgeschnitten).');
			entries.push({ name: prefix ? `${prefix}/${name}` : name, size, offset: pos });
			pos += size + ((BLOCK - (size % BLOCK)) % BLOCK);
		}
		throw new Error('Backup ist unvollständig (Ende fehlt).');
	} finally {
		await fh.close();
	}
}

/** Einen Eintrag aus der tar-Datei in eine eigene Datei kopieren. */
export async function extractTarEntry(file: string, entry: TarEntry, target: string) {
	const src = await fs.promises.open(file, 'r');
	const dst = await fs.promises.open(target, 'w');
	try {
		const buf = Buffer.alloc(1024 * 1024);
		let done = 0;
		while (done < entry.size) {
			const { bytesRead } = await src.read(buf, 0, Math.min(buf.length, entry.size - done), entry.offset + done);
			if (!bytesRead) throw new Error('Backup ist unvollständig.');
			await dst.write(buf, 0, bytesRead);
			done += bytesRead;
		}
	} finally {
		await src.close();
		await dst.close();
	}
}
