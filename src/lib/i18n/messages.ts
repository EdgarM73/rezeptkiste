/**
 * Meldungen aus den Server-Modulen (Konten, Backup, Rezepte …) sind deutsch formuliert. Für die
 * englische Oberfläche werden sie hier übersetzt – Unbekanntes bleibt deutsch. Meldungen von KI und
 * Hintergrund-Jobs bleiben bewusst deutsch (jobs.ts erkennt Kontingent/Überlastung am Wortlaut).
 */
import type { UiLang } from './index.ts';

const EXACT: Record<string, string> = {
	'Das Passwort ist zu lang.': 'The password is too long.',
	'Die beiden Passwörter stimmen nicht überein.': 'The two passwords don’t match.',
	'Bitte gib deinen Namen ein.': 'Please enter your name.',
	'Der Name ist zu lang (max. 40 Zeichen).': 'The name is too long (max. 40 characters).',
	'Der Name darf nicht leer sein.': 'The name must not be empty.',
	'Person nicht gefunden.': 'Person not found.',
	'Es muss mindestens einen Admin geben.': 'There must be at least one admin.',
	'Der letzte Admin kann nicht gesperrt werden.': 'The last admin can’t be blocked.',
	'Dieser Code ist ungültig, abgelaufen oder schon benutzt.': 'This code is invalid, expired or already used.',
	'Dieser Zugang ist gesperrt.': 'This account is blocked.',
	'Dieser Code wurde gerade schon benutzt.': 'This code has just been used.',
	'Name oder Passwort stimmt nicht.': 'Name or password is wrong.',
	'Zu viele Versuche. Bitte in 15 Minuten erneut probieren.': 'Too many attempts. Please try again in 15 minutes.',
	'OIDC_ONLY ist gesetzt – für die Einrichtung vorübergehend entfernen.': 'OIDC_ONLY is set – remove it temporarily for the setup.',
	'Der Einrichtungs-Code stimmt nicht. Er steht im Log des Containers.': 'The setup code is wrong. It is in the container log.',
	'Lege zuerst ein eigenes Passwort fest, sonst kannst du dich nicht mehr anmelden.': 'Set your own password first, otherwise you can no longer sign in.'
};

const PATTERNS: [RegExp, (...m: string[]) => string][] = [
	[/^Das Passwort braucht mindestens (\d+) Zeichen\.$/, (n) => `The password needs at least ${n} characters.`],
	[/^„(.+)“ ist schon vergeben\. Bitte einen anderen Namen wählen\.$/, (n) => `“${n}” is already taken. Please choose another name.`],
	[/^„(.+)“ gibt es schon\.$/, (n) => `“${n}” already exists.`],
	[/^„(.+)“ hat schon ein Konto\.$/, (n) => `“${n}” already has an account.`],
	[/^Dieses Konto ist schon mit „(.+)“ verknüpft\.$/, (n) => `This account is already linked with “${n}”.`]
];

export function msg(lang: UiLang, text: string | undefined): string {
	if (text === undefined) return '';
	if (lang === 'de') return text;
	if (text in EXACT) return EXACT[text];
	for (const [re, f] of PATTERNS) {
		const m = text.match(re);
		if (m) return f(...m.slice(1));
	}
	return text;
}
