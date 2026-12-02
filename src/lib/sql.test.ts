import { describe, expect, it } from "bun:test";
import { splitSql } from "./sql";

describe("splitSql", () => {
	it("splits statements and drops comments", () => {
		const sql = "-- a comment\ncreate table tags (idTag integer);\n\ninsert into tags values (1);\n";
		expect(splitSql(sql)).toEqual(["create table tags (idTag integer)", "insert into tags values (1)"]);
	});

	it("keeps a multi-line statement together", () => {
		expect(splitSql("create table posts (\n\tidPost integer\n);")).toEqual([
			"create table posts (\n\tidPost integer\n)",
		]);
	});
});
