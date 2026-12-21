/** Verstecktes Extra: fünfmal schnell auf die Versionszeile tippen schaltet den Techie-Modus um (pro Gerät). */
const KEY = 'rezeptkiste.techie';

function load() {
	try {
		return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1';
	} catch {
		return false;
	}
}

// erst im Browser nach dem Laden setzen (initTechie), sonst passt das Server-HTML nicht
export const techie = $state({ on: false });

export function initTechie() {
	techie.on = load();
}

let taps: number[] = [];

/** Liefert true, wenn der Modus gerade umgeschaltet wurde. */
export function techieTap(): boolean {
	const now = Date.now();
	taps = [...taps.filter((t) => now - t < 2500), now];
	if (taps.length < 5) return false;
	taps = [];
	techie.on = !techie.on;
	try {
		if (techie.on) localStorage.setItem(KEY, '1');
		else localStorage.removeItem(KEY);
	} catch {
		// ohne Speicher gilt es eben nur bis zum Neuladen
	}
	return true;
}
