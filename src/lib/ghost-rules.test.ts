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

describe("false positives and edge cases", () => {
	it("no-pay-range: a 401k or a funding round is not a pay figure", () => {
		const noPay = goodText.replace("Pay range: $150,000 - $180,000 a year plus bonus.", "");
		expect(flagIds(posting({ text: `${noPay} Benefits include a 401k match.` }))).toContain("no-pay-range");
		expect(flagIds(posting({ text: `${noPay} We raised $40 million last year.` }))).toContain("no-pay-range");
		const coded = goodText.replace("$150,000 - $180,000", "150,000 - 180,000 USD");
		expect(flagIds(posting({ text: coded }))).not.toContain("no-pay-range");
	});

	it("evergreen-wording: ordinary uses of 'ongoing basis' and 'Evergreen' don't count", () => {
		const text = `${goodText} You will support the Evergreen claims system on an ongoing basis.`;
		expect(flagIds(posting({ text }))).not.toContain("evergreen-wording");
		const real = `${goodText} We accept applications on an ongoing basis.`;
		expect(flagIds(posting({ text: real }))).toContain("evergreen-wording");
	});

	it("phrases still match across line breaks and any kind of hyphen", () => {
		const text = `${goodText} Join our talent\npool. We are fast paced, want a self‑starter who will wear many hats.`;
		const ids = flagIds(posting({ text }));
		expect(ids).toContain("evergreen-wording");
		expect(ids).toContain("generic-buzzwords");
	});

	it("experience-mismatch: only counts years of experience, and uses the lower end of a range", () => {
		const history = `${goodText} A junior role at a firm founded 25 years ago.`;
		expect(flagIds(posting({ text: history }))).not.toContain("experience-mismatch");
		const range = `${goodText} This is an entry-level role. Requires 3-5 years of experience.`;
		const flag = scoreGhostRisk(posting({ text: range }), today).flags.find(
			(f) => f.id === "experience-mismatch",
		);
		expect(flag?.reason).toContain("3+ years");
	});

	it("hidden-company: 'a leading firm' only counts when no company is named", () => {
		const text = `${goodText} Acme Health is a leading firm in health insurance.`;
		expect(flagIds(posting({ text }))).not.toContain("hidden-company");
		expect(flagIds(posting({ company: undefined, text: text.replaceAll("Acme Health", "We") }))).toContain(
			"hidden-company",
		);
		const agency = `${goodText} Our client is hiring.`;
		expect(flagIds(posting({ text: agency }))).toContain("hidden-company");
	});

	it("no-location: 'on site', 'in office' and 'work from home' count as a location", () => {
		for (const where of ["on site three days a week", "in office", "work from home"]) {
			const text = goodText.replace("Chicago, IL (hybrid)", where);
			expect(flagIds(posting({ text }))).not.toContain("no-location");
		}
	});

	it("too-short: says '1 word', not '1 words'", () => {
		const text = "x".repeat(60);
		const flag = scoreGhostRisk(posting({ text }), today).flags.find((f) => f.id === "too-short");
		expect(flag?.reason).toContain("only 1 word.");
	});

	it("warns when a posting isn't in English, since the rules only read English", () => {
		expect(scoreGhostRisk(posting(), today).notice).toBeUndefined();
		const chinese = "这是一个数据平台项目经理的职位描述，薪资面议。".repeat(10);
		expect(scoreGhostRisk(posting({ text: chinese }), today).notice).toContain("English");
		const spanish =
			"Buscamos un gerente de programas técnicos para nuestro equipo de datos en Madrid. Ofrecemos un salario competitivo, horario flexible y formación continua. Requisitos: cinco años de experiencia en proyectos de datos y buen nivel de inglés.";
		expect(scoreGhostRisk(posting({ text: spanish }), today).notice).toContain("English");
	});

	it("a future posting date is not flagged as stale", () => {
		expect(flagIds(posting({ postedOn: "2027-03-01" }))).not.toContain("stale-posting");
	});
});

