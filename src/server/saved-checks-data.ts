import { z } from "zod";
import { KEEP_DAYS, type SavedCheck, SavedResult } from "#/lib/saved-check";
import { all, run } from "#/server/query";

// The saved_checks table's queries. Plain functions that take the database, so tests run them
// against a real local D1 (saved-checks-data.test.ts); the server functions in saved-checks.ts call these.

const DAY_MS = 24 * 60 * 60 * 1000;
const cutoff = (now: Date) => new Date(now.getTime() - KEEP_DAYS * DAY_MS).toISOString();

const Row = z.object({
	id: z.string(),
	created_at: z.string(),
	checked_on: z.string(),
	company: z.string().nullable(),
	result: z.string(),
});

export async function insertCheck(db: D1Database, check: SavedCheck): Promise<void> {
	await run(
		db,
		"insert into saved_checks (id, created_at, checked_on, company, result) values (?, ?, ?, ?, ?)",
		check.id,
		check.createdAt,
		check.checkedOn,
		check.company,
		JSON.stringify(check.result),
	);
}

/** One saved check, or null if there's no such id or it is past its 90 days. */
export async function selectCheck(db: D1Database, id: string, now: Date): Promise<SavedCheck | null> {
	const [row] = await all(
		db,
		Row,
		"select id, created_at, checked_on, company, result from saved_checks where id = ? and created_at >= ?",
		id,
		cutoff(now),
	);
	if (!row) return null;
	return {
		id: row.id,
		createdAt: row.created_at,
		checkedOn: row.checked_on,
		company: row.company,
		result: SavedResult.parse(JSON.parse(row.result)),
	};
}

/** Remove checks past their 90 days (run on each save, so no scheduled job is needed). */
export async function deleteExpired(db: D1Database, now: Date): Promise<void> {
	await run(db, "delete from saved_checks where created_at < ?", cutoff(now));
}

/** How many checks were saved at or after `since` (for the daily cap). */
export async function countSavedSince(db: D1Database, since: Date): Promise<number> {
	const [row] = await all(
		db,
		z.object({ n: z.number() }),
		"select count(*) as n from saved_checks where created_at >= ?",
		since.toISOString(),
	);
	return row?.n ?? 0;
}
