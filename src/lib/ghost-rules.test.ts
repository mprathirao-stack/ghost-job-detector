import { describe, expect, it } from "bun:test";
import { bandFor, type Posting, PostingInput, scoreGhostRisk } from "./ghost-rules";

const today = new Date("2026-12-02T12:00:00Z");

/** A healthy-looking posting: about 170 words, a pay range, a location, a named company. */
const goodText = `Senior Data Platform Program Manager, Acme Health, Chicago, IL (hybrid).
Pay range: $150,000 - $180,000 a year plus bonus.
You will report to the Director of Data Engineering and lead the migration of our analytics
warehouse to Apache Iceberg. In your first 90 days you will map the twelve pipelines that feed
claims reporting, agree a cut-over plan with the four owning teams, and run the weekly program
review. You will own the risk register, the launch checklist and the budget for cloud storage.
What you will do: write the program plan and keep it current; run planning with engineering,
security and finance; track storage and compute cost per team and publish it monthly; work with
the compliance team so every table has an owner and a retention rule; report status to the VP.
What you bring: five or more years running technical programs; hands-on SQL; experience with Spark
or a similar engine; clear writing. Interviews: a 30 minute call with the recruiter, a 45 minute
call with the hiring manager, then a panel with the engineering leads. We aim to make a decision
within three weeks of your first call and the role starts in January.`.repeat(1);

function posting(overrides: Partial<Posting> = {}): Posting {
	return { company: "Acme Health", text: goodText, ...overrides };
}

function flagIds(p: Posting) {
	return scoreGhostRisk(p, today).flags.map((f) => f.id);
}

describe("PostingInput", () => {
	it("trims text and turns empty optional fields into nothing", () => {
		const parsed = PostingInput.parse({
			company: "  ",
			postedOn: "",
			text: `  ${goodText}  `,
			timesReposted: "",
		});
		expect(parsed.text).toBe(goodText);
		expect(parsed.company).toBeUndefined();
		expect(parsed.postedOn).toBeUndefined();
		expect(parsed.timesReposted).toBeUndefined();
	});

	it("rejects a posting that is too short to judge", () => {
		expect(PostingInput.safeParse({ text: "Data PM, remote" }).success).toBe(false);
	});

	it("rejects a date in the wrong format and a negative repost count", () => {
		expect(PostingInput.safeParse({ postedOn: "12/01/2026", text: goodText }).success).toBe(false);
		expect(PostingInput.safeParse({ text: goodText, timesReposted: -1 }).success).toBe(false);
	});
});

describe("a healthy posting", () => {
	it("raises no flags and scores 0 (low)", () => {
		const result = scoreGhostRisk(posting({ postedOn: "2026-11-25", timesReposted: 0 }), today);
		expect(result.flags).toEqual([]);
		expect(result.score).toBe(0);
		expect(result.band).toBe("low");
	});
});

