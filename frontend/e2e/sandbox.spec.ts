import { expect, test, type Page } from "@playwright/test";

const LAB = "/labs/tokenizer-pipeline-lab";

const editor = (page: Page) => page.getByLabel(/your code/i);
const runButton = (page: Page) => page.getByRole("button", { name: "Run", exact: true });
const results = (page: Page) => page.getByTestId("sandbox-results");

async function openLab(page: Page) {
  await page.goto(LAB);
  await expect(page.getByRole("heading", { level: 1, name: /tokenizer pipeline/i })).toBeVisible();
  await expect(editor(page)).toBeVisible();
}

test.describe("sandbox lab", () => {
  test("shows the guide on the left and the sandbox on the right", async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await openLab(page);
    const guide = await page.getByRole("region", { name: "Guide" }).boundingBox();
    const area = await page.getByRole("region", { name: "Sandbox area" }).boundingBox();
    expect(guide && area).toBeTruthy();
    expect(guide!.x + guide!.width).toBeLessThanOrEqual(area!.x + 1);
    await expect(page.getByRole("heading", { name: "The goal" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sandbox" })).toBeVisible();
  });

  test("stacks the guide above the sandbox on a narrow screen", async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 900 });
    await openLab(page);
    const guide = await page.getByRole("region", { name: "Guide" }).boundingBox();
    const area = await page.getByRole("region", { name: "Sandbox area" }).boundingBox();
    expect(area!.y).toBeGreaterThanOrEqual(guide!.y + guide!.height - 1);
  });

  test("the starter fails, the reference solution passes, and progress is saved", async ({ page }) => {
    await openLab(page);

    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(page.getByTestId("sandbox-results")).toContainText(/of 9 tests passed/);
    await expect(page.getByTestId("sandbox-solved")).toHaveCount(0);

    await page.getByRole("button", { name: /show the solution/i }).click();
    await expect(page.getByLabel("Reference solution")).toContainText("function subwordSplit");
    await page.getByRole("button", { name: /copy into the editor/i }).click();
    await page.getByRole("button", { name: "Check answer" }).click();

    await expect(page.getByTestId("sandbox-results")).toContainText("9 of 9 tests passed");
    await expect(page.getByTestId("sandbox-solved")).toBeVisible();

    await page.reload();
    await expect(page.getByText(/you already solved this sandbox/i)).toBeVisible();
  });

  test("Run shows console output from the learner's code", async ({ page }) => {
    await openLab(page);
    await editor(page).fill('console.log("hello", [1, 2], {a: 1});');
    await runButton(page).click();
    await expect(page.getByLabel("Console output")).toContainText('hello [1,2] {"a":1}');
  });

  test("reports a syntax error instead of crashing", async ({ page }) => {
    await openLab(page);
    await editor(page).fill("function tokenize(text { return []; }");
    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(results(page).getByRole("alert")).toContainText(/SyntaxError/);
  });

  test("stops an endless loop and the page stays usable", async ({ page }) => {
    await openLab(page);
    await editor(page).fill("while (true) {}");
    await runButton(page).click();
    await expect(results(page).getByRole("alert")).toContainText(/endless loop/, { timeout: 10_000 });
    // The page's own thread was never blocked: controls still respond.
    await page.getByRole("button", { name: "Reset code" }).click();
    await expect(editor(page)).toHaveValue(/function tokenize/);
  });

  test("learner code has no network, no DOM and no storage", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    await openLab(page);
    await editor(page).fill(
      [
        "console.log(typeof fetch, typeof XMLHttpRequest, typeof WebSocket, typeof importScripts);",
        "console.log(typeof document, typeof window, typeof localStorage, typeof indexedDB);",
        'try { new Function("return fetch")()("/api/profile"); console.log("fetch worked"); } catch (e) { console.log("blocked"); }',
      ].join("\n"),
    );
    requests.length = 0;
    await runButton(page).click();
    const output = page.getByLabel("Console output");
    await expect(output).toContainText("undefined undefined undefined undefined");
    await expect(output).toContainText("blocked");
    await expect(output).not.toContainText("fetch worked");
    expect(requests.filter((url) => url.includes("/api/profile"))).toEqual([]);
  });

  test("the worker is served with a locked-down Content-Security-Policy", async ({ request }) => {
    const response = await request.get("/sandbox/worker.js");
    expect(response.ok()).toBe(true);
    const csp = response.headers()["content-security-policy"];
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toMatch(/connect-src/);
    expect(csp).not.toContain("'self'");
  });

  test("Tab inserts spaces and Esc then Tab leaves the editor", async ({ page }) => {
    await openLab(page);
    await editor(page).fill("");
    await editor(page).press("Tab");
    await editor(page).pressSequentially("x");
    await expect(editor(page)).toHaveValue("  x");
    await editor(page).press("Escape");
    await editor(page).press("Tab");
    await expect(editor(page)).not.toBeFocused();
  });
});
