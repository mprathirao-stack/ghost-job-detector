import { z } from "zod";

// The ghost-job rules. Each rule looks at one posting and either returns a red flag (with a weight
// and a plain-English reason) or nothing. The score is the sum of the weights, capped at 100.
// Plain functions with no database or network, so every rule is tested on its own.

/** Empty form fields arrive as "" — treat them as "not given". */
const blankToUndefined = (value: unknown) =>
	typeof value === "string" && value.trim() === "" ? undefined : value;

/** What someone may submit. The server checks it again, whatever the page did. */
export const PostingInput = z.object({
	company: z.preprocess(
		blankToUndefined,
		z.string().trim().max(120, "Keep the company name under 120 characters").optional(),
	),
	postedOn: z.preprocess(blankToUndefined, z.iso.date("Use a date like 2026-11-30").optional()),
	text: z
		.string()
		.trim()
		.min(50, "Paste the whole posting (at least a few sentences)")
		.max(20_000, "That's longer than any real posting; paste just the job description"),
	timesReposted: z.preprocess(
		blankToUndefined,
		z.coerce
			.number()
			.int("Use a whole number")
			.min(0, "Can't be negative")
			.max(100, "Use a number up to 100")
			.optional(),
	),
});
export type Posting = z.output<typeof PostingInput>;

export const Flag = z.object({
	id: z.string(),
	reason: z.string(),
	title: z.string(),
	weight: z.number().int().positive(),
});
export type Flag = z.infer<typeof Flag>;

export const Band = z.enum(["low", "medium", "high"]);
export type Band = z.infer<typeof Band>;

export function bandFor(score: number): Band {
	if (score >= 60) return "high";
	if (score >= 30) return "medium";
	return "low";
}

type Rule = (posting: Posting, today: Date) => Flag | null;

const DAY_MS = 24 * 60 * 60 * 1000;

const stalePosting: Rule = ({ postedOn }, today) => {
	if (!postedOn) return null;
	const days = Math.floor((today.getTime() - Date.parse(`${postedOn}T00:00:00Z`)) / DAY_MS);
	if (days < 30) return null;
	return {
		id: "stale-posting",
		reason: `It has been up for ${days} days. Most real roles are filled or closed within a month or two; postings left open this long are often kept up to collect résumés.`,
		title: "Posted a long time ago",
		weight: days >= 60 ? 25 : 10,
	};
};

const reposted: Rule = ({ timesReposted }) => {
	if (!timesReposted) return null;
	return {
		id: "reposted",
		reason: `You've seen it reposted ${timesReposted} time${timesReposted === 1 ? "" : "s"}. Reposting the same role keeps it near the top of job boards without anyone being hired.`,
		title: "Reposted",
		weight: timesReposted >= 3 ? 20 : 10,
	};
};

const noPayRange: Rule = ({ text }) => {
	const hasPay = /[$£€]\s?\d/.test(text) || /\b\d{2,3}\s?k\b/i.test(text);
	if (hasPay) return null;
	return {
		id: "no-pay-range",
		reason:
			"There's no pay figure. Several US states (including California, Colorado, Illinois, New York and Washington) require a pay range in postings, so leaving it out can mean nobody has budgeted for the role.",
		title: "No pay range",
		weight: 15,
	};
};

const EVERGREEN_PHRASES = [
	"always accepting applications",
	"talent pool",
	"talent community",
	"future opportunities",
	"future openings",
	"future consideration",
	"may not be an active",
	"not currently open",
	"evergreen",
	"ongoing basis",
	"pipeline of candidates",
];

const evergreenWording: Rule = ({ text }) => {
	const lower = text.toLowerCase();
	const found = EVERGREEN_PHRASES.filter((phrase) => lower.includes(phrase));
	if (found.length === 0) return null;
	return {
		id: "evergreen-wording",
		reason: `It says "${found.join('", "')}". That wording means the company is collecting applications for later, not hiring for an open seat now.`,
		title: "Collecting résumés for later",
		weight: 25,
	};
};

const BUZZWORDS = [
	"fast-paced",
	"self-starter",
	"rockstar",
	"ninja",
	"wear many hats",
	"dynamic environment",
	"other duties as assigned",
	"exciting opportunity",
	"work hard, play hard",
	"hit the ground running",
	"go-getter",
	"results-driven",
];

const genericBuzzwords: Rule = ({ text }) => {
	const lower = text.toLowerCase();
	const found = BUZZWORDS.filter((phrase) => lower.includes(phrase));
	if (found.length < 3) return null;
	return {
		id: "generic-buzzwords",
		reason: `It leans on filler phrases (${found.join(", ")}) instead of saying what the job actually involves. Copy-paste postings are more likely to be placeholders.`,
		title: "Generic filler instead of real duties",
		weight: 10,
	};
};

const tooShort: Rule = ({ text }) => {
	const words = text.split(/\s+/).filter(Boolean).length;
	if (words >= 150) return null;
	return {
		id: "too-short",
		reason: `It's only ${words} words. A team that is really hiring usually describes the work, the team and what success looks like.`,
		title: "Very little detail",
		weight: 15,
	};
};

const noLocation: Rule = ({ text }) => {
	const hasArrangement = /\b(remote|hybrid|on-?site|in-office|relocat\w*)\b/i.test(text);
	const hasCityState = /\b[A-Z][a-z]+,\s?[A-Z]{2}\b/.test(text);
	if (hasArrangement || hasCityState) return null;
	return {
		id: "no-location",
		reason:
			"It doesn't say where the job is or whether it's remote, hybrid or on-site. A real opening has a real seat somewhere.",
		title: "No location",
		weight: 10,
	};
};

const hiddenCompany: Rule = ({ text }) => {
	const match =
		/\b(confidential (client|company)|undisclosed (client|company)|our client|a leading (company|firm|organization))\b/i.exec(
			text,
		);
	if (!match) return null;
	return {
		id: "hidden-company",
		reason: `It hides who the employer is ("${match[0]}"). Recruiters sometimes post roles like this to build a list of candidates before they have a real opening.`,
		title: "Employer not named",
		weight: 15,
	};
};

const experienceMismatch: Rule = ({ text }) => {
	if (!/\b(entry[- ]level|junior)\b/i.test(text)) return null;
	const years = [...text.matchAll(/(\d+)\s*\+?\s*years/gi)].map((m) => Number(m[1]));
	const most = Math.max(0, ...years);
	if (most < 3) return null;
	return {
		id: "experience-mismatch",
		reason: `It calls itself entry-level or junior but asks for ${most}+ years of experience. Requirements that contradict each other suggest nobody has thought hard about the role.`,
		title: "Requirements don't add up",
		weight: 10,
	};
};

const RULES: Rule[] = [
	stalePosting,
	reposted,
	noPayRange,
	evergreenWording,
	genericBuzzwords,
	tooShort,
	noLocation,
	hiddenCompany,
	experienceMismatch,
];

/** Run every rule. `today` is passed in so tests give the same answer every day. */
export function scoreGhostRisk(posting: Posting, today: Date) {
	const flags = RULES.map((rule) => rule(posting, today))
		.filter((flag) => flag !== null)
		.sort((a, b) => b.weight - a.weight);
	const score = Math.min(
		100,
		flags.reduce((sum, flag) => sum + flag.weight, 0),
	);
	return { band: bandFor(score), flags, score };
}
