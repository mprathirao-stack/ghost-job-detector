import { describe, expect, it } from "bun:test";
import { scoreGhostRisk } from "#/lib/ghost-rules";
import { SAMPLES } from "#/lib/samples";
import { CheckId, expiresOn, MAX_RESULT_CHARS, newCheckId, toSaved } from "#/lib/saved-check";

const found = SAMPLES.find((s) => s.id === "ghostly");
if (!found) throw new Error("the ghost sample is missing");
const ghost = found;
const today = new Date("2026-12-07T15:00:00Z");

describe("newCheckId", () => {
	it("makes 12-character ids that pass the id check", () => {
		for (let i = 0; i < 200; i++) expect(CheckId.safeParse(newCheckId()).success).toBe(true);
	});

	it("doesn't repeat", () => {
		const ids = new Set(Array.from({ length: 2000 }, newCheckId));
		expect(ids.size).toBe(2000);
	});

	it("refuses anything that isn't an id", () => {
		for (const bad of ["", "short", "ABCDEFGHJKMN", "abcdefghjkm0", "abcdefghjkmn1", "../../etc/pas"]) {
			expect(CheckId.safeParse(bad).success).toBe(false);
		}
	});
});

describe("toSaved", () => {
	const result = scoreGhostRisk(ghost.posting, today);
	const saved = toSaved(ghost.posting, result, today);

	it("keeps the score, band, flags, company and date", () => {
		expect(saved.result.score).toBe(result.score);
		expect(saved.result.band).toBe(result.band);
		expect(saved.result.flags.map((f) => f.id)).toEqual(result.flags.map((f) => f.id));
		expect(saved.checkedOn).toBe("2026-12-07");
		expect(saved.company).toBe(ghost.posting.company ?? null);
	});

	it("never keeps the posting text", () => {
		const stored = JSON.stringify(saved);
		expect(stored).not.toContain(ghost.posting.text);
		expect(stored).not.toContain(ghost.posting.text.slice(0, 80));
		expect(stored.length).toBeLessThan(MAX_RESULT_CHARS);
	});
});

describe("expiresOn", () => {
	it("is 90 days after the save", () => {
		expect(expiresOn("2026-12-07T15:00:00.000Z")).toBe("2027-03-07");
	});
});
