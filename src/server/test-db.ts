import { readdirSync, readFileSync } from "node:fs";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { applyMigrations } from "#/server/query";

const MIGRATIONS_DIR = new URL("../../migrations/", import.meta.url);

/**
 * A fresh, empty D1 database for one test file: the same SQLite engine Cloudflare runs (via
 * Miniflare, in memory), with every file in migrations/ applied. Call `close()` in afterAll.
 * The only file that talks to Miniflare, so a change in its API is fixed here once.
 */
export async function testDb(): Promise<{ db: D1Database; close: () => Promise<void> }> {
	const mf = new Miniflare(
		convertV4MiniflareOptions({ modules: true, script: "export default {}", d1Databases: ["DB"] }),
	);
	const db = (await mf.getD1Database("DB")) as unknown as D1Database;
	const migrations = Object.fromEntries(
		readdirSync(MIGRATIONS_DIR)
			.filter((name) => name.endsWith(".sql"))
			.map((name) => [name, readFileSync(new URL(name, MIGRATIONS_DIR), "utf8")]),
	);
	await applyMigrations(db, migrations);
	return { db, close: () => mf.dispose() };
}
