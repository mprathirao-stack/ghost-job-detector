import { env } from "cloudflare:workers";
import { applyMigrations } from "#/server/query";

// Only import this file from inside a server function's handler (with `await import(...)`),
// never at the top of a route: it talks to Cloudflare and must not reach the browser bundle.
// The queries themselves live in plain modules (query.ts, notes-data.ts) that take the database
// as an argument, so tests can run them against a local D1 (test-db.ts).

/** Every file in migrations/, bundled into the app as text. */
const MIGRATIONS = import.meta.glob<string>("../../migrations/*.sql", {
	query: "?raw",
	import: "default",
	eager: true,
});

let migrated: Promise<void> | undefined;

/**
 * The D1 database. In development it first applies any migration that hasn't run yet, so the
 * local database is always up to date. Production is migrated on purpose instead, with
 * `bun run db:migrate:remote <database id>`, never by the app itself.
 */
export async function getDb(): Promise<D1Database> {
	if (import.meta.env.DEV) {
		migrated ??= applyMigrations(env.DB, MIGRATIONS).catch((error: unknown) => {
			migrated = undefined; // try again on the next request once the file is fixed
			throw error;
		});
		await migrated;
	}
	return env.DB;
}
