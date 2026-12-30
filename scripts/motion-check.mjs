import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
await fs.mkdir("/tmp/yearbook-motion", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page.getByRole("button", { name: "Try a sample", exact: true }).click();
await page.locator(".composed-page").waitFor();
await page.getByRole("button", { name: "1 Identity", exact: true }).click();
await expect(page.locator(".workspace-heading")).toHaveCSS("opacity", "1");
await page.waitForTimeout(900);
const marker = page.locator(".step-nav .selection-surface");
const initial = await marker.boundingBox();
await page.getByRole("button", { name: "2 Collect", exact: true }).click();
await page.waitForTimeout(90);
const during = await marker.boundingBox();
const target = await page
  .getByRole("button", { name: "2 Collect", exact: true })
  .boundingBox();
assert.ok(
  during.y > initial.y && during.y < target.y,
  "Step indicator moves between positions",
);
await page.waitForTimeout(750);
assert.ok(Math.abs((await marker.boundingBox()).y - target.y) < 1);
const prompt = page
  .locator(".prompt-grid")
  .getByRole("button", { name: /A side quest/ });
await prompt.scrollIntoViewIfNeeded();
await page.waitForTimeout(650);
const rest = await prompt.boundingBox();
await prompt.hover();
await page.waitForTimeout(400);
assert.ok(
  (await prompt.boundingBox()).y < rest.y - 3,
  "GSAP lifts hovered prompt",
);
await page.mouse.move(5, 5);
await page.waitForTimeout(450);
assert.ok(
  Math.abs((await prompt.boundingBox()).y - rest.y) < 1,
  "Hover resets",
);
await page.getByRole("tab", { name: /App recaps/ }).click();
await page.waitForTimeout(500);
const tab = await page.getByRole("tab", { name: /App recaps/ }).boundingBox();
const tabMarker = await page
  .locator(".workspace-tabs .selection-surface")
  .boundingBox();
assert.ok(
  Math.abs(tab.x - tabMarker.x) < 1 &&
    Math.abs(tab.width - tabMarker.width) < 1,
  "Tab surface follows the actual button",
);
await page.getByRole("button", { name: "3 Chapters", exact: true }).click();
await page.locator(".chapter-list").waitFor();
await page.waitForTimeout(800);
const before = await page
  .locator(".chapter-list > li")
  .evaluateAll((els) => els.map((el) => el.dataset.flipId));
await page
  .locator(".chapter-list > li")
  .first()
  .getByRole("button", { name: /Move .* down/ })
  .click();
await page.waitForTimeout(80);
const moving = await page.locator(".chapter-list > li").evaluateAll((els) =>
  els.some((el) => {
    const t = getComputedStyle(el).transform;
    return t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)";
  }),
);
assert.ok(moving, "FLIP animates reordered chapters");
await page.waitForTimeout(650);
const after = await page
  .locator(".chapter-list > li")
  .evaluateAll((els) => els.map((el) => el.dataset.flipId));
assert.equal(after[0], before[1]);
assert.equal(after[1], before[0]);
await page.locator(".chapter-select").first().click();
await expect(page.locator("#chapter-preview .composed-page")).toHaveCSS(
  "opacity",
  "1",
);
await page.getByRole("button", { name: "4 Style", exact: true }).click();
await page.waitForTimeout(1000);
await page.getByRole("button", { name: /Afterhours/ }).click();
await expect(page.locator("#style-preview .composed-page")).toHaveClass(
  /theme-afterhours/,
);
await page.waitForTimeout(80);
assert.ok(
  Number(
    await page
      .locator("#style-preview .composed-page")
      .evaluate((el) => getComputedStyle(el).opacity),
  ) < 1,
  "Theme selection reveals its live preview",
);
await expect(page.locator("#style-preview .composed-page")).toHaveCSS(
  "opacity",
  "1",
);
await page.screenshot({ path: "/tmp/yearbook-motion/style-desktop.png" });
await page.getByRole("button", { name: "1 Identity", exact: true }).click();
await page.waitForTimeout(1100);
await page.getByLabel("Display name or nickname").fill("Avery");
await expect(page.locator("#cover-preview .composed-page")).toHaveCSS(
  "opacity",
  "1",
);
await page.getByLabel("Word of the year").fill("Wonder");
await expect(page.locator("#cover-preview .composed-page")).toHaveCSS(
  "opacity",
  "1",
);
await page.getByLabel("Forest accent").click();
await expect(page.locator("#cover-preview .composed-page")).toHaveCSS(
  "opacity",
  "1",
);
// Preferences can change while animations are running; all content must remain visible.
await page.getByRole("button", { name: "2 Collect", exact: true }).click();
await page.emulateMedia({ reducedMotion: "reduce" });
await expect(page.locator(".workspace-heading")).toHaveCSS("opacity", "1");
assert.ok(
  await page
    .locator(".prompt-grid button")
    .evaluateAll((els) =>
      els.every((el) => getComputedStyle(el).opacity === "1"),
    ),
);
for (const width of [320, 390, 768, 1440]) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
  for (const step of ["1 Identity", "4 Style", "3 Chapters"]) {
    await page.getByRole("button", { name: step, exact: true }).click();
    await page.waitForTimeout(60);
    const button = await page
      .getByRole("button", { name: step, exact: true })
      .boundingBox();
    const indicator = await marker.boundingBox();
    assert.ok(
      Math.abs(button.x - indicator.x) < 1 &&
        Math.abs(button.y - indicator.y) < 1 &&
        Math.abs(button.width - indicator.width) < 1,
      `Selection surface fits ${step} at ${width}`,
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
  }
  await page.screenshot({ path: `/tmp/yearbook-motion/chapters-${width}.png` });
}
// Repeated navigation and switching preferences should not leave hidden or displaced content.
await page.emulateMedia({ reducedMotion: "no-preference" });
for (const step of [
  "1 Identity",
  "2 Collect",
  "4 Style",
  "3 Chapters",
  "1 Identity",
])
  await page.getByRole("button", { name: step, exact: true }).click();
await page.waitForTimeout(1100);
await expect(page.locator(".workspace-heading")).toHaveCSS("opacity", "1");
await page.getByLabel("Word of the year").fill("Still here");
await expect(page.locator("#cover-preview .word-card strong")).toHaveText(
  "Still here",
);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "GSAP navigation/tab surfaces, hover reset, FLIP reorder, preview reveal, uninterrupted typing, live reduced motion, responsive geometry and rapid navigation passed.",
);
