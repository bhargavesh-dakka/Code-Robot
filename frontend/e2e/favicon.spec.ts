import { expect, test } from "@playwright/test";

test("the site ships a favicon that actually loads", async ({ page, request }) => {
  await page.goto("/");
  const hrefs = await page.locator('link[rel~="icon"]').evaluateAll((links) => links.map((l) => (l as HTMLLinkElement).href));
  expect(hrefs.some((href) => href.includes("icon.svg"))).toBe(true);
  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.ok(), href).toBe(true);
    expect(response.headers()["content-type"]).toMatch(/image\//);
  }
});
