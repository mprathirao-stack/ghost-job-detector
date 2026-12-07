import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { ResultCard } from "#/components/result-card";
import { Backdrop } from "#/components/site/backdrop";
import { Eyebrow } from "#/components/site/eyebrow";
import { Button } from "#/components/ui/button";
import { BAND_LABEL } from "#/lib/result-text";
import { expiresOn } from "#/lib/saved-check";
import { SITE_NAME } from "#/lib/site";
import { getCheck } from "#/server/saved-checks";

// A saved check, opened from its link. The result is shown as it was saved; an unknown or expired
// id is the 404 page (getCheck throws notFound). Kept out of search engines: these are personal links.

export const Route = createFileRoute("/c/$id")({
	loader: ({ params }) => getCheck({ data: { id: params.id } }),
	head: ({ loaderData }) => ({
		meta: [
			{ title: `A saved check · ${SITE_NAME}` },
			{ name: "robots", content: "noindex" },
			...(loaderData
				? [
						{
							name: "description",
							content: `${BAND_LABEL[loaderData.result.band]}: ghost-job risk ${loaderData.result.score} out of 100.`,
						},
					]
				: []),
		],
	}),
	component: SavedCheckPage,
});

const longDate = (isoDate: string) =>
	new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
		timeZone: "UTC",
	});

function SavedCheckPage() {
	const check = Route.useLoaderData();
	return (
		<section className="relative isolate overflow-hidden px-6 pt-12 pb-24 md:pt-16">
			<Backdrop variant="grid" />
			<div className="mx-auto max-w-3xl">
				<Eyebrow>A saved check</Eyebrow>
				<h1 className="mt-4 text-balance font-display font-semibold text-4xl leading-[1.05] tracking-tight md:text-5xl">
					{check.company ? `A posting from ${check.company}` : "A job posting"}, checked on{" "}
					{longDate(check.checkedOn)}
				</h1>
				<p className="mt-4 text-muted-foreground leading-relaxed">
					This is the result as it was saved. The posting itself wasn't kept, only the score and its reasons.
					This link works until {longDate(expiresOn(check.createdAt))}.
				</p>
				<div className="mt-8">
					{/* `notice` is optional in what was stored; the card wants it present, even if undefined. */}
					<ResultCard result={{ ...check.result, notice: check.result.notice }} outOfDate={false} />
				</div>
				<Button asChild size="lg" className="mt-8 rounded-full px-6 font-semibold">
					<Link to="/">
						<ArrowLeft />
						Check a posting of your own
					</Link>
				</Button>
			</div>
		</section>
	);
}
