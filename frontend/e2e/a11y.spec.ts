import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function scan(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blocking = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  const summary = blocking.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.slice(0, 5).map((node) => node.target.join(" ")),
  }));
  expect(summary, `${label}: serious/critical axe violations`).toEqual([]);
}

test.describe("accessibility (axe, WCAG 2.1 A/AA)", () => {
  test("title screen", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "ARCADE" })).toBeVisible();
    await scan(page, "title");
  });

  test("placement screen", async ({ page }) => {
    await page.goto("/placement");
    await expect(page.getByRole("heading", { level: 1, name: /placement/i })).toBeVisible();
    await expect(page.getByTestId("hud-xp-value")).toBeVisible();
    await scan(page, "placement");
  });

  test("world map", async ({ page }) => {
    await page.goto("/worlds");
    await expect(page.locator('[data-testid^="world-"]')).toHaveCount(9);
    await expect(page.getByTestId("hud-xp-value")).toBeVisible();
    await scan(page, "world map");
  });

  test("level: lesson and quiz", async ({ page }) => {
    await page.goto("/concepts/tokenization");
    await expect(page.getByText(/last verified/i)).toBeVisible();
    await scan(page, "level lesson");

    await page.getByRole("button", { name: "Start quiz" }).click();
    await expect(page.getByRole("radiogroup")).toBeVisible();
    await scan(page, "level quiz (multiple choice)");

    await page.getByRole("radio").first().check();
    await page.getByRole("button", { name: "Submit answer" }).click();
    await expect(page.getByTestId("feedback")).toContainText(/not quite/i);
    await scan(page, "level quiz (wrong-answer feedback)");
  });

  test("profile", async ({ page }) => {
    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: /player profile/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Badges" })).toBeVisible();
    await scan(page, "profile");
  });

  test("lab screen (only when the lab endpoint exists)", async ({ page }) => {
    await page.goto("/worlds");
    const concept = await page.request.get("/api/concepts/tokenization");
    const lab = concept.ok() ? ((await concept.json()) as { lab: string | null }).lab : null;
    test.skip(!lab, "tokenization has no lab configured");
    const labResponse = await page.request.get(`/api/labs/${lab}`);
    test.skip(!labResponse.ok(), "lab endpoint is not available");

    await page.goto(`/labs/${lab}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^step 1 of/i })).toBeVisible();
    await scan(page, "lab");
  });
});
