import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await fs.mkdir("/tmp/yearbook-studio", { recursive: true });
await page.goto("http://localhost:5173");
await page
  .getByRole("button", { name: "Build my year", exact: true })
  .first()
  .click();
await page.getByLabel("Display name or nickname").fill("Avery");
await page.getByLabel("Word of the year").fill("Wonder");
await expect(page.locator(".studio-edition-card > p")).toHaveText(
  "Avery’s edition",
);
await expect(page.locator("#cover-preview h1")).toContainText("Avery");
await page.screenshot({
  path: "/tmp/yearbook-studio/final-identity-desktop.png",
});
await page.getByRole("button", { name: "4 Style", exact: true }).click();
await page.getByRole("button", { name: /Afterhours/ }).click();
await expect(page.locator("#style-preview .composed-page")).toHaveClass(
  /theme-afterhours/,
);
await expect(page.locator("#style-preview h1")).toContainText("Avery");
await expect(page.locator("#style-preview .word-card strong")).toHaveText(
  "Wonder",
);
await page.getByRole("button", { name: /Scrapbook/ }).click();
await expect(page.locator("#style-preview .composed-page")).toHaveClass(
  /theme-scrapbook/,
);
await page.screenshot({ path: "/tmp/yearbook-studio/final-style-desktop.png" });
await page
  .getByRole("button", { name: "Preview edition", exact: true })
  .click();
await expect(page.locator(".viewer-stage .composed-page")).toHaveClass(
  /theme-scrapbook/,
);
await expect(page.locator(".viewer-stage h1")).toContainText("Avery");
await expect(
  page.getByRole("button", { name: "5 Read", exact: true }),
).toHaveAttribute("aria-current", "step");
assert.equal(
  await page.evaluate(() => scrollY),
  0,
  "Entering a screen starts at the header",
);
await page.getByRole("button", { name: "6 Export", exact: true }).click();
await page.getByRole("img", { name: "story PNG export preview" }).waitFor();
const squares = await page
  .locator(".format-poster i")
  .evaluateAll((els) =>
    els.map((el) => ({
      x: el.getBoundingClientRect().x,
      y: el.getBoundingClientRect().y,
    })),
  );
assert.equal(squares[0].y, squares[1].y);
assert.equal(squares[0].x, squares[2].x);
assert.ok(squares[2].y > squares[0].y, "Poster icon forms two rows");
await page.screenshot({
  path: "/tmp/yearbook-studio/final-export-desktop.png",
});
for (const width of [320, 390, 768]) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 1024 });
  await page.getByRole("button", { name: "1 Identity", exact: true }).click();
  await expect(page.getByLabel("Display name or nickname")).toHaveValue(
    "Avery",
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await page.screenshot({
    path: `/tmp/yearbook-studio/final-identity-${width}.png`,
  });
  await page.getByRole("button", { name: "4 Style", exact: true }).click();
  await page
    .getByRole("link", { name: "See this look on your cover ↘" })
    .click();
  await expect(page.locator("#style-preview")).toBeInViewport();
  await page.screenshot({
    path: `/tmp/yearbook-studio/final-style-${width}.png`,
    fullPage: true,
  });
}
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Live identity, actual theme preview, header preview navigation, format artwork, state preservation and phone/tablet preview shortcuts passed.",
);
