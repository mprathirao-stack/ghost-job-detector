import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "#/components/theme-toggle";
export function SiteHeader() {
	return (
		<header id="top" className="border-b">
			<div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
				<Link to="/" className="flex items-center gap-2 font-display font-semibold text-lg tracking-tight">
					<img src="/brand/ghost-64.png" alt="" width={32} height={32} className="size-8" />
					Ghost Job Detector
				</Link>
				<div className="ml-auto flex items-center gap-2">
					<ThemeToggle />
				</div>
			</div>
		</header>
	);
}
