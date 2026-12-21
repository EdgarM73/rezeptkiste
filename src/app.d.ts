declare global {
	/** Version aus package.json (vite.config.ts) */
	const __APP_VERSION__: string;
	namespace App {
		interface Locals {
			user: {
				id: number;
				name: string;
				role: 'admin' | 'member';
				hasPassword: boolean;
				/** eigenes Passwort oder PocketID – sonst nur das gemeinsame Passwort */
				ownLogin: boolean;
				theme: import('#lib/themes.ts').Theme;
				colorMode: import('#lib/themes.ts').ColorMode;
				/** Sprache, in der die Rezepte gezeigt werden (gewählt oder erste eingestellte) */
				lang: string;
				/** selbst gewählt? null = Standard */
				langChoice: string | null;
			} | null;
		}
	}
}

export {};
