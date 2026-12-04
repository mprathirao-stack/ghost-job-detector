import { describe, expect, it } from "bun:test";
import { PostingInput, scoreGhostRisk } from "./ghost-rules";
import { resultAsText } from "./result-text";
import { daysBefore, SAMPLES } from "./samples";

const today = new Date("2026-12-02T12:00:00Z");
const url = "https://example.test";

function check(id: string) {
	const sample = SAMPLES.find((s) => s.id === id);
	if (!sample) throw new Error(`no sample ${id}`);
	return scoreGhostRisk(
		PostingInput.parse({ ...sample.posting, postedOn: daysBefore(today, sample.daysAgo) }),
		today,
	);
}

describe("resultAsText", () => {
	it("starts with the score and band and lists every flag with its weight and reason", () => {
		const result = check("mixed");
		const text = resultAsText(result, url);
		expect(text.split("\n")[0]).toBe("Ghost-job risk: 35/100 (Medium risk)");
		for (const flag of result.flags) expect(text).toContain(`+${flag.weight} ${flag.title}: ${flag.reason}`);
		expect(text).toContain("Signs of a real opening:\n−10 Says who you'd report to");
		expect(text.endsWith(`Checked with ${url}`)).toBe(true);
	});

	it("says 'No red flags' when there are none", () => {
		expect(resultAsText(check("healthy"), url)).toContain("No red flags.");
	});

	it("never includes the posting's own text", () => {
		const sample = SAMPLES.find((s) => s.id === "healthy");
		const firstSentence = sample?.posting.text.split(".")[0] ?? "missing";
		expect(resultAsText(check("healthy"), url)).not.toContain(firstSentence);
	});
});
