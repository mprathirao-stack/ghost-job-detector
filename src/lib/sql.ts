/**
 * Split a migration file into single statements: D1 runs one statement per prepare().
 * Comment lines are dropped; a statement ends with a `;` at the end of a line.
 */
export function splitSql(sql: string): string[] {
	const withoutComments = sql
		.split("\n")
		.filter((line) => !line.trim().startsWith("--"))
		.join("\n");
	return withoutComments
		.split(/;\s*(?:\n|$)/)
		.map((statement) => statement.trim())
		.filter((statement) => statement.length > 0);
}
