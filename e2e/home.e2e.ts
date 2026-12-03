import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the home page shows the checker", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Is this job really open?");
});

test("the ghost-job sample scores high, with a reason for each flag", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A likely ghost job" }).click();
	await expect(page.getByText("High risk")).toBeVisible();
	await expect(page.getByText("Collecting résumés for later")).toBeVisible();
	await expect(page.getByText(/always accepting applications/).last()).toBeVisible();
});

test("the healthy sample has no red flags", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByRole("button", { name: "A healthy posting" }).click();
	await expect(page.getByText("Low risk")).toBeVisible();
	await expect(page.getByText("No red flags.", { exact: false })).toBeVisible();
});

test("a posting that is too short gets a clear error", async ({ page }) => {
	await page.goto("/");
	await page.locator("html.hydrated").waitFor();
	await page.getByLabel("Job posting").fill("PM, remote");
	await page.getByRole("button", { name: "Check this posting" }).click();
	await expect(page.getByRole("alert")).toContainText("Paste the whole posting");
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
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page doesn't exist");
	await page.getByRole("link", { name: "Back to the home page" }).click();
	await expect(page).toHaveURL("/");
});

for (const colorScheme of ["light", "dark"] as const) {
	test(`no accessibility problems axe can find (${colorScheme})`, async ({ page }) => {
		// Reduced motion: nothing mid-animation or waiting to reveal, so colours measure true.
		await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
		await page.goto("/");
		await page.locator("html.hydrated").waitFor();
		await page.getByRole("button", { name: "A likely ghost job" }).click(); // check the result too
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
	await expect(page.getByText("High risk")).toBeVisible();
	const sideways = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);
	expect(sideways).toBe(0);
});
