import { z } from "zod";
import { Band, Flag, type GhostResult, type Posting } from "#/lib/ghost-rules";

// A saved check: one result kept so it can be shared by link. Only the result is kept (score,
// band, flags with their reasons, the company if given, the date the rules ran), never the posting.

/** How long a saved check is kept, and the most saves a day across all visitors (free-tier guard). */
export const KEEP_DAYS = 90;
export const DAILY_SAVE_CAP = 1000;
/** A stored result is a few KB at most; anything bigger is refused rather than stored. */
export const MAX_RESULT_CHARS = 8000;

// 32 characters, without 0, 1, l and o so a link read aloud or retyped can't be misread.
const ALPHABET = "23456789abcdefghijkmnpqrstuvwxyz";
const ID_LENGTH = 12;

/** A random public id: 12 characters, 60 bits, so ids can't be guessed or counted through. */
export function newCheckId(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(ID_LENGTH));
	return Array.from(bytes, (b) => ALPHABET[b & 31]).join("");
}

export const CheckId = z.string().regex(/^[2-9a-km-np-z]{12}$/, "That isn't a saved-check id");

export const SavedResult = z.object({
	score: z.number().int().min(0).max(100),
	band: Band,
	flags: z.array(Flag),
	greenFlags: z.array(Flag),
	notice: z.string().optional(),
});
export type SavedResult = z.infer<typeof SavedResult>;

export const SavedCheck = z.object({
	id: CheckId,
	createdAt: z.string(),
	checkedOn: z.iso.date(),
	company: z.string().nullable(),
	result: SavedResult,
});
export type SavedCheck = z.infer<typeof SavedCheck>;

/** What gets stored for one check: the result and the company, not the posting text. */
export function toSaved(posting: Posting, result: GhostResult, today: Date) {
	return {
		checkedOn: today.toISOString().slice(0, 10),
		company: posting.company ?? null,
		result: SavedResult.parse({
			score: result.score,
			band: result.band,
			flags: result.flags,
			greenFlags: result.greenFlags,
			notice: result.notice,
		}),
	};
}

/** The date a check saved at `createdAt` stops being shown (YYYY-MM-DD). */
export function expiresOn(createdAt: string): string {
	const end = new Date(createdAt);
	end.setUTCDate(end.getUTCDate() + KEEP_DAYS);
	return end.toISOString().slice(0, 10);
}
