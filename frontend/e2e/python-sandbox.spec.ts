import { expect, test, type Page } from "@playwright/test";

// error-handling has no prerequisites, so its lab opens straight away.
const LAB = "/labs/error-handling-lab";

const editor = (page: Page) => page.getByLabel(/your code/i);
const results = (page: Page) => page.getByTestId("sandbox-results");

async function openLab(page: Page) {
  await page.goto(LAB);
  await expect(editor(page)).toBeVisible();
  await expect(page.getByLabel("Your code (Python)")).toBeVisible();
}

test.describe("python sandbox lab", () => {
  test("the starter fails, the reference solution passes in real Python, and progress is saved", async ({ page }) => {
    await openLab(page);

    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(results(page)).toContainText(/of \d+ tests passed/, { timeout: 90_000 });
    await expect(page.getByTestId("sandbox-solved")).toHaveCount(0);

    await page.getByRole("button", { name: /show the solution/i }).click();
    await expect(page.getByLabel("Reference solution")).toContainText("def ");
    await page.getByRole("button", { name: /copy into the editor/i }).click();
    await page.getByRole("button", { name: "Check answer" }).click();

    await expect(page.getByTestId("sandbox-solved")).toBeVisible({ timeout: 30_000 });
    await expect(results(page)).toContainText(/(\d+) of \1 tests passed/);

    await page.reload();
    await expect(page.getByText(/you already solved this sandbox/i)).toBeVisible();
  });

  test("Run prints, and Python errors are reported instead of crashing the page", async ({ page }) => {
    await openLab(page);
    await editor(page).fill('print("hello", [1, 2], {"a": 1})');
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByLabel("Console output")).toContainText("hello [1, 2] {'a': 1}", { timeout: 90_000 });

    await editor(page).fill("def broken(:\n    pass");
    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(results(page).getByRole("alert")).toContainText(/SyntaxError/, { timeout: 30_000 });
  });

  test("stops an endless loop, then Python still works", async ({ page }) => {
    await openLab(page);
    await editor(page).fill("while True:\n    pass");
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(results(page).getByRole("alert")).toContainText(/endless loop/, { timeout: 120_000 });

    await editor(page).fill('print("still alive")');
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByLabel("Console output")).toContainText("still alive", { timeout: 120_000 });
  });

  test("learner Python cannot reach the network or our API", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    await openLab(page);
    await editor(page).fill(
      [
        "import js",
        "for name in ['fetch', 'XMLHttpRequest', 'WebSocket']:",
        "    print(name, getattr(js, name, None) is None)",
        "import urllib.request",
        "try:",
        "    urllib.request.urlopen('https://example.com', timeout=2)",
        "    print('reached')",
        "except Exception:",
        "    print('blocked')",
      ].join("\n"),
    );
    await page.getByRole("button", { name: "Run", exact: true }).click();
    const output = page.getByLabel("Console output");
    await expect(output).toContainText("blocked", { timeout: 90_000 });
    await expect(output).not.toContainText("reached");
    await expect(output).toContainText("fetch True");
    expect(requests.filter((url) => url.includes("example.com"))).toEqual([]);
  });

  test("the Python worker is served with a locked-down Content-Security-Policy", async ({ request }) => {
    const response = await request.get("/sandbox/python-worker.js");
    expect(response.ok()).toBe(true);
    const csp = response.headers()["content-security-policy"];
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).not.toMatch(/https?:/);
  });

  test("Tab indents with four spaces", async ({ page }) => {
    await openLab(page);
    await editor(page).fill("");
    await editor(page).press("Tab");
    await editor(page).pressSequentially("x");
    await expect(editor(page)).toHaveValue("    x");
  });
});