describe("green flags", () => {
	const plain = goodText
		.replace("You will report to the Director of Data Engineering and lead", "You will lead")
		.replace(/Interviews:[\s\S]*$/, "");

	function greenIds(p: Posting) {
		return scoreGhostRisk(p, today).greenFlags.map((f) => f.id);
	}

	it("the healthy fixture shows all three", () => {
		expect(greenIds(posting()).sort()).toEqual(["interview-steps", "named-manager", "start-date"]);
		expect(greenIds(posting({ text: plain }))).toEqual([]);
	});

	it("named-manager: needs a role after 'report to', not just any words", () => {
		const vp = scoreGhostRisk(
			posting({ text: `${plain} You will report to the VP of Product and work.` }),
			today,
		);
		expect(vp.greenFlags[0]?.reason).toContain('("report to the VP of Product")');
		expect(greenIds(posting({ text: `${plain} You will report to stakeholders weekly.` }))).toEqual([]);
	});

	it("interview-steps: needs at least two named steps", () => {
		expect(greenIds(posting({ text: `${plain} Expect a phone screen.` }))).toEqual([]);
		const two = `${plain} Expect a phone screen, then a technical interview.`;
		const flag = scoreGhostRisk(posting({ text: two }), today).greenFlags[0];
		expect(flag?.reason).toContain("phone screen, technical interview");
	});

	it("start-date: a start month or a decision timeline counts; the words 'start date' alone don't", () => {
		expect(greenIds(posting({ text: `${plain} The role starts in March.` }))).toEqual(["start-date"]);
		expect(greenIds(posting({ text: `${plain} We decide within two weeks.` }))).toEqual([]);
		expect(greenIds(posting({ text: `${plain} Expect a decision within two weeks.` }))).toEqual([
			"start-date",
		]);
		expect(greenIds(posting({ text: `${plain} Start date to be agreed.` }))).toEqual([]);
	});

	it("requisition-number: an id with a digit counts; the word 'requisition' alone doesn't", () => {
		for (const line of ["Req ID: R-12345", "Requisition #2026-0457", "Job Req No. JR104233", "req 88231"]) {
			expect(greenIds(posting({ text: `${plain} ${line}` }))).toEqual(["requisition-number"]);
		}
		const flag = scoreGhostRisk(posting({ text: `${plain} Req ID: R-12345.` }), today).greenFlags[0];
		expect(flag?.reason).toContain('("Req ID: R-12345")');
		for (const line of [
			"This is an evergreen requisition.",
			"Requisition approved by finance.",
			"Requires 5 years of SQL.",
			"Req: 3+ years",
		]) {
			expect(greenIds(posting({ text: `${plain} ${line}` }))).toEqual([]);
		}
	});

	it("green flags take off 30 points at most, however many fire", () => {
		const noPay = goodText.replace("Pay range: $150,000 - $180,000 a year plus bonus.", "");
		const text = `${noPay} Req ID: R-12345.`;
		const result = scoreGhostRisk(posting({ postedOn: "2026-08-01", text }), today);
		expect(result.greenFlags.length).toBe(4);
		// red: 25 + 15 = 40; green: 4 × 10 = 40, capped at 30
		expect(result.score).toBe(10);
	});

	it("each green flag takes its weight off the score, which never goes below 0", () => {
		const noPay = goodText.replace("Pay range: $150,000 - $180,000 a year plus bonus.", "");
		const result = scoreGhostRisk(posting({ postedOn: "2026-08-01", text: noPay }), today);
		// red: stale 60+ days (25) + no pay (15) = 40; green: 3 × 10 = 30
		expect(result.score).toBe(10);
		expect(result.band).toBe("low");
		expect(scoreGhostRisk(posting(), today).score).toBe(0);
	});

	it("can't pull a posting that is over the cap back under it", () => {
		const text = `${goodText} Our client is always accepting applications for future opportunities. Fast-paced self-starter rockstar.`;
		const result = scoreGhostRisk(posting({ postedOn: "2026-05-01", text, timesReposted: 6 }), today);
		expect(result.greenFlags.length).toBe(3);
		// red: 25 + 20 + 25 + 15 + 10 = 95, minus 30 green = 65: still high
		expect(result.score).toBe(65);
		expect(result.band).toBe("high");
	});
});
