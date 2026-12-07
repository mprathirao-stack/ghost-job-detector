import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { scoreGhostRisk } from "#/lib/ghost-rules";
import { SAMPLES } from "#/lib/samples";
import { newCheckId, toSaved } from "#/lib/saved-check";
import { countSavedSince, deleteExpired, insertCheck, selectCheck } from "#/server/saved-checks-data";
import { testDb } from "#/server/test-db";

const found = SAMPLES.find((s) => s.id === "ghostly");
if (!found) throw new Error("the ghost sample is missing");
const ghost = found;
const DAY = 24 * 60 * 60 * 1000;

function save(db: D1Database, at: Date) {
	const id = newCheckId();
	const saved = toSaved(ghost.posting, scoreGhostRisk(ghost.posting, at), at);
	return insertCheck(db, { id, createdAt: at.toISOString(), ...saved }).then(() => id);
}

describe("saved_checks table", () => {
	let db: D1Database;
	let close: () => Promise<void>;
	beforeAll(async () => ({ db, close } = await testDb()));
	afterAll(() => close());

	it("reads back what was saved", async () => {
		const now = new Date("2026-12-07T15:00:00Z");
		const id = await save(db, now);
		const check = await selectCheck(db, id, now);
		expect(check?.id).toBe(id);
		expect(check?.result.score).toBe(scoreGhostRisk(ghost.posting, now).score);
		expect(check?.checkedOn).toBe("2026-12-07");
	});

	it("doesn't store the posting text anywhere in the row", async () => {
		const now = new Date("2026-12-07T15:00:00Z");
		const id = await save(db, now);
		const row = await db.prepare("select * from saved_checks where id = ?").bind(id).first();
		expect(JSON.stringify(row)).not.toContain(ghost.posting.text.slice(0, 80));
	});

	it("an unknown id is not found", async () => {
		expect(await selectCheck(db, newCheckId(), new Date())).toBeNull();
	});

	it("a check older than 90 days is not found, and is deleted by the clean-up", async () => {
		const then = new Date("2026-08-01T12:00:00Z");
		const id = await save(db, then);
		const later = new Date(then.getTime() + 91 * DAY);
		expect(await selectCheck(db, id, new Date(then.getTime() + 89 * DAY))).not.toBeNull();
		expect(await selectCheck(db, id, later)).toBeNull();
		await deleteExpired(db, later);
		const row = await db.prepare("select id from saved_checks where id = ?").bind(id).first();
		expect(row).toBeNull();
	});

	it("counts the saves since a moment (for the daily cap)", async () => {
		const day = new Date("2026-12-10T00:00:00Z");
		const before = await countSavedSince(db, day);
		await save(db, new Date("2026-12-10T08:00:00Z"));
		await save(db, new Date("2026-12-10T09:00:00Z"));
		await save(db, new Date("2026-12-09T23:00:00Z"));
		expect(await countSavedSince(db, day)).toBe(before + 2);
	});
});
