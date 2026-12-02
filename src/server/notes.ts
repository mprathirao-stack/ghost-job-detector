import { createServerFn } from "@tanstack/react-start";
import { NewNote } from "#/lib/notes";

// Server functions: the thin layer the pages call. The queries are in notes-data.ts (tested).

export const listNotes = createServerFn({ method: "GET" }).handler(async () => {
	const [{ getDb }, { selectNotes }] = await Promise.all([
		import("#/server/db"),
		import("#/server/notes-data"),
	]);
	return selectNotes(await getDb());
});

export const addNote = createServerFn({ method: "POST" })
	.validator(NewNote)
	.handler(async ({ data }) => {
		const [{ getDb }, { insertNote }] = await Promise.all([
			import("#/server/db"),
			import("#/server/notes-data"),
		]);
		await insertNote(await getDb(), data.body);
	});
