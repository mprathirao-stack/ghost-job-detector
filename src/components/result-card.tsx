import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { RiskScale } from "#/components/risk-scale";
import { Button } from "#/components/ui/button";
import { type Band, type GhostResult, RED_RULE_COUNT } from "#/lib/ghost-rules";
import { BAND_LABEL, resultAsText } from "#/lib/result-text";
import { SITE_URL } from "#/lib/site";
import { cn } from "#/lib/utils";

const BAND_STYLE: Record<Band, string> = {
	low: "border-real/30 bg-real/5 text-foreground",
	medium: "border-chart-3/40 bg-chart-3/10 text-foreground",
	high: "border-chart-4/40 bg-chart-4/10 text-foreground",
};

/**
 * The score, its band, every red flag and green flag with its reason, and a copy button. When the
 * form has changed since the check (`outOfDate`), the result is dimmed, a note says to check again,
 * and copying is turned off so an old score can't be passed on as current.
 */
export function ResultCard({ result, outOfDate }: { result: GhostResult; outOfDate: boolean }) {
	const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");

	async function copy() {
		try {
			await navigator.clipboard.writeText(resultAsText(result, SITE_URL));
			setCopied("copied");
		} catch {
			setCopied("failed");
		}
	}

	return (
		<div className="relative rounded-3xl border bg-card p-7 shadow-sm">
			{/* Placed over the card's top edge, so showing it doesn't push the result down. */}
			<p
				role="status"
				className="-translate-x-1/2 absolute top-0 left-1/2 w-max max-w-[calc(100%-2rem)] -translate-y-1/2 rounded-full border border-chart-3/60 bg-background px-3 py-1 text-center font-medium text-xs shadow-sm empty:hidden"
			>
				{outOfDate && "You've edited the posting. Check again to update the score."}
			</p>
			<div className={cn("transition-opacity", outOfDate && "opacity-60")}>
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<h2 className="text-[13px] text-muted-foreground">Ghost-job risk</h2>
						<p className="font-display font-semibold text-5xl tabular-nums tracking-tight">
							{result.score}
							<span className="text-2xl text-muted-foreground">/100</span>
						</p>
						<span
							className={cn(
								"mt-2 inline-block rounded-full border px-3 py-1 font-semibold text-sm",
								BAND_STYLE[result.band],
							)}
						>
							{BAND_LABEL[result.band]}
						</span>
					</div>
					<RiskScale band={result.band} />
				</div>

				{result.notice && (
					<p className="mt-6 rounded-2xl border border-chart-3/40 bg-chart-3/10 p-4 text-sm leading-relaxed">
						{result.notice}
					</p>
				)}

				{result.flags.length === 0 ? (
					<p className="mt-6 text-muted-foreground">
						No red flags. None of the {RED_RULE_COUNT} red-flag rules found a sign of a ghost job; the more
						details you fill in (date posted, times reposted), the more the rules can check.
					</p>
				) : (
					<ul aria-label="Red flags" className="mt-6 space-y-3">
						{result.flags.map((flag) => (
							<li key={flag.id} className="rounded-2xl border bg-background p-4">
								<div className="flex items-baseline justify-between gap-3">
									<p className="font-semibold">{flag.title}</p>
									<p className="text-muted-foreground text-xs tabular-nums">+{flag.weight}</p>
								</div>
								<p className="mt-1 text-muted-foreground text-sm leading-relaxed">{flag.reason}</p>
							</li>
						))}
					</ul>
				)}

				{result.greenFlags.length > 0 && (
					<>
						<h3 className="mt-6 font-semibold text-sm">Signs of a real opening</h3>
						<ul aria-label="Signs of a real opening" className="mt-3 space-y-3">
							{result.greenFlags.map((flag) => (
								<li key={flag.id} className="rounded-2xl border border-real/30 bg-real/5 p-4">
									<div className="flex items-baseline justify-between gap-3">
										<p className="font-semibold">{flag.title}</p>
										<p className="text-real text-xs tabular-nums">−{flag.weight}</p>
									</div>
									<p className="mt-1 text-muted-foreground text-sm leading-relaxed">{flag.reason}</p>
								</li>
							))}
						</ul>
					</>
				)}

				<div className="mt-6 flex flex-wrap items-center justify-between gap-3">
					<p className="text-muted-foreground text-xs">
						Red flags add their weight, green flags take theirs off (30 at most), and the total stays between
						0 and 100. The score shows warning signs; it does not prove the job is fake.
					</p>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="rounded-full"
						onClick={copy}
						disabled={outOfDate}
					>
						{copied === "copied" ? <Check /> : <Copy />}
						Copy result
					</Button>
				</div>
				<p role="status" className="mt-2 text-muted-foreground text-xs empty:hidden">
					{!outOfDate && copied === "copied" && "Copied the score and its reasons (not the posting)."}
					{!outOfDate && copied === "failed" && "Your browser blocked copying; select the text instead."}
				</p>
			</div>
		</div>
	);
}
