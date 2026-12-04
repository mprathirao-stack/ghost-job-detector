// The checker form's fields, as the page holds them (strings, straight from the inputs).

export const FIELD_NAMES = ["company", "postedOn", "text", "timesReposted"] as const;
export type Fields = Record<(typeof FIELD_NAMES)[number], string>;
export const EMPTY: Fields = { company: "", postedOn: "", text: "", timesReposted: "" };

/**
 * True when two sets of form values would be checked the same way. Spaces at either end don't
 * count (the schema trims them), so adding a trailing space doesn't mark a result out of date.
 */
export function sameFields(a: Fields, b: Fields): boolean {
	return FIELD_NAMES.every((name) => a[name].trim() === b[name].trim());
}
