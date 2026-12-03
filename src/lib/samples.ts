import type { Posting } from "#/lib/ghost-rules";

// Two made-up postings for the "Try a sample" buttons, so anyone can see the checker work without
// pasting a real posting. Both companies are fictional.

export type Sample = {
	id: string;
	label: string;
	/** Days before today it was posted; turned into a date when the sample is loaded. */
	daysAgo: number;
	posting: Omit<Posting, "postedOn">;
};

const HEALTHY = `Senior Technical Program Manager, Data Platform. Northwind Mutual, Chicago, IL (hybrid, three days in the office).
Pay range: $150,000 - $180,000 a year plus an annual bonus.

You will report to the Director of Data Engineering and lead the move of our claims analytics
warehouse to a modern table format. In your first 90 days you will map the twelve pipelines that
feed claims reporting, agree a cut-over plan with the four teams that own them, and run the weekly
program review with engineering, security and finance.

What you will do: write the program plan and keep it current; own the risk register and the launch
checklist; track storage and compute cost per team and publish it monthly; work with the compliance
team so every table has a named owner and a retention rule; report status to the VP of Data.

What you bring: five or more years running technical programs; hands-on SQL; experience with Spark
or a similar engine; clear writing for both engineers and executives.

How we hire: a 30 minute call with the recruiter, a 45 minute call with the hiring manager, then a
panel with two engineering leads. We aim to make a decision within three weeks of your first call,
and the role starts in January.`;

const GHOSTLY = `Product Manager - Exciting Opportunity!

Our client, a leading company in the technology space, is always accepting applications for this
role as we build a talent pool for future opportunities. We are a fast-paced, dynamic environment
looking for a results-driven self-starter who can wear many hats and hit the ground running.

Responsibilities: drive product strategy, work with stakeholders, and other duties as assigned.
This is an entry-level position. Requirements: 7+ years of product management experience and a
passion for innovation. Competitive pay.`;

/** The texts above are wrapped for reading here; join each paragraph back into one line. */
function unwrap(text: string): string {
	return text.replace(/(?<!\n)\n(?!\n)/g, " ");
}

export const SAMPLES: Sample[] = [
	{
		id: "healthy",
		label: "A healthy posting",
		daysAgo: 6,
		posting: { company: "Northwind Mutual", text: unwrap(HEALTHY), timesReposted: 0 },
	},
	{
		id: "ghostly",
		label: "A likely ghost job",
		daysAgo: 95,
		posting: { text: unwrap(GHOSTLY), timesReposted: 4 },
	},
];

/** The date `days` before `today`, as YYYY-MM-DD (what the date field and the rules expect). */
export function daysBefore(today: Date, days: number): string {
	return new Date(today.getTime() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