describe("each rule", () => {
	it("stale-posting: flags 30+ days, more weight at 60+", () => {
		expect(flagIds(posting({ postedOn: "2026-11-10" }))).not.toContain("stale-posting");
		const month = scoreGhostRisk(posting({ postedOn: "2026-10-20" }), today).flags[0];
		const old = scoreGhostRisk(posting({ postedOn: "2026-08-01" }), today).flags[0];
		expect(month?.id).toBe("stale-posting");
		expect(old?.id).toBe("stale-posting");
		expect(old?.weight ?? 0).toBeGreaterThan(month?.weight ?? 0);
		expect(old?.reason).toContain("123 days");
	});

	it("reposted: flags any repost, more weight at 3+", () => {
		expect(flagIds(posting({ timesReposted: 0 }))).not.toContain("reposted");
		const once = scoreGhostRisk(posting({ timesReposted: 1 }), today).flags[0];
		const often = scoreGhostRisk(posting({ timesReposted: 4 }), today).flags[0];
		expect(once?.id).toBe("reposted");
		expect(often?.weight ?? 0).toBeGreaterThan(once?.weight ?? 0);
	});

	it("no-pay-range: flags a posting with no pay figure", () => {
		const text = goodText.replace("Pay range: $150,000 - $180,000 a year plus bonus.", "");
		expect(flagIds(posting({ text }))).toContain("no-pay-range");
		const hourly = goodText.replace("$150,000 - $180,000 a year", "$70 to $85 per hour");
		expect(flagIds(posting({ text: hourly }))).not.toContain("no-pay-range");
		const kRange = goodText.replace("$150,000 - $180,000", "150k-180k");
		expect(flagIds(posting({ text: kRange }))).not.toContain("no-pay-range");
	});

	it("evergreen-wording: flags talent-pool and future-opening language", () => {
		const text = `${goodText} We are always accepting applications to build our talent pool.`;
		const flag = scoreGhostRisk(posting({ text }), today).flags.find((f) => f.id === "evergreen-wording");
		expect(flag?.reason).toContain("always accepting applications");
	});

	it("generic-buzzwords: flags three or more filler phrases", () => {
		const two = `${goodText} We are fast-paced and want a self-starter.`;
		expect(flagIds(posting({ text: two }))).not.toContain("generic-buzzwords");
		const three = `${two} You will wear many hats.`;
		expect(flagIds(posting({ text: three }))).toContain("generic-buzzwords");
	});

	it("too-short: flags a posting under 150 words", () => {
		const text = goodText.split(/\s+/).slice(0, 100).join(" ");
		expect(flagIds(posting({ text }))).toContain("too-short");
	});

	it("no-location: flags a posting with no place or work arrangement", () => {
		const text = goodText.replace("Chicago, IL (hybrid)", "Location to be discussed");
		expect(flagIds(posting({ text }))).toContain("no-location");
		const remote = goodText.replace("Chicago, IL (hybrid)", "Remote, US");
		expect(flagIds(posting({ text: remote }))).not.toContain("no-location");
	});

	it("hidden-company: flags no company name or a 'confidential client'", () => {
		expect(flagIds(posting({ company: undefined, text: goodText }))).not.toContain("hidden-company");
		const text = goodText.replace("Acme Health", "a confidential client");
		expect(flagIds(posting({ company: undefined, text }))).toContain("hidden-company");
	});

	it("experience-mismatch: flags an entry-level role asking for many years", () => {
		const text = `${goodText} This is an entry-level role. Requires 7+ years of experience.`;
		expect(flagIds(posting({ text }))).toContain("experience-mismatch");
		const fine = `${goodText} This is an entry-level role. Requires 1+ years of experience.`;
		expect(flagIds(posting({ text: fine }))).not.toContain("experience-mismatch");
	});
});

describe("the score", () => {
	it("adds the weights and caps at 100", () => {
		const text = `Exciting opportunity at a confidential client! Fast-paced, self-starter, rockstar,
			wear many hats. Entry level, 8+ years required. Always accepting applications for future
			opportunities in our talent community.`;
		const result = scoreGhostRisk(
			{ postedOn: "2026-05-01", text: text.padEnd(60, "."), timesReposted: 5 },
			today,
		);
		expect(result.score).toBe(100);
		expect(result.band).toBe("high");
		expect(result.flags.length).toBeGreaterThanOrEqual(8);
		for (const flag of result.flags) expect(flag.reason.length).toBeGreaterThan(20);
	});

	it("puts the heaviest flags first", () => {
		const text = goodText.replace("Pay range: $150,000 - $180,000 a year plus bonus.", "");
		const { flags } = scoreGhostRisk(posting({ postedOn: "2026-08-01", text }), today);
		const weights = flags.map((f) => f.weight);
		expect(weights).toEqual([...weights].sort((a, b) => b - a));
	});
});

describe("bandFor", () => {
	it("splits at 30 and 60", () => {
		expect(bandFor(29)).toBe("low");
		expect(bandFor(30)).toBe("medium");
		expect(bandFor(59)).toBe("medium");
		expect(bandFor(60)).toBe("high");
	});
});
