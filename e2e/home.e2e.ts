import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the home page shows the checker", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Check a job posting for signs of a ghost job",
	);
});

test("the ghost-job sample scores high, with a reason for each flag", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A likely ghost job" }).click();
	await expect(page.getByText("High risk", { exact: true })).toBeVisible();
	const flags = page.getByRole("list", { name: "Red flags" });
	await expect(flags.getByRole("listitem")).toHaveCount(9);
	await expect(flags.getByText("Collecting résumés for later")).toBeVisible();
	await expect(flags.getByText(/always accepting applications/)).toBeVisible();
});

test("the healthy sample has no red flags", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A healthy posting" }).click();
	await expect(page.getByText("Low risk", { exact: true })).toBeVisible();
	await expect(page.getByText("No red flags.", { exact: false })).toBeVisible();
	const green = page.getByRole("list", { name: "Signs of a real opening" });
	await expect(green.getByRole("listitem")).toHaveCount(4);
	await expect(green).toContainText("Says who you'd report to");
	await expect(green).toContainText("Gives a requisition number");
});

test("the mixed sample scores medium, with red and green flags side by side", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A mixed one" }).click();
	await expect(page.getByText("Medium risk", { exact: true })).toBeVisible();
	await expect(page.getByRole("list", { name: "Red flags" }).getByRole("listitem")).toHaveCount(4);
	await expect(page.getByRole("list", { name: "Signs of a real opening" }).getByRole("listitem")).toHaveCount(
		1,
	);
});

test("copy result puts the score and reasons on the clipboard", async ({ page, context }) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A likely ghost job" }).click();
	await page.getByRole("button", { name: "Copy result" }).click();
	await expect(page.getByRole("status").filter({ hasText: "Copied" })).toBeVisible();
	const copied = await page.evaluate(() => navigator.clipboard.readText());
	expect(copied.split("\n")[0]).toBe("Ghost-job risk: 100/100 (High risk)");
	expect(copied).toContain("+25 Collecting résumés for later");
});

test("editing the posting marks the result out of date until it is checked again", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A likely ghost job" }).click();
	const note = page.getByRole("status").filter({ hasText: "You've edited the posting" });
	const copy = page.getByRole("button", { name: "Copy result" });
	await expect(note).toHaveCount(0);
	await expect(copy).toBeEnabled();

	const score = page.getByText("Ghost-job risk", { exact: true });
	await page.getByLabel("Job posting").press("End"); // any scroll to the caret happens before measuring
	const before = await score.boundingBox();
	await page.getByLabel("Job posting").pressSequentially(" Pay: $90,000 a year.");
	await expect(note).toBeVisible();
	await expect(copy).toBeDisabled();
	expect(await score.boundingBox()).toEqual(before); // the note doesn't push the result down

	await page.getByRole("button", { name: "Check this posting" }).click();
	await expect(note).toHaveCount(0);
	await expect(copy).toBeEnabled();
	await expect(page.getByRole("list", { name: "Red flags" })).not.toContainText("No pay range");

	await page.getByLabel("Company (optional)").fill("Acme"); // any field, not just the posting
	await expect(note).toBeVisible();

	// The dimmed result is deliberately low-contrast (WCAG exempts inactive content), so axe's
	// contrast rule is left out here; every other rule still runs, and the note itself is checked.
	const dimmed = await new AxeBuilder({ page }).disableRules(["color-contrast"]).analyze();
	expect(dimmed.violations.map((v) => v.id)).toEqual([]);
	const noteOnly = await new AxeBuilder({ page }).include("[role=status]").analyze();
	expect(noteOnly.violations.map((v) => v.id)).toEqual([]);
});

test("'How the score works' lists every rule with its points", async ({ page }) => {
	await page.goto("/");
	await page.getByText("How the score works").click();
	await expect(page.getByText("Describes the interview steps")).toBeVisible();
	await expect(page.getByText("+10, or +25 at 60+ days")).toBeVisible();
});

test("a posting that isn't in English gets a warning with its score", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page
		.getByLabel("Job posting")
		.fill("这是一个数据平台项目经理的职位描述，薪资面议，地点在上海。".repeat(5));
	await page.getByRole("button", { name: "Check this posting" }).click();
	await expect(page.getByText("doesn't look like it's in English")).toBeVisible();
});

test("a posting that is too short gets a clear error", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByLabel("Job posting").fill("PM, remote");
	await page.getByRole("button", { name: "Check this posting" }).click();
	await expect(page.getByRole("alert")).toContainText("Paste the whole posting");
	await expect(page.getByLabel("Job posting")).toHaveAttribute("aria-invalid", "true");
	await expect(page.getByText("10 / 20,000 characters")).toBeVisible();
});

test("the theme button reaches dark mode", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor(); // React is running, so the button works
	const toggle = page.getByRole("button", { name: /Theme/ });
	// light → dark → system: at most two clicks from any starting point
	for (let i = 0; i < 3 && !(await page.locator("html.dark").count()); i++) await toggle.click();
	await expect(page.locator("html")).toHaveClass(/dark/);
});

test("an unknown address shows the not-found page", async ({ page }) => {
	await page.goto("/no-such-page");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
	await page.getByRole("link", { name: "Back to the home page" }).click();
	await expect(page).toHaveURL("/");
});

for (const colorScheme of ["light", "dark"] as const) {
	test(`no accessibility problems axe can find (${colorScheme})`, async ({ page }) => {
		// Reduced motion: nothing mid-animation or waiting to reveal, so colours measure true.
		await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
		await page.goto("/");
		await page.locator("html.hydrated").waitFor();
		await page.getByRole("button", { name: "A mixed one" }).click(); // check a result with both kinds of flag
		await page.getByText("How the score works").click(); // and the explainer, opened
		const results = await new AxeBuilder({ page }).analyze();
		expect(results.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`))).toEqual(
			[],
		);
	});
}

test("on a phone, a result fits the screen with no sideways scrolling", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A likely ghost job" }).click();
	// The result sits below the form on a phone; it's scrolled into view so the tap visibly works.
	await expect(page.getByText("High risk", { exact: true })).toBeInViewport();
	const sideways = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);
	expect(sideways).toBe(0);
});
