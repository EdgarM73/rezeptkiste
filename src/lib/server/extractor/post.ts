import http from 'node:http';
import https from 'node:https';

/**
 * POST mit frei wählbarer Zeitgrenze. Das eingebaute fetch bricht nach 300 s ohne Antwort-Header ab,
 * egal was AbortSignal sagt – lokale Modelle ohne Grafikkarte rechnen an einem Foto oft länger.
 * Läuft die Zeit ab, wird die Verbindung geschlossen und der Fehler heißt „TimeoutError“.
 */
export function post(url: string, headers: Record<string, string>, body: string, timeoutMs: number): Promise<{ status: number; ok: boolean; raw: string }> {
	return new Promise((resolve, reject) => {
		const req = (url.startsWith('https:') ? https : http).request(
			url,
			{ method: 'POST', headers: { ...headers, 'Content-Length': Buffer.byteLength(body) }, signal: AbortSignal.timeout(timeoutMs) },
			(res) => {
				const chunks: Buffer[] = [];
				res.on('data', (c: Buffer) => chunks.push(c));
				res.on('error', fail);
				res.on('end', () => {
					const status = res.statusCode ?? 0;
					resolve({ status, ok: status >= 200 && status < 300, raw: Buffer.concat(chunks).toString('utf8') });
				});
			}
		);
		// node:http meldet den Ablauf als AbortError, der eigentliche Grund steckt in cause
		function fail(err: Error) {
			reject((err.cause as Error | undefined)?.name === 'TimeoutError' ? (err.cause as Error) : err);
		}
		req.on('error', fail);
		req.end(body);
	});
}
