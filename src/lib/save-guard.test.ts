import { describe, expect, it } from "bun:test";
import { checkSaveAllowed, type Limiter, SAVE_LIMIT, startOfUtcDay, visitorKey } from "#/lib/save-guard";
import { DAILY_SAVE_CAP } from "#/lib/saved-check";

function fakeLimiter(allowed: number = SAVE_LIMIT.limit): Limiter {
	const counts = new Map<string, number>();
	return {
		limit: async ({ key }) => {
			const n = (counts.get(key) ?? 0) + 1;
			counts.set(key, n);
			return { success: n <= allowed };
		},
	};
}

describe("checkSaveAllowed", () => {
	it("allows saves up to the per-visitor limit, then asks that visitor to wait", async () => {
		const limiter = fakeLimiter();
		for (let i = 0; i < SAVE_LIMIT.limit; i++) {
			expect(await checkSaveAllowed(limiter, "203.0.113.7", () => Promise.resolve(0))).toBeNull();
		}
		expect(await checkSaveAllowed(limiter, "203.0.113.7", () => Promise.resolve(0))).toMatch(/wait a minute/);
		expect(await checkSaveAllowed(limiter, "198.51.100.2", () => Promise.resolve(0))).toBeNull();
	});

	it("refuses everyone once the day's cap is reached", async () => {
		const message = await checkSaveAllowed(fakeLimiter(), "ip", () => Promise.resolve(DAILY_SAVE_CAP));
		expect(message).toMatch(/today/);
	});
});

describe("visitorKey", () => {
	it("hashes the address so it is never passed on", async () => {
		const key = await visitorKey("203.0.113.7");
		expect(key).toMatch(/^[0-9a-f]{64}$/);
		expect(key).not.toContain("203");
		expect(await visitorKey(undefined)).toBe(await visitorKey(""));
	});
});

describe("startOfUtcDay", () => {
	it("is midnight UTC of the same day", () => {
		expect(startOfUtcDay(new Date("2026-12-07T23:59:00Z")).toISOString()).toBe("2026-12-07T00:00:00.000Z");
	});
});
