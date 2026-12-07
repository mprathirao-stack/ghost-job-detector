import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PostingInput, scoreGhostRisk } from "#/lib/ghost-rules";
import { CheckId, MAX_RESULT_CHARS, newCheckId, toSaved } from "#/lib/saved-check";

// Server functions for saved checks: the thin layer the pages call. The queries are in
// saved-checks-data.ts and the guards in src/lib/save-guard.ts, both tested.

/**
 * Save a check and return its id. The server scores the posting itself rather than trusting a
 * score sent by the page, so a shared link always shows what the rules really said. The posting
 * text is used for scoring and then dropped; only the result is stored.
 */
export const saveCheck = createServerFn({ method: "POST" })
	.validator(PostingInput)
	.handler(async ({ data }) => {
		const [{ env }, { getRequestHeader }, { getDb }, store, guard] = await Promise.all([
			import("cloudflare:workers"),
			import("@tanstack/react-start/server"),
			import("#/server/db"),
			import("#/server/saved-checks-data"),
			import("#/lib/save-guard"),
		]);
		const db = await getDb();
		const now = new Date();
		const refused = await guard.checkSaveAllowed(env.SAVE_LIMITER, getRequestHeader("CF-Connecting-IP"), () =>
			store.countSavedSince(db, guard.startOfUtcDay(now)),
		);
		if (refused) throw new Error(refused);

		const saved = toSaved(data, scoreGhostRisk(data, now), now);
		if (JSON.stringify(saved).length > MAX_RESULT_CHARS) throw new Error("That result is too large to save.");

		const id = newCheckId();
		await store.deleteExpired(db, now);
		await store.insertCheck(db, { id, createdAt: now.toISOString(), ...saved });
		return { id };
	});

/** One saved check for the /c/<id> page; a missing or expired id is a 404. */
export const getCheck = createServerFn({ method: "GET" })
	.validator(z.object({ id: z.string() }))
	.handler(async ({ data }) => {
		const id = CheckId.safeParse(data.id);
		if (!id.success) throw notFound();
		const [{ getDb }, { selectCheck }] = await Promise.all([
			import("#/server/db"),
			import("#/server/saved-checks-data"),
		]);
		const check = await selectCheck(await getDb(), id.data, new Date());
		if (!check) throw notFound();
		return check;
	});
