import { bindings, defineConfig } from "cf/config";

// The Cloudflare side of the app: its name, runtime settings and what it's connected to
// (bindings). `bun run cf-types` regenerates the TypeScript types after a change here.
export default defineConfig({
	worker: {
		name: "ghost-job-detector",
		compatibilityDate: "2025-09-02",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "@tanstack/react-start/server-entry",
		observability: { enabled: true },
		// The live demo's address (a Custom Domain on the mprathi.com zone; Cloudflare adds the DNS record).
		domains: ["ghostjobs.mprathi.com"],
		env: {
			// Saved checks (D1, free tier). Migrate with: bun run db:migrate:remote <this id>
			DB: bindings.d1({ name: "ghost-job-detector-db", id: "6703a7ac-2265-42f8-8363-0c7c2bf30b41" }),
			// Saves per visitor: 5 a minute (SAVE_LIMIT in src/lib/save-guard.ts). Free on Workers;
			// the namespace number just has to be unique in the account.
			SAVE_LIMITER: bindings.rateLimit({ namespace: "4301", simple: { limit: 5, period: 60 } }),
		},
	},
});
