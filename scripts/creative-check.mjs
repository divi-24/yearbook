import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
await fs.mkdir("/tmp/yearbook-creative", { recursive: true });
const browser = await chromium.launch({ args: ["--disable-webgl"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page.getByRole("button", { name: "Open sample cover" }).waitFor();
await page.waitForTimeout(1200);
const disc = page.locator(".vinyl-disc > span");
const rotation = await disc.evaluate((el) => getComputedStyle(el).rotate);
await page.waitForTimeout(150);
assert.notEqual(
  await disc.evaluate((el) => getComputedStyle(el).rotate),
  rotation,
  "Vinyl rotates with motion enabled",
);
await page.getByRole("button", { name: "Pause page animations" }).click();
const frozen = await disc.evaluate((el) => getComputedStyle(el).rotate);
await page.waitForTimeout(200);
assert.equal(
  await disc.evaluate((el) => getComputedStyle(el).rotate),
  frozen,
  "Pause freezes decorative animation",
);
await page.getByRole("button", { name: "Main character", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Main character", exact: true }),
).toHaveAttribute("aria-pressed", "true");
await expect(page.locator(".album-front > strong")).toHaveText(
  "what a time\nto be me.",
);
await expect(page.locator(".album-front > strong")).toHaveCSS("opacity", "1");
await page.getByRole("button", { name: "Open sample cover" }).click();
await expect(page.locator(".hero-album")).toHaveClass(/album-open/);
await expect(
  page.getByRole("button", { name: "Close sample cover" }),
).toHaveAttribute("aria-pressed", "true");
await page.screenshot({ path: "/tmp/yearbook-creative/album-open.png" });
await page.getByRole("button", { name: "Close sample cover" }).click();
await page.getByRole("button", { name: "Plot twist", exact: true }).click();
await expect(page.locator(".album-front > strong")).toHaveText(
  "didn’t see\nthat coming.",
);
await page.getByRole("button", { name: "Play page animations" }).click();
await page.locator(".eras-heading").scrollIntoViewIfNeeded();
await expect(page.locator(".eras-heading")).toHaveClass(/revealed/);
await page.getByRole("button", { name: "Your local data" }).click();
await expect(page.getByRole("dialog")).toBeVisible();
assert.equal(
  await page
    .locator(".local-dialog")
    .evaluate((el) => getComputedStyle(el).color),
  "rgb(25, 25, 27)",
);
await page.keyboard.press("Escape");
await page.getByRole("button", { name: "Try a sample", exact: true }).click();
await page.locator(".composed-page").waitFor();
await page.getByRole("button", { name: "Cinema view", exact: true }).click();
const dialog = page.getByRole("dialog", { name: "Yearbook cinema view" });
await expect(dialog).toBeVisible();
assert.equal(await page.evaluate(() => document.body.style.overflow), "hidden");
const box = await dialog.boundingBox();
assert.equal(box.y, 0);
assert.equal(box.height, 1000);
await expect(
  page.getByRole("button", { name: "Exit cinema", exact: true }),
).toBeFocused();
await page.keyboard.press("Shift+Tab");
await expect(page.locator(".viewer-chapter-dots button").last()).toBeFocused();
await page.keyboard.press("Tab");
await expect(
  page.getByRole("button", { name: "Exit cinema", exact: true }),
).toBeFocused();
await page.getByRole("button", { name: "Next", exact: true }).click();
await expect(page.locator(".viewer-controls > span")).toHaveText("2 / 8");
await page.waitForTimeout(1000);
await expect(page.locator(".composed-page")).toBeVisible();
await page.getByRole("button", { name: "Chapter select", exact: true }).click();
await page.getByRole("button", { name: /The long way home/ }).click();
await expect(page.locator(".composed-page h1")).toHaveText("The long way home");
await page.keyboard.press("Escape");
await expect(dialog).toHaveCount(0);
assert.equal(await page.evaluate(() => document.body.style.overflow), "");
await expect(
  page.getByRole("button", { name: "Cinema view", exact: true }),
).toBeFocused();
await page.emulateMedia({ reducedMotion: "reduce" });
for (const width of [320, 390, 768, 1440]) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
  await page.goto("http://localhost:5173");
  await page.getByRole("button", { name: "Open sample cover" }).waitFor();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
    `Home ${width} overflow`,
  );
  assert.equal(
    await disc.evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  assert.deepEqual(
    await page
      .locator(".era-card > strong,.era-meta,.era-bottom,.album-front > strong")
      .evaluateAll((els) =>
        els
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.textContent),
      ),
    [],
    `Cards clip at ${width}`,
  );
  await page.screenshot({
    path: `/tmp/yearbook-creative/final-home-${width}.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Try a sample", exact: true }).click();
  await page.locator(".composed-page").waitFor();
  await page.getByRole("button", { name: "Cinema view", exact: true }).click();
  const r = await page.getByRole("dialog").boundingBox();
  assert.equal(r.y, 0);
  assert.equal(r.width, width);
  await page.screenshot({
    path: `/tmp/yearbook-creative/final-cinema-${width}.png`,
  });
  await page.keyboard.press("Escape");
}
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Cover/mood interactions, motion pause, scroll reveal, cinema focus trap/navigation/Escape, reduced motion, four viewports and CSS artwork without WebGL passed.",
);
