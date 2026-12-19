declare global {
	/** Version aus package.json (vite.config.ts) */
	const __APP_VERSION__: string;
	namespace App {
		interface Locals {
			user: { id: number; name: string; role: 'admin' | 'member'; hasPassword: boolean } | null;
		}
	}
}

export {};
