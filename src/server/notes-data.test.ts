import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { insertNote, selectNotes } from "#/server/notes-data";
import { testDb } from "#/server/test-db";

describe("notes table", () => {
	let db: D1Database;
	let close: () => Promise<void>;
	beforeAll(async () => ({ db, close } = await testDb()));
	afterAll(() => close());

	it("starts with the welcome note from the first migration", async () => {
		expect((await selectNotes(db)).map((note) => note.body)).toEqual(["Your first note. Add another below."]);
	});

	it("lists the newest note first", async () => {
		await insertNote(db, "second");
		const [newest] = await selectNotes(db);
		expect(newest?.body).toBe("second");
	});
});
