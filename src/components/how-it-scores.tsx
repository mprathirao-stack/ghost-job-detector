import { RULE_GUIDE } from "#/lib/ghost-rules";

/** "How the score works": every rule, what it looks for and its points, built from RULE_GUIDE. */
export function HowItScores() {
	const groups = [
		{ kind: "red", heading: "Red flags add points" },
		{ kind: "green", heading: "Signs of a real opening take points off" },
	] as const;
	return (
		<details className="group mt-6 rounded-3xl border bg-card p-7 shadow-sm">
			<summary className="cursor-pointer font-semibold">How the score works</summary>
			<p className="mt-4 max-w-3xl text-muted-foreground text-sm leading-relaxed">
				Each rule is a small check on the text and the details you give. The score is the red flags' points
				minus the green flags' points (at most 30 off in total), kept between 0 and 100: 0 to 29 is low risk,
				30 to 59 medium, 60 and over high. The weights are judgment calls, not fitted to hiring outcomes, so a
				high score shows warning signs; it does not prove a job is fake.
			</p>
			{groups.map(({ kind, heading }) => (
				<div key={kind} className="mt-6">
					<h3 className="font-semibold text-sm">{heading}</h3>
					<ul className="mt-2 divide-y text-sm">
						{RULE_GUIDE.filter((rule) => rule.kind === kind).map((rule) => (
							<li key={rule.id} className="grid gap-1 py-2 sm:grid-cols-[14rem_1fr_12rem] sm:gap-4">
								<span className="font-medium">{rule.title}</span>
								<span className="text-muted-foreground">{rule.looksFor}</span>
								<span className="text-muted-foreground tabular-nums sm:text-right">{rule.points}</span>
							</li>
						))}
					</ul>
				</div>
			))}
		</details>
	);
}
