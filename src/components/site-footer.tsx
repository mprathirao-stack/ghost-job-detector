import { SOURCE_URL } from "#/lib/site";

/** The same footer as the other demos: what happens to your data, and where the code is. */
export function SiteFooter() {
	return (
		<footer className="border-t">
			<div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-muted-foreground text-sm">
				<p>
					Postings are never stored; a saved check keeps only its result. A score shows warning signs; it does
					not prove a job is fake.
				</p>
				<p>
					<a href={SOURCE_URL} className="text-foreground underline underline-offset-4 hover:text-brand">
						Source code on GitHub
					</a>{" "}
					· MIT licence
				</p>
			</div>
		</footer>
	);
}
