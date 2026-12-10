import { createFileRoute } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { HowItScores } from "#/components/how-it-scores";
import { ResultCard } from "#/components/result-card";
import { SaveShare } from "#/components/save-share";
import { Backdrop } from "#/components/site/backdrop";
import { Eyebrow } from "#/components/site/eyebrow";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { EMPTY, type Fields, sameFields } from "#/lib/form-fields";
import { type GhostResult, MAX_TEXT, PostingInput, RED_RULE_COUNT, scoreGhostRisk } from "#/lib/ghost-rules";
import { daysBefore, SAMPLES } from "#/lib/samples";
import { cn } from "#/lib/utils";

// The whole app is this page: a form on the left, the score and its reasons on the right.
// The rules run in the browser. The posting is only sent if someone saves a check: the server
// scores it again, keeps the result and drops the text.

export const Route = createFileRoute("/")({ component: Home });

type FieldError = { field: keyof Fields | null; message: string };

const isField = (name: unknown): name is keyof Fields => typeof name === "string" && name in EMPTY;

/** The props that tie a field to the form's error message, for screen readers. */
function errorProps(error: FieldError | null, name: keyof Fields) {
	return error?.field === name ? { "aria-invalid": true, "aria-describedby": "form-error" } : {};
}

const formatCount = new Intl.NumberFormat("en-US");

function Home() {
	const [fields, setFields] = useState<Fields>(EMPTY);
	const [error, setError] = useState<FieldError | null>(null);
	const [result, setResult] = useState<GhostResult | null>(null);
	// The values the shown result was worked out from: once the form differs, the result is out of date.
	const [checkedFields, setCheckedFields] = useState<Fields>(EMPTY);
	const outOfDate = result !== null && !sameFields(fields, checkedFields);
	const [checks, setChecks] = useState(0);
	const resultRef = useRef<HTMLDivElement>(null);

	// On a phone the result sits below the form: bring it into view after each check, or the
	// button seems to do nothing.
	useEffect(() => {
		const box = resultRef.current;
		if (checks === 0 || !box) return;
		const { top } = box.getBoundingClientRect();
		if (top < 0 || top > window.innerHeight - 120) {
			const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
		}
	}, [checks]);

	const textLength = fields.text.trim().length;

	function update(name: keyof Fields, value: string) {
		setFields((current) => ({ ...current, [name]: value }));
	}

	function check(values: Fields) {
		const parsed = PostingInput.safeParse(values);
		if (!parsed.success) {
			const issue = parsed.error.issues[0];
			const field = issue?.path[0];
			setError({
				field: isField(field) ? field : null,
				message: issue?.message ?? "That posting can't be checked",
			});
			setResult(null);
			return;
		}
		setError(null);
		setResult(scoreGhostRisk(parsed.data, new Date()));
		setCheckedFields(values);
		setChecks((n) => n + 1);
	}

	function onSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		check(fields);
	}

	function loadSample(id: string) {
		const sample = SAMPLES.find((s) => s.id === id);
		if (!sample) return;
		const values: Fields = {
			company: sample.posting.company ?? "",
			postedOn: daysBefore(new Date(), sample.daysAgo),
			text: sample.posting.text,
			timesReposted: String(sample.posting.timesReposted ?? ""),
		};
		setFields(values);
		check(values);
	}

	return (
		<section className="relative isolate overflow-hidden px-6 pt-12 pb-24 md:pt-16">
			<Backdrop variant="postings" />
			<div className="mx-auto max-w-6xl">
				<div className="max-w-3xl">
					<Eyebrow>Ghost Job Detector</Eyebrow>
					<h1 className="mt-4 text-balance font-display font-semibold text-4xl leading-[1.05] tracking-tight md:text-6xl">
						Check a job posting for signs of a ghost job
					</h1>
					<p className="mt-5 max-w-2xl text-lg text-muted-foreground leading-relaxed">
						Paste a job posting and get a ghost-job risk score, with a plain-English reason behind every red
						flag. Nothing you paste leaves your browser unless you save a check, and then only the result is
						kept.
					</p>
				</div>

				<div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
					<form onSubmit={onSubmit} className="space-y-5 rounded-3xl border bg-card p-7 shadow-sm">
						<div className="flex flex-wrap items-center gap-2">
							<span className="text-[13px] text-muted-foreground">Try a sample:</span>
							{SAMPLES.map((sample) => (
								<Button
									key={sample.id}
									type="button"
									variant="outline"
									size="sm"
									className="rounded-full"
									onClick={() => loadSample(sample.id)}
								>
									{sample.label}
								</Button>
							))}
						</div>
						<div className="space-y-2">
							<Label htmlFor="text">Job posting</Label>
							<textarea
								id="text"
								value={fields.text}
								onChange={(e) => update("text", e.target.value)}
								rows={12}
								placeholder="Paste the whole job description here"
								aria-invalid={error?.field === "text" || undefined}
								aria-describedby={error?.field === "text" ? "form-error text-count" : "text-count"}
								className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30"
							/>
							<p
								id="text-count"
								className={cn(
									"text-right text-muted-foreground text-xs tabular-nums",
									textLength > MAX_TEXT && "text-destructive",
								)}
							>
								{formatCount.format(textLength)} / {formatCount.format(MAX_TEXT)} characters
							</p>
						</div>
						<div className="grid gap-4 sm:grid-cols-3">
							<div className="space-y-2">
								<Label htmlFor="company">Company (optional)</Label>
								<Input
									id="company"
									{...errorProps(error, "company")}
									value={fields.company}
									onChange={(e) => update("company", e.target.value)}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="postedOn">Date posted</Label>
								<Input
									id="postedOn"
									{...errorProps(error, "postedOn")}
									type="date"
									value={fields.postedOn}
									onChange={(e) => update("postedOn", e.target.value)}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="timesReposted">Times reposted</Label>
								<Input
									id="timesReposted"
									{...errorProps(error, "timesReposted")}
									type="number"
									min={0}
									max={100}
									value={fields.timesReposted}
									onChange={(e) => update("timesReposted", e.target.value)}
								/>
							</div>
						</div>
						{error && (
							<p id="form-error" role="alert" className="text-destructive text-sm">
								{error.message}
							</p>
						)}
						<Button type="submit" size="lg" className="rounded-full px-6 font-semibold">
							Check this posting
						</Button>
					</form>

					<div ref={resultRef} aria-live="polite" className="scroll-mt-6">
						{result ? (
							<>
								<ResultCard key={checks} result={result} outOfDate={outOfDate} />
								<SaveShare key={`save-${checks}`} fields={checkedFields} outOfDate={outOfDate} />
							</>
						) : (
							<div className="rounded-3xl border border-dashed p-7 text-muted-foreground">
								<img
									src="/ghost-inspecting.webp"
									alt=""
									width={560}
									height={484}
									className="mx-auto mb-5 w-56 rounded-2xl bg-white p-2"
								/>
								<p className="font-display font-semibold text-foreground text-lg">The score shows up here</p>
								<p className="mt-2 text-sm leading-relaxed">
									{RED_RULE_COUNT} rules look for the common signs of a ghost job: an old or reposted listing,
									no pay range, no location, "talent pool" wording, a hidden employer, filler instead of
									duties, very little detail, and requirements that contradict each other. Signs of a real
									opening (who you'd report to, the interview steps, a start date, a requisition number) take
									points off.
								</p>
							</div>
						)}
					</div>
				</div>
				<HowItScores />
			</div>
		</section>
	);
}
