import { Note } from "#/lib/notes";
import { all, run } from "#/server/query";

// The notes table's queries. Plain functions that take the database, so tests can run them
// against a real local D1 (see notes-data.test.ts); the server functions in notes.ts call these.

export function selectNotes(db: D1Database) {
	return all(db, Note, "select body, createdAt, idNote from notes order by idNote desc");
}

export async function insertNote(db: D1Database, body: string): Promise<void> {
	await run(db, "insert into notes (body) values (?)", body);
}
