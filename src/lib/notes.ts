import { z } from "zod";

/** A row of the notes table, checked by zod every time it's read. */
export const Note = z.object({
	body: z.string(),
	createdAt: z.number().int(), // seconds since 1970 (unixepoch)
	idNote: z.number().int(),
});
export type Note = z.infer<typeof Note>;

/** What someone may send to add a note. The server checks it again, whatever the page did. */
export const NewNote = z.object({
	body: z.string().trim().min(1, "Write something first").max(500, "Keep it under 500 characters"),
});
