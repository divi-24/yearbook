import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
await fs.mkdir("/tmp/yearbook-v2/layout", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
for (const width of [360, 390, 768, 1024, 1440]) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
  await page.goto("http://localhost:5173");
  await page.waitForTimeout(400);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
    `home ${width}`,
  );
  await page.screenshot({
    path: `/tmp/yearbook-v2/layout/home-${width}.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Try a sample", exact: true }).click();
  await page.locator(".composed-page").waitFor();
  await page
    .getByRole("button", { name: "Chapter select", exact: true })
    .click();
  await page.screenshot({
    path: `/tmp/yearbook-v2/layout/select-${width}.png`,
    fullPage: true,
  });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
    `chapter select ${width}`,
  );
}
await page.getByRole("button", { name: /The long way home/ }).click();
const before = await page.locator(".composed-page h1").textContent();
await page.locator(".swipe-story").dispatchEvent("pointerdown", {
  pointerType: "touch",
  clientX: 320,
  clientY: 400,
});
await page.locator(".swipe-story").dispatchEvent("pointerup", {
  pointerType: "touch",
  clientX: 100,
  clientY: 410,
});
assert.notEqual(await page.locator(".composed-page h1").textContent(), before);
await page.getByRole("button", { name: "Start autoplay" }).click();
await page.getByRole("button", { name: "Pause autoplay" }).click();
await page.goto("http://localhost:5173");
await page.keyboard.press("Tab");
assert.equal(
  await page
    .locator(".skip-link")
    .evaluate((el) => el.matches(":focus-visible")),
  true,
);
await page.keyboard.press("Enter");
await page.getByRole("button", { name: "Your local data" }).click();
await page.keyboard.press("Escape");
assert.equal(await page.getByRole("dialog").count(), 0);
assert.deepEqual(errors, []);
await browser.close();
const fallback = await chromium.launch({ args: ["--disable-webgl"] });
const f = await fallback.newPage({ viewport: { width: 1440, height: 1000 } });
await f.goto("http://localhost:5173");
await f.waitForTimeout(1600);
assert.equal(
  await f.locator(".album-front > strong").innerText(),
  "little things.\nbig feelings.",
);
assert.equal(
  await f
    .locator(".album-emblem")
    .evaluate((el) => getComputedStyle(el).visibility),
  "visible",
);
await f.screenshot({
  path: "/tmp/yearbook-v2/layout/webgl-fallback.png",
  fullPage: true,
});
await fallback.close();
console.log(
  "Five homepage/selector widths, touch swipe, autoplay pause, keyboard/escape, reduced motion and CSS artwork without WebGL passed.",
);
