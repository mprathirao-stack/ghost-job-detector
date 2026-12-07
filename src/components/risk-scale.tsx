import type { Band } from "#/lib/ghost-rules";
import { BAND_LABEL } from "#/lib/result-text";
import { cn } from "#/lib/utils";

/** A posting whose bottom edge has become a ghost's wavy hem (as in the logo). */
const GHOST_BODY =
	"M6 8a4 4 0 0 1 4-4h9l7 7v16c-1.25 1.6-2.75 1.6-4 0s-2.75-1.6-4 0-2.75 1.6-4 0-2.75-1.6-4 0-2.75 1.6-4 0z";
/** A posting's folded top corner. */
const GHOST_FOLD = "M19 4v5a2 2 0 0 0 2 2h5";

/** A classic ghost's outline: a dome with a wavy hem. */
const GHOST = "M7 27V13a9 9 0 0 1 18 0v14c-1.5 1.6-3 1.6-4.5 0s-3-1.6-4.5 0-3 1.6-4.5 0-3-1.6-4.5 0z";

const STEPS: { band: Band; colour: string; tile: string; picture: React.ReactNode }[] = [
	{
		band: "low",
		colour: "text-real",
		tile: "border-real/30 bg-real/5",
		// A plain posting: solid, with its text lines. A real opening.
		picture: (
			<>
				<path d="M6 8a4 4 0 0 1 4-4h9l7 7v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" className="fill-current/15" />
				<path d="M6 8a4 4 0 0 1 4-4h9l7 7v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" stroke="currentColor" />
				<path d={GHOST_FOLD} stroke="currentColor" />
				<path d="M11 15h10M11 19h10M11 23h6" stroke="currentColor" strokeWidth={1.5} />
			</>
		),
	},
	{
		band: "medium",
		colour: "text-chart-3",
		tile: "border-chart-3/40 bg-chart-3/10",
		// The posting is turning into a ghost: the logo.
		picture: (
			<>
				<path d={GHOST_BODY} className="fill-current/15" stroke="currentColor" />
				<path d={GHOST_FOLD} stroke="currentColor" />
				<circle cx="12.6" cy="14.2" r="1.4" fill="currentColor" />
				<circle cx="18.8" cy="14.2" r="1.4" fill="currentColor" />
				<path d="M11 21h10" stroke="currentColor" strokeWidth={1.5} />
			</>
		),
	},
	{
		band: "high",
		colour: "text-chart-4",
		tile: "border-chart-4/40 bg-chart-4/10",
		// Only a dotted outline left: a ghost job.
		picture: (
			<>
				<path d={GHOST} stroke="currentColor" strokeDasharray="0.1 3.4" strokeWidth={2.2} />
				<circle cx="12.5" cy="14" r="1.4" fill="currentColor" />
				<circle cx="19.5" cy="14" r="1.4" fill="currentColor" />
			</>
		),
	},
];

/**
 * The three risk bands as pictures, from a solid posting to a dotted ghost, with this result's band
 * marked. The band's name is written under each picture, so the colour is never the only cue.
 */
export function RiskScale({ band }: { band: Band }) {
	return (
		<ol aria-label="Risk bands" className="flex gap-2">
			{STEPS.map((step) => {
				const current = step.band === band;
				return (
					<li
						key={step.band}
						aria-current={current ? "true" : undefined}
						className={cn(
							"flex w-16 flex-col items-center gap-1 rounded-2xl border border-transparent px-1 py-2 text-[11px]",
							current && cn("font-semibold", step.tile),
						)}
					>
						<svg
							aria-hidden="true"
							viewBox="0 0 32 32"
							fill="none"
							strokeWidth={2}
							strokeLinecap="round"
							strokeLinejoin="round"
							className={cn("size-9", step.colour, !current && "opacity-40")}
						>
							{step.picture}
						</svg>
						<span className={current ? undefined : "text-muted-foreground"}>
							{BAND_LABEL[step.band].replace(" risk", "")}
						</span>
					</li>
				);
			})}
		</ol>
	);
}
