import { describe, expect, it } from "bun:test";
import { GREEN_RULE_COUNT, PostingInput, RED_RULE_COUNT, RULE_GUIDE, scoreGhostRisk } from "./ghost-rules";
import { daysBefore, SAMPLES } from "./samples";

const today = new Date("2026-12-02T12:00:00Z");

function score(id: string) {
	const sample = SAMPLES.find((s) => s.id === id);
	if (!sample) throw new Error(`no sample ${id}`);
	const posting = PostingInput.parse({ ...sample.posting, postedOn: daysBefore(today, sample.daysAgo) });
	return scoreGhostRisk(posting, today);
}

describe("the sample postings", () => {
	it("the healthy sample passes the form's checks and scores low with no flags", () => {
		const result = score("healthy");
		expect(result.flags).toEqual([]);
		expect(result.greenFlags.map((f) => f.id).sort()).toEqual([
			"interview-steps",
			"named-manager",
			"requisition-number",
			"start-date",
		]);
		expect(result.score).toBe(0);
		expect(result.band).toBe("low");
	});

	it("the ghostly sample fires all nine red-flag rules (145 points), capped at 100", () => {
		const result = score("ghostly");
		expect(result.flags.length).toBe(9);
		expect(result.flags.reduce((sum, f) => sum + f.weight, 0)).toBe(145);
		expect(result.greenFlags).toEqual([]);
		expect(result.score).toBe(100);
		expect(result.band).toBe("high");
		expect(result.flags.map((f) => f.id)).toEqual(
			expect.arrayContaining(["stale-posting", "reposted", "evergreen-wording", "hidden-company"]),
		);
	});
});

describe("daysBefore", () => {
	it("counts back whole days", () => {
		expect(daysBefore(today, 95)).toBe("2026-08-29");
		expect(daysBefore(today, 0)).toBe("2026-12-02");
	});
});

describe("the 'How the score works' guide", () => {
	it("has one entry per rule, and its titles match what the rules show", () => {
		expect(RULE_GUIDE.length).toBe(RED_RULE_COUNT + GREEN_RULE_COUNT);
		// Between them the samples fire every rule, so every flag must have a matching guide line.
		const fired = SAMPLES.flatMap((s) => {
			const result = score(s.id);
			return [...result.flags, ...result.greenFlags];
		});
		expect(new Set(fired.map((f) => f.id)).size).toBe(RULE_GUIDE.length);
		for (const flag of fired) {
			expect(RULE_GUIDE.find((g) => g.id === flag.id)?.title).toBe(flag.title);
		}
	});
});

describe("the mixed sample", () => {
	it("scores medium: four red flags (45) minus one green flag (10)", () => {
		const result = score("mixed");
		expect(result.flags.map((f) => f.id).sort()).toEqual([
			"generic-buzzwords",
			"no-pay-range",
			"reposted",
			"stale-posting",
		]);
		expect(result.greenFlags.map((f) => f.id)).toEqual(["named-manager"]);
		expect(result.score).toBe(35);
		expect(result.band).toBe("medium");
	});
});
