import { z } from "zod";
import { splitSql } from "#/lib/sql";

// Plain helpers that take the database as an argument, so the same code runs in the Worker
// (src/server/db.ts passes the real D1) and in tests (src/server/test-db.ts passes a local one).

/** Run a SELECT and check every row with `schema`. A row that doesn't match is an error. */
export async function all<T extends z.ZodType>(
	db: D1Database,
	schema: T,
	sql: string,
	...params: unknown[]
): Promise<z.infer<T>[]> {
	const { results } = await db
		.prepare(sql)
		.bind(...params)
		.all();
	return z.array(schema).parse(results);
}

/** Run an INSERT, UPDATE or DELETE. */
export async function run(db: D1Database, sql: string, ...params: unknown[]): Promise<D1Result> {
	return db
		.prepare(sql)
		.bind(...params)
		.run();
}

/** Apply migrations (file name → SQL) in name order, recording each in d1_migrations (cf's table). */
export async function applyMigrations(db: D1Database, migrations: Record<string, string>): Promise<void> {
	await db
		.prepare(
			"create table if not exists d1_migrations (id integer primary key autoincrement, name text unique, applied_at timestamp not null default current_timestamp)",
		)
		.run();
	const { results } = await db.prepare("select name from d1_migrations").all<{ name: string }>();
	const done = new Set(results.map((row) => row.name));
	const files = Object.entries(migrations).sort(([a], [b]) => a.localeCompare(b));
	for (const [path, sql] of files) {
		const name = path.slice(path.lastIndexOf("/") + 1);
		if (done.has(name)) continue;
		const statements = splitSql(sql).map((statement) => db.prepare(statement));
		await db.batch([...statements, db.prepare("insert into d1_migrations (name) values (?)").bind(name)]);
	}
}
