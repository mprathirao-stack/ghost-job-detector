import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "#/components/theme-toggle";
export function SiteHeader() {
	return (
		<header id="top" className="border-b">
			<div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
				<Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
					<span
						aria-hidden="true"
						className="grid size-7 place-items-center rounded-lg bg-brand text-brand-foreground"
					>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							className="size-4"
							fill="none"
							stroke="currentColor"
							strokeWidth={2}
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<path d="M9 10h.01" />
							<path d="M15 10h.01" />
							<path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" />
						</svg>
					</span>
					Ghost Job Detector
				</Link>
				<div className="ml-auto flex items-center gap-2">
					<ThemeToggle />
				</div>
			</div>
		</header>
	);
}
