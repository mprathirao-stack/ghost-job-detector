import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** Check the ghost sample, save it, and return the link the page shows. */
async function saveGhostSample(page: Page): Promise<string> {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A likely ghost job" }).click();
	await expect(page.getByText("High risk", { exact: true })).toBeVisible();
	await page.getByRole("button", { name: "Save and share" }).click();
	const link = page.getByRole("textbox", { name: "Link to this saved check" });
	await expect(link).toHaveValue(/\/c\/[2-9a-km-np-z]{12}$/);
	return link.inputValue();
}

test("a saved check opens from its link, in a fresh browser, with the same result", async ({
	page,
	browser,
}) => {
	const url = await saveGhostSample(page);
	const score = await page.getByText(/^\d{1,3}\/100$/).textContent();

	// A new context has no cookies or storage: like someone else opening the link.
	const other = await browser.newContext();
	const visitor = await other.newPage();
	await visitor.goto(url);
	await expect(visitor.getByText("A saved check", { exact: true })).toBeVisible();
	await expect(visitor.getByText("High risk", { exact: true })).toBeVisible();
	await expect(visitor.getByText(/^\d{1,3}\/100$/)).toHaveText(score ?? "");
	await expect(visitor.getByRole("list", { name: "Red flags" }).getByRole("listitem")).toHaveCount(9);
	await expect(visitor.getByText(/The posting itself wasn't kept/)).toBeVisible();
	await other.close();
});

test("saving is off while the form differs from the shown result", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A likely ghost job" }).click();
	await page.getByLabel("Company (optional)").fill("Another company");
	await expect(page.getByRole("button", { name: "Save and share" })).toBeDisabled();
	await expect(page.getByText("Check the posting again to save the new result.")).toBeVisible();
});

test("an unknown or malformed id shows the 404 page", async ({ page }) => {
	for (const id of ["abcdefghjkmn", "not-an-id"]) {
		const response = await page.goto(`/c/${id}`);
		expect(response?.status()).toBe(404);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page is a ghost");
	}
});

async function expectNoAxeProblems(page: Page, where: string) {
	const results = await new AxeBuilder({ page }).analyze();
	expect(
		results.violations.flatMap((v) => v.nodes.map((n) => `${where}: ${v.id}: ${n.target.join(" ")}`)),
	).toEqual([]);
}

// One save for both themes: every save counts against the 5-a-minute limit, and in tests they all
// come from the same address.
test("saving and a saved check have no accessibility problems axe can find (light and dark)", async ({
	page,
}) => {
	await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
	const url = await saveGhostSample(page);
	await expectNoAxeProblems(page, "light, home with the saved link");
	await page.goto(url);
	await expectNoAxeProblems(page, "light, saved check");

	await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A likely ghost job" }).click();
	await expect(page.getByRole("button", { name: "Save and share" })).toBeVisible();
	await expectNoAxeProblems(page, "dark, home with the save button");
	await page.goto(url);
	await expectNoAxeProblems(page, "dark, saved check");
});
