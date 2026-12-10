import { z } from "zod";

// The ghost-job rules. Each rule looks at one posting and either returns a red flag (with a weight
// and a plain-English reason) or nothing. The score is the sum of the weights, capped at 100.
// Plain functions with no database or network, so every rule is tested on its own.

/** Empty form fields arrive as "" — treat them as "not given". */
const blankToUndefined = (value: unknown) =>
	typeof value === "string" && value.trim() === "" ? undefined : value;

/** The posting text's length limits, in characters (the page shows a counter against the maximum). */
export const MIN_TEXT = 50;
export const MAX_TEXT = 20_000;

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
		.min(MIN_TEXT, "Paste the whole posting (at least a few sentences)")
		.max(MAX_TEXT, "That's longer than any real posting; paste just the job description"),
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

/**
 * Text for phrase matching: lower case, every kind of hyphen and run of whitespace (line breaks
 * included) turned into one space, so "talent\npool" and "fast-paced" match "talent pool" and
 * "fast paced".
 */
export function normalize(text: string): string {
	return text
		.toLowerCase()
		.replace(/[-\u2010-\u2015\s]+/g, " ")
		.trim();
}

/** The phrases from `phrases` that appear in `text` (both compared after `normalize`). */
function findPhrases(text: string, phrases: string[]): string[] {
	const haystack = ` ${normalize(text)} `;
	return phrases.filter((phrase) => haystack.includes(normalize(phrase)));
}

const stalePosting: Rule = ({ postedOn }, today) => {
	if (!postedOn) return null;
	const days = Math.floor((today.getTime() - Date.parse(`${postedOn}T00:00:00Z`)) / DAY_MS);
	if (days < 30) return null;
	return {
		id: "stale-posting",
		reason: `It has been up for ${days} days. Many roles are filled or closed within a month or two, and a posting left open this long may be kept up to collect résumés.`,
		title: "Posted a long time ago",
		weight: days >= 60 ? 25 : 10,
	};
};

const reposted: Rule = ({ timesReposted }) => {
	if (!timesReposted) return null;
	return {
		id: "reposted",
		reason: `You've seen it reposted ${timesReposted} time${timesReposted === 1 ? "" : "s"}. Reposting the same role can keep it near the top of job boards even when nobody is being hired.`,
		title: "Reposted",
		weight: timesReposted >= 3 ? 20 : 10,
	};
};

/**
 * A pay figure: a currency sign or code next to a number ("$150,000", "150,000 USD") or a
 * "150k"-style amount. Not a 401k plan, and not a funding round ("$40 million").
 */
export function hasPayFigure(text: string): boolean {
	const money =
		/(?:[$£€₹]\s?\d[\d,.]*|\b(?:usd|eur|gbp|cad|aud|inr)\s?\d[\d,.]*|\d[\d,.]*\s?(?:usd|eur|gbp|cad|aud|inr)\b)(\s*(?:m|bn?|million|billion)\b)?/gi;
	for (const match of text.matchAll(money)) if (!match[1]) return true;
	return /\b(?!40[13]k)\d{2,3}\s?k\b/i.test(text);
}

const noPayRange: Rule = ({ text }) => {
	if (hasPayFigure(text)) return null;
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
	"evergreen role",
	"evergreen position",
	"evergreen posting",
	"evergreen requisition",
	"applications on an ongoing basis",
	"hiring on an ongoing basis",
	"pipeline of candidates",
];

const evergreenWording: Rule = ({ text }) => {
	const found = findPhrases(text, EVERGREEN_PHRASES);
	if (found.length === 0) return null;
	return {
		id: "evergreen-wording",
		reason: `It says "${found.join('", "')}". That wording suggests the company is collecting applications for later rather than hiring for an open seat now.`,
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
	const found = findPhrases(text, BUZZWORDS);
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
		reason: `It's only ${words} word${words === 1 ? "" : "s"}. A team that is really hiring usually describes the work, the team and what success looks like.`,
		title: "Very little detail",
		weight: 15,
	};
};

const noLocation: Rule = ({ text }) => {
	const hasArrangement = /\b(remote|hybrid|on[- ]?site|in[- ]office|work from home|wfh|relocat\w*)\b/i.test(
		text,
	);
	const hasCityState = /\b[A-Z][a-z]+,\s?[A-Z]{2}\b/.test(text);
	if (hasArrangement || hasCityState) return null;
	return {
		id: "no-location",
		reason:
			"It doesn't say where the job is or whether it's remote, hybrid or on-site. A real opening usually says where the person will work, even if the answer is remote.",
		title: "No location",
		weight: 10,
	};
};

