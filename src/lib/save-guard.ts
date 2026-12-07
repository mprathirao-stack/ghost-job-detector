import { DAILY_SAVE_CAP } from "#/lib/saved-check";

// Guards on saving a check, for a free public demo: a per-visitor rate limit and a daily cap across
// everyone, so nobody can fill the database. Plain functions, so they're tested without Cloudflare.

/**
 * Saves one visitor may make per minute. Cloudflare's rate limiter counts over 10 or 60 seconds,
 * separately in each location, so it's a brake; the daily cap is the hard limit.
 * Must match the binding in cloudflare.config.ts.
 */
export const SAVE_LIMIT = { limit: 5, period: 60 } as const;

/** The part of Cloudflare's rate-limit binding this code uses. */
export type Limiter = { limit: (options: { key: string }) => Promise<{ success: boolean }> };

/** A SHA-256 hash of the visitor's IP address, so the address itself is never passed on. */
export async function visitorKey(ip: string | null | undefined): Promise<string> {
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(`ghost-save:${ip || "unknown"}`),
	);
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function startOfUtcDay(now: Date): Date {
	return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Null if this save may go ahead, otherwise a plain message saying why not. The daily cap is
 * checked first, so a refused save doesn't use up the visitor's allowance.
 */
export async function checkSaveAllowed(
	limiter: Limiter,
	ip: string | null | undefined,
	savedToday: () => Promise<number>,
): Promise<string | null> {
	if ((await savedToday()) >= DAILY_SAVE_CAP) {
		return "The demo has saved as many checks as it can today. Please try again tomorrow; the score above still works.";
	}
	const { success } = await limiter.limit({ key: await visitorKey(ip) });
	if (!success) return "You've saved a few checks in a row. Please wait a minute and try again.";
	return null;
}
