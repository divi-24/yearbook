import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const output = "/tmp/yearbook-responsive";
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  hasTouch: true,
  isMobile: true,
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const sizes = [
  [320, 740],
  [360, 800],
  [390, 844],
  [430, 932],
  [600, 960],
  [768, 1024],
  [820, 1180],
  [844, 390],
  [1024, 768],
  [1180, 820],
  [1440, 1000],
];
const screens = [
  ["1 Identity", "personal", ".personal-layout"],
  ["2 Collect", "collect", ".memory-intro"],
  ["3 Chapters", "review", ".chapter-editor-layout"],
  ["4 Style", "themes", ".theme-grid"],
  ["5 Read", "viewer", ".composed-page"],
  ["6 Export", "export", ".export-preview img"],
];
async function checkLayout(label) {
  await page.evaluate(() => document.fonts.ready);
  const dimensions = await page.evaluate(() => ({
    width: innerWidth,
    body: document.documentElement.scrollWidth,
  }));
  assert.ok(
    dimensions.body <= dimensions.width + 1,
    `${label}: horizontal overflow ${JSON.stringify(dimensions)}`,
  );
  const navigation = page.locator(".step-navigation");
  if (await navigation.count()) {
    await expect(navigation).toHaveCSS("position", "static");
    const content = await page.locator(".screen-motion").boundingBox();
    const actions = await navigation.boundingBox();
    assert.ok(actions.y >= content.y + content.height - 1, `${label}: navigation must follow content without covering it`);
  }
  const clipped = await page
    .locator(
      ".step-nav button,.chapter-tools button,.format-options button,.theme-option",
    )
    .evaluateAll((elements) =>
      elements
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const carousel = el.closest(".edition-look-grid");
          if (carousel && getComputedStyle(carousel).overflowX === "auto") return el.scrollWidth > el.clientWidth + 2;
          return (
            r.width > 0 &&
            (r.left < -1 ||
              r.right > innerWidth + 1 ||
              el.scrollWidth > el.clientWidth + 2)
          );
        })
        .map((el) => el.textContent || el.getAttribute("aria-label")),
    );
  assert.deepEqual(clipped, [], `${label}: clipped controls`);
  await page.screenshot({ path: `${output}/${label}.png`, fullPage: true });
}
for (const [width, height] of sizes) {
  await page.setViewportSize({ width, height });
  await page.goto("http://localhost:5173");
  await page
    .getByRole("button", { name: "Try a sample", exact: true })
    .waitFor();
  await checkLayout(`home-${width}x${height}`);
  await page.getByRole("button", { name: "Try a sample", exact: true }).click();
  await page.locator(".composed-page").waitFor();
  for (const [step, screen, ready] of screens) {
    await page.getByRole("button", { name: step, exact: true }).click();
    await page.locator(ready).waitFor();
    await checkLayout(`${screen}-${width}x${height}`);
    if (width <= 1200) {
      const small = await page
        .locator(
          ".chapter-tools button,.viewer-toolbar button,.step-nav button",
        )
        .evaluateAll((els) =>
          els
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return r.width < 43 || r.height < 43;
            })
            .map((el) => el.getAttribute("aria-label") || el.textContent),
        );
      assert.deepEqual(
        small,
        [],
        `${screen} ${width}: undersized primary touch controls`,
      );
    }
    if (screen === "export" && width <= 700) {
      const preview = await page
        .locator(".export-preview-column")
        .boundingBox();
      const download = await page.locator(".export-downloads").boundingBox();
      assert.ok(
        preview.y + preview.height <= download.y + 1,
        "Preview must precede download controls",
      );
    }
  }
  console.log(`All six screens + home: ${width} × ${height}`);
}
// A real touch gesture through Chromium's input pipeline, plus export interaction.
await page.setViewportSize({ width: 390, height: 844 });
await page.getByRole("button", { name: "5 Read", exact: true }).click();
await page.locator(".swipe-story").scrollIntoViewIfNeeded();
const before = await page.locator(".composed-page h1").textContent();
const rect = await page.locator(".swipe-story").boundingBox();
const y = Math.max(60, Math.min(600, rect.y + 100));
const cdp = await page.context().newCDPSession(page);
await cdp.send("Input.dispatchTouchEvent", {
  type: "touchStart",
  touchPoints: [{ x: 300, y }],
});
for (const x of [260, 220, 180, 140, 100])
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x, y }],
  });
await cdp.send("Input.dispatchTouchEvent", {
  type: "touchEnd",
  touchPoints: [],
});
await expect(page.locator(".composed-page h1")).not.toHaveText(before);
await page.getByRole("button", { name: "6 Export", exact: true }).click();
await page.getByRole("button", { name: /Whole yearbook/ }).click();
await page.getByAltText("Yearbook PDF page 1 preview").waitFor();
assert.ok(
  await page
    .locator(".export-preview")
    .evaluate((el) => el.clientHeight <= innerHeight * 0.7 + 1),
  "PDF preview must be bounded",
);
await checkLayout("pdf-390x844");
await expect(
  page.getByRole("button", { name: "Download yearbook PDF", exact: true }),
).toBeEnabled();
const download = page.waitForEvent("download");
await page.getByRole("button", { name: "Download yearbook PDF", exact: true }).click();
assert.match((await download).suggestedFilename(), /yearbook-\d{4}\.pdf$/);
await page.getByRole("button", { name: "1 Identity", exact: true }).click();
await page.getByLabel("Display name or nickname").fill("Avery");
await page.setViewportSize({ width: 844, height: 390 });
await expect(page.getByLabel("Display name or nickname")).toHaveValue("Avery");
assert.equal(
  await page
    .locator(".step-navigation")
    .evaluate((el) => getComputedStyle(el).position),
  "static",
);
await page.setViewportSize({ width: 390, height: 844 });
await page.getByRole("link", { name: "See your cover preview ↘" }).click();
await expect(page.locator("#cover-preview")).toBeInViewport();
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Touch swipe, PDF download, bounded preview, orientation state and preview shortcut passed.",
);
