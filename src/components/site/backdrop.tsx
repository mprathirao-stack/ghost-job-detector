import { cn } from "#/lib/utils";

type BackdropProps = {
	/**
	 * postings: job postings drifting off to the right, each fainter until only a dotted outline is
	 * left (a listing turning into a ghost) · rings: concentric circles with a soft bloom · grid: a dot
	 * grid fading at the edges · mesh: blurred blobs
	 */
	variant?: "postings" | "rings" | "grid" | "mesh";
	className?: string;
};

/**
 * Decoration drawn in code, behind a hero or panel. Put it inside a `relative isolate` parent.
 * It takes the brand colour (text-brand) at low opacity, so it suits light and dark mode.
 */
/** Three postings, left to right: solid, dashed, then only dots. */
const POSTINGS = [
	{ x: 120, y: 60, tilt: -6, dash: undefined },
	{ x: 300, y: 40, tilt: 4, dash: "10 8" },
	{ x: 470, y: 70, tilt: 10, dash: "0.1 9" },
];

export function Backdrop({ variant = "rings", className }: BackdropProps) {
	return (
		<div
			aria-hidden="true"
			className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden text-brand", className)}
		>
			{variant === "postings" && (
				<>
					<div className="absolute -top-20 right-[5%] size-[26rem] rounded-full bg-brand/10 blur-3xl" />
					<svg
						aria-hidden="true"
						className="absolute top-6 right-[-4rem] hidden w-[40rem] opacity-30 lg:block"
						viewBox="0 0 640 300"
						fill="none"
						stroke="currentColor"
						strokeLinecap="round"
						strokeLinejoin="round"
					>
						{POSTINGS.map((p) => (
							<g key={p.x} transform={`translate(${p.x} ${p.y}) rotate(${p.tilt})`} strokeDasharray={p.dash}>
								<path
									d="M0 12a12 12 0 0 1 12-12h86l34 34v150a10 10 0 0 1-10 10H10a10 10 0 0 1-10-10z"
									strokeWidth="2"
								/>
								<path d="M98 0v26a8 8 0 0 0 8 8h26" strokeWidth="2" />
								<path d="M22 70h84M22 92h84M22 114h56" strokeWidth="2" />
							</g>
						))}
					</svg>
				</>
			)}
			{variant === "rings" && (
				<>
					<div className="absolute top-1/4 right-[-10%] size-[28rem] rounded-full bg-brand/15 blur-3xl" />
					<svg
						aria-hidden="true"
						className="absolute top-1/2 right-[-20%] size-[56rem] -translate-y-1/2 opacity-20"
						viewBox="0 0 800 800"
						fill="none"
					>
						<defs>
							<linearGradient id="backdrop-rings" x1="0" y1="0" x2="1" y2="1">
								<stop offset="0" stopColor="currentColor" stopOpacity="0.2" />
								<stop offset="1" stopColor="currentColor" stopOpacity="1" />
							</linearGradient>
						</defs>
						{[110, 180, 250, 320, 390].map((r) => (
							<circle key={r} cx="400" cy="400" r={r} stroke="url(#backdrop-rings)" strokeWidth="1.5" />
						))}
					</svg>
				</>
			)}
			{variant === "grid" && (
				<div
					className="absolute inset-0 opacity-25"
					style={{
						backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
						backgroundSize: "22px 22px",
						maskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, black, transparent)",
					}}
				/>
			)}
			{variant === "mesh" && (
				<>
					<div className="absolute -top-24 left-[10%] size-80 rounded-full bg-brand/20 blur-3xl" />
					<div className="absolute top-10 right-[15%] size-72 rounded-full bg-chart-2/15 blur-3xl" />
					<div className="absolute bottom-0 left-[35%] size-96 rounded-full bg-chart-1/15 blur-3xl" />
				</>
			)}
		</div>
	);
}
