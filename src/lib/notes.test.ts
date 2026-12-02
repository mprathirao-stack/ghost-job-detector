import { describe, expect, it } from "bun:test";
import { NewNote } from "./notes";

describe("NewNote", () => {
	it("trims and accepts a note", () => {
		expect(NewNote.parse({ body: "  buy milk " })).toEqual({ body: "buy milk" });
	});

	it("rejects an empty or too long note", () => {
		expect(NewNote.safeParse({ body: "   " }).success).toBe(false);
		expect(NewNote.safeParse({ body: "x".repeat(501) }).success).toBe(false);
	});
});
