import { describe, expect, it } from "bun:test";
import { FIELD_NAMES, sameFields } from "./form-fields";

const checked = { company: "Acme", postedOn: "2026-11-01", text: "A posting", timesReposted: "2" };

describe("sameFields", () => {
	it("is true for the same values, ignoring spaces at either end", () => {
		expect(sameFields(checked, { ...checked })).toBe(true);
		expect(sameFields(checked, { ...checked, text: "  A posting \n" })).toBe(true);
	});

	it("is false when any field changes", () => {
		for (const name of FIELD_NAMES) {
			expect(sameFields(checked, { ...checked, [name]: `${checked[name]}x` })).toBe(false);
		}
	});
});
