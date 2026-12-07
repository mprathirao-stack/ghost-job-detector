import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, Link2, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import type { Fields } from "#/lib/form-fields";
import { KEEP_DAYS } from "#/lib/saved-check";
import { saveCheck } from "#/server/saved-checks";

type State =
	| { kind: "idle" }
	| { kind: "saving" }
	| { kind: "saved"; url: string; copied: "no" | "yes" | "failed" }
	| { kind: "error"; message: string };

/**
 * "Save and share" under a result. The server scores the posting again and keeps only the result,
 * then this shows the link. Turned off while the form differs from the shown result, so an old
 * score can't be shared as current.
 */
export function SaveShare({ fields, outOfDate }: { fields: Fields; outOfDate: boolean }) {
	const save = useServerFn(saveCheck);
	const [state, setState] = useState<State>({ kind: "idle" });

	async function onSave() {
		setState({ kind: "saving" });
		try {
			const { id } = await save({ data: fields });
			setState({ kind: "saved", url: `${window.location.origin}/c/${id}`, copied: "no" });
		} catch (error) {
			setState({
				kind: "error",
				message: error instanceof Error ? error.message : "Couldn't save the check. Please try again.",
			});
		}
	}

	async function copy(url: string) {
		try {
			await navigator.clipboard.writeText(url);
			setState({ kind: "saved", url, copied: "yes" });
		} catch {
			setState({ kind: "saved", url, copied: "failed" });
		}
	}

	return (
		<div className="mt-4 rounded-3xl border bg-card p-6 shadow-sm">
			{state.kind === "saved" ? (
				<div className="space-y-3">
					<p className="font-semibold text-sm">Saved. Anyone with this link sees this result:</p>
					<div className="flex gap-2">
						<Input
							readOnly
							value={state.url}
							aria-label="Link to this saved check"
							onFocus={(e) => e.currentTarget.select()}
						/>
						<Button type="button" variant="outline" onClick={() => copy(state.url)}>
							{state.copied === "yes" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
							{state.copied === "yes" ? "Copied" : "Copy link"}
						</Button>
					</div>
					{state.copied === "failed" && (
						<p role="alert" className="text-sm">
							Couldn't copy here. Select the link above and copy it.
						</p>
					)}
					<a href={state.url} className="text-brand text-sm underline-offset-4 hover:underline">
						Open the saved check
					</a>
				</div>
			) : (
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<p className="text-muted-foreground text-sm leading-relaxed">
						Keeps the score, its reasons (which can quote a few words of the posting) and the company for{" "}
						{KEEP_DAYS} days. The posting itself is not saved.
					</p>
					<Button
						type="button"
						className="shrink-0 rounded-full"
						disabled={outOfDate || state.kind === "saving"}
						onClick={onSave}
					>
						{state.kind === "saving" ? (
							<Loader2 aria-hidden="true" className="animate-spin" />
						) : (
							<Link2 aria-hidden="true" />
						)}
						Save and share
					</Button>
				</div>
			)}
			{state.kind === "error" && (
				<p role="alert" className="mt-3 text-destructive text-sm">
					{state.message}
				</p>
			)}
			{outOfDate && state.kind !== "saved" && (
				<p className="mt-3 text-muted-foreground text-xs">Check the posting again to save the new result.</p>
			)}
		</div>
	);
}
