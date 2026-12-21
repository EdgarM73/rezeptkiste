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
			} | null;
		}
	}
}

export {};
