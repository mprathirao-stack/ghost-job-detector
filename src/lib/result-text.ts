import type { Band, GhostResult } from "#/lib/ghost-rules";

// The result as plain text, for the "Copy result" button: something a person can paste into a
// note or a message. It never includes the posting itself, which stays private.

export const BAND_LABEL: Record<Band, string> = {
	low: "Low risk",
	medium: "Medium risk",
	high: "High risk",
};

export function resultAsText(result: GhostResult, url: string): string {
	const lines = [`Ghost-job risk: ${result.score}/100 (${BAND_LABEL[result.band]})`];
	if (result.notice) lines.push("", result.notice);
	lines.push("");
	if (result.flags.length === 0) lines.push("No red flags.");
	else {
		lines.push("Red flags:");
		for (const flag of result.flags) lines.push(`+${flag.weight} ${flag.title}: ${flag.reason}`);
	}
	if (result.greenFlags.length > 0) {
		lines.push("", "Signs of a real opening:");
		for (const flag of result.greenFlags) lines.push(`−${flag.weight} ${flag.title}: ${flag.reason}`);
	}
	lines.push("", `The score shows warning signs; it does not prove the job is fake. Checked with ${url}`);
	return lines.join("\n");
}
