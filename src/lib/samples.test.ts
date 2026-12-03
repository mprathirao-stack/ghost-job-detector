import { describe, expect, it } from "bun:test";
import { PostingInput, scoreGhostRisk } from "./ghost-rules";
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
		expect(result.band).toBe("low");
	});

	it("the ghostly sample scores high and fires most rules", () => {
		const result = score("ghostly");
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
