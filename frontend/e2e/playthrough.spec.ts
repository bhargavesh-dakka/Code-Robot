import { expect, test, type Page } from "@playwright/test";

const hudNumber = async (page: Page, id: "xp" | "streak" | "level") =>
  Number(await page.getByTestId(`hud-${id}-value`).innerText());
const hudHearts = async (page: Page) =>
  Number(await page.getByTestId("hud-hearts").getAttribute("data-value"));

test("play-through: title, skip placement, map, tokenization by keyboard, persistence", async ({
  page,
}) => {
  // Title screen -> PRESS START leads to the optional placement quiz, which can be skipped.
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "ARCADE" })).toBeVisible();
  await expect(page.getByRole("link", { name: /skip placement/i })).toBeVisible();
  await page.getByRole("link", { name: /press start/i }).click();
  await expect(page).toHaveURL(/\/placement$/);
  await page.getByRole("link", { name: /skip placement/i }).click();

  // World map: 9 worlds, 7 locked, LLMs and RAG live.
  await expect(page).toHaveURL(/\/worlds$/);
  await expect(page.locator('[data-testid^="world-"]')).toHaveCount(9);
  await expect(page.locator('[data-status="locked"]')).toHaveCount(7);
  await expect(page.locator('[data-status="live"]')).toHaveCount(2);
  await expect(page.getByTestId("hud-xp-value")).toBeVisible();
  const startXp = await hudNumber(page, "xp");
  expect(await hudHearts(page)).toBe(5);

  // Complete `tokenization` using only the keyboard.
  const tokenizationLink = page.getByRole("link", { name: "Tokenization", exact: true });
  await tokenizationLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/concepts\/tokenization$/);
  await expect(page.getByText(/last verified/i)).toBeVisible();

  const startQuiz = page.getByRole("button", { name: "Start quiz" });
  await startQuiz.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("radiogroup")).toBeVisible();

  // Q1 (multiple choice): answer wrong first (option 1, "unknown marker") -> lose a heart.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Submit answer" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("feedback")).toContainText(/not quite/i);
  await expect.poll(() => hudHearts(page)).toBe(4);
  expect(await hudNumber(page, "xp")).toBe(startXp);

  // Retry with the arrow keys: option 3, "breaks it into smaller pieces that are in its vocabulary".
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /breaks it into smaller pieces/i })).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("feedback")).toContainText(/correct/i);
  await expect.poll(() => hudNumber(page, "xp")).toBeGreaterThan(startXp);
  const midXp = await hudNumber(page, "xp");

  // Next question is focused automatically.
  await expect(page.getByRole("button", { name: "Next question" })).toBeFocused();
  await page.keyboard.press("Enter");

  // Q2 (fill in the blank).
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/question 2 of 3/i);
  await page.keyboard.press("Tab");
  const blank = page.getByLabel(/integer/i);
  await expect(blank).toBeFocused();
  await page.keyboard.type("  IDs ");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("feedback")).toContainText(/correct/i);
  await expect.poll(() => hudNumber(page, "xp")).toBeGreaterThan(midXp);
  const xpAfterQ2 = await hudNumber(page, "xp");
  await expect(page.getByRole("button", { name: "Next question" })).toBeFocused();
  await page.keyboard.press("Enter");

  // Q3 (multiple choice): option 2 via the arrow keys.
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/question 3 of 3/i);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("radio", { name: /different tokenizers can split the same text/i }),
  ).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("feedback")).toContainText(/correct/i);
  await expect.poll(() => hudNumber(page, "xp")).toBeGreaterThan(xpAfterQ2);
  await expect(page.getByRole("button", { name: "Finish level" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /level complete/i })).toBeVisible();

  const finalXp = await hudNumber(page, "xp");
  expect(finalXp).toBeGreaterThan(startXp);
  expect(await hudHearts(page)).toBe(4);

  // Progress persists across a reload (server-side, via the httpOnly player cookie).
  await page.getByRole("link", { name: "Back to the map" }).click();
  await expect(page).toHaveURL(/\/worlds$/);
  await page.reload();
  await expect(page.getByTestId("hud-xp-value")).toHaveText(String(finalXp));
  expect(await hudHearts(page)).toBe(4);
  await expect(page.getByTestId("world-llms").getByRole("link", { name: "Tokenization" })).toBeVisible();
  await expect(page.getByTestId("world-llms").getByRole("link", { name: "Tokenization" })).toHaveAttribute(
    "data-state",
    "completed",
  );
  await expect(
    page.getByTestId("world-llms").getByText(/^1 of \d+ available concepts completed/),
  ).toBeVisible();

  // The player cookie stays httpOnly: scripts cannot see it.
  expect(await page.evaluate(() => document.cookie)).not.toContain("player_id");
  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === "player_id")?.httpOnly).toBe(true);
});