const hiddenCompany: Rule = ({ company, text }) => {
	// "Our client" hides the employer whoever posted it. "A leading firm" only does when no company
	// is named anywhere: "Acme is a leading firm" is just a boast.
	const match =
		/\b(confidential (client|company)|undisclosed (client|company)|our client)\b/i.exec(text) ??
		(company ? null : /\ba leading (company|firm|organization)\b/i.exec(text));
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
	// "7+ years of product experience", "3-5 years' experience": the first number is the minimum.
	// "Founded 25 years ago" is not about experience, so the word must follow closely.
	const asked = /\b(\d{1,2})\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?\+?\s*(?:years?|yrs)\b[^.\n]{0,40}?\bexperience/gi;
	const years = [...text.matchAll(asked)].map((m) => Number(m[1]));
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

// Green flags: signs of a real, budgeted opening. Each one takes its weight off the score, with its
// own reason. They weigh less than the strongest red flags, so they can soften a score but not
// hide a posting that has been up for months collecting résumés.

const ROLE_WORDS =
	/^(director|manager|head|vp|svp|evp|vice|chief|cto|cio|cfo|ceo|coo|cpo|lead|senior|principal|president|founder)$/i;

const namedManager: Rule = ({ text }) => {
	const match = /\breport(?:s|ing)?\s+(?:directly\s+)?to\s+(?:the\s+|our\s+)?([A-Za-z]+)/i.exec(text);
	if (!match?.[1] || !ROLE_WORDS.test(match[1])) return null;
	// Quote the whole title: the capitalised words that follow ("the Head of Product").
	const rest = /^(?:\s+(?:of|for|and|&|[A-Z][\w&-]*))*/.exec(text.slice(match.index + match[0].length));
	const quote = `${match[0]}${rest?.[0] ?? ""}`.replace(/\s+(?:of|for|and|&)$/, "");
	return {
		id: "named-manager",
		reason: `It says who the role reports to ("${quote}"). Naming the manager suggests a team is waiting for this hire.`,
		title: "Says who you'd report to",
		weight: 10,
	};
};

const INTERVIEW_STEPS = [
	"phone screen",
	"recruiter screen",
	"recruiter call",
	"call with the recruiter",
	"call with a recruiter",
	"call with the hiring manager",
	"hiring manager interview",
	"interview with the hiring manager",
	"technical interview",
	"panel",
	"take home",
	"case study",
	"onsite interview",
	"final interview",
	"presentation to the team",
];

const interviewSteps: Rule = ({ text }) => {
	const found = findPhrases(text, INTERVIEW_STEPS);
	if (found.length < 2) return null;
	return {
		id: "interview-steps",
		reason: `It lays out the interview steps (${found.join(", ")}). A team that has planned how it will hire is usually ready to hire.`,
		title: "Describes the interview steps",
		weight: 10,
	};
};

const WHEN =
	"(?:january|february|march|april|may|june|july|august|september|october|november|december|early|mid|late|q[1-4]|\\d)";

const startDate: Rule = ({ text }) => {
	const match = new RegExp(
		`\\b(?:(?:start date:?\\s*(?:is\\s+)?|starts?\\s+(?:in|on|by)\\s+)${WHEN}\\w*|immediate start|decision within (?:\\w+ ){0,2}(?:days?|weeks?|months?))`,
		"i",
	).exec(text);
	if (!match) return null;
	return {
		id: "start-date",
		reason: `It gives a timeline ("${match[0]}"). Teams that are really hiring know when they need someone to start.`,
		title: "Gives a start date or timeline",
		weight: 10,
	};
};

// "Req ID: R-12345", "Requisition #2026-0457", "Job Req No. JR104233": an id from the employer's
// hiring system means someone opened and approved this opening. The id must contain a digit, so
// "an evergreen requisition" (a red flag) never counts here.
const requisitionNumber: Rule = ({ text }) => {
	const match =
		/\b(?:job\s+)?(?:requisition|req)\b\.?\s*(?:id|number|no\.?)?\s*[:#]?\s*(?=[A-Z-]*\d)[A-Z]{0,4}-?\d[\d-]{2,}\b/i.exec(
			text,
		);
	if (!match) return null;
	return {
		id: "requisition-number",
		reason: `It gives a requisition number ("${match[0]}"). That id comes from the employer's hiring system, where an opening is usually approved before it is posted.`,
		title: "Gives a requisition number",
		weight: 10,
	};
};

const GREEN_RULES: Rule[] = [namedManager, interviewSteps, startDate, requisitionNumber];

/** Green flags take off at most this many points in total (D8), however many of them fire. */
export const GREEN_CAP = 30;

const ENGLISH_WORDS = new Set([
	"the",
	"and",
	"of",
	"to",
	"you",
	"with",
	"for",
	"will",
	"our",
	"is",
	"are",
	"we",
	"your",
	"this",
]);

/**
 * A rough guess that a posting isn't in English, which the rules' phrases are written in: most
 * letters aren't A to Z (Chinese, Hindi, Arabic...), or almost none of the words are common
 * English ones like "the", "and", "you" (Spanish, German...). In the two English samples they
 * are about a quarter of the words.
 */
export function looksNonEnglish(text: string): boolean {
	const letters = text.match(/\p{L}/gu)?.length ?? 0;
	const latin = text.match(/[a-z]/gi)?.length ?? 0;
	if (letters > 0 && latin / letters < 0.5) return true;
	const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
	if (words.length < 20) return false;
	const english = words.filter((word) => ENGLISH_WORDS.has(word)).length;
	return english / words.length < 0.05;
}

export const NON_ENGLISH_NOTICE =
	"This posting doesn't look like it's in English. The rules only read English, so the score may be wrong: treat it with care.";

function run(rules: Rule[], posting: Posting, today: Date): Flag[] {
	return rules
		.map((rule) => rule(posting, today))
		.filter((flag) => flag !== null)
		.sort((a, b) => b.weight - a.weight);
}

const total = (flags: Flag[]) => flags.reduce((sum, flag) => sum + flag.weight, 0);

/**
 * Run every rule. The score is the red flags' weights minus the green flags' weights (at most
 * GREEN_CAP), kept between 0 and 100. `today` is passed in so tests give the same answer every day.
 */
export function scoreGhostRisk(posting: Posting, today: Date) {
	const flags = run(RULES, posting, today);
	const greenFlags = run(GREEN_RULES, posting, today);
	const score = Math.max(0, Math.min(100, total(flags) - Math.min(GREEN_CAP, total(greenFlags))));
	const notice = looksNonEnglish(posting.text) ? NON_ENGLISH_NOTICE : undefined;
	return { band: bandFor(score), flags, greenFlags, notice, score };
}
export type GhostResult = ReturnType<typeof scoreGhostRisk>;

/** How many red-flag and green-flag rules there are (the page's copy quotes the counts). */
export const RED_RULE_COUNT = RULES.length;
export const GREEN_RULE_COUNT = GREEN_RULES.length;

/** One line per rule for the "How the score works" explainer. A test keeps it in step with the rules. */
export type RuleGuide = {
	id: string;
	kind: "red" | "green";
	title: string;
	points: string;
	looksFor: string;
};

export const RULE_GUIDE: RuleGuide[] = [
	{
		id: "stale-posting",
		kind: "red",
		title: "Posted a long time ago",
		points: "+10, or +25 at 60+ days",
		looksFor: "A date posted 30 or more days ago.",
	},
	{
		id: "reposted",
		kind: "red",
		title: "Reposted",
		points: "+10, or +20 at 3+ times",
		looksFor: "Any number of reposts you've seen.",
	},
	{
		id: "evergreen-wording",
		kind: "red",
		title: "Collecting résumés for later",
		points: "+25",
		looksFor: '"Talent pool", "future opportunities", "always accepting applications" and similar.',
	},
	{
		id: "no-pay-range",
		kind: "red",
		title: "No pay range",
		points: "+15",
		looksFor: 'No amount of money ("$150,000", "150k", "120,000 USD").',
	},
	{
		id: "too-short",
		kind: "red",
		title: "Very little detail",
		points: "+15",
		looksFor: "Fewer than 150 words.",
	},
	{
		id: "hidden-company",
		kind: "red",
		title: "Employer not named",
		points: "+15",
		looksFor: '"Our client", "confidential company", or "a leading firm" with no company named.',
	},
	{
		id: "no-location",
		kind: "red",
		title: "No location",
		points: "+10",
		looksFor: "No city and state, and no remote, hybrid or on-site.",
	},
	{
		id: "generic-buzzwords",
		kind: "red",
		title: "Generic filler instead of real duties",
		points: "+10",
		looksFor: 'Three or more phrases like "fast-paced", "self-starter", "wear many hats".',
	},
	{
		id: "experience-mismatch",
		kind: "red",
		title: "Requirements don't add up",
		points: "+10",
		looksFor: '"Entry-level" or "junior" next to 3+ years of experience.',
	},
	{
		id: "named-manager",
		kind: "green",
		title: "Says who you'd report to",
		points: "−10",
		looksFor: '"Reports to the Director of…" or another named role.',
	},
	{
		id: "interview-steps",
		kind: "green",
		title: "Describes the interview steps",
		points: "−10",
		looksFor: "Two or more steps, like a recruiter call and a panel.",
	},
	{
		id: "start-date",
		kind: "green",
		title: "Gives a start date or timeline",
		points: "−10",
		looksFor: '"Starts in January", "a decision within three weeks".',
	},
	{
		id: "requisition-number",
		kind: "green",
		title: "Gives a requisition number",
		points: "−10",
		looksFor: '"Req ID: R-12345", "Requisition #2026-0457".',
	},
];
