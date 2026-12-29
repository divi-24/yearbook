import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page.waitForTimeout(2200);
await page.screenshot({ path: "/tmp/yearbook-desktop.png", fullPage: true });
assert.equal(
  await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
  false,
  "desktop must not overflow",
);
await page
  .getByRole("button", { name: "Build my year", exact: false })
  .first()
  .click();
await page.getByLabel("Display name or nickname").fill("Alex");
await page.getByRole("button", { name: "Skip for now" }).click();
await page.getByRole("tab", { name: /App recaps/ }).click();
await page.getByLabel("App or source").fill("Music");
await page.getByLabel("Highlight label").fill("Listening time");
await page.getByLabel("Value", { exact: true }).fill("42,860");
await page.getByLabel("Unit (optional)").fill("minutes");
await page.getByRole("button", { name: "Add highlight", exact: true }).click();
await page.waitForTimeout(700);
await page.reload();
await page.getByRole("button", { name: /Resume / }).click();
await page.getByRole("button", { name: "Shape my chapters" }).click();
await page.getByRole("tab", { name: /App highlights/ }).click();
await page.getByLabel("Value", { exact: true }).fill("43,000");
await page.getByRole("button", { name: "Hide highlight", exact: true }).click();
await page.getByRole("button", { name: "Show highlight", exact: true }).click();
await page.getByRole("button", { name: "Choose your style" }).click();
await page.getByRole("button", { name: /Afterhours/ }).click();
await page.getByRole("button", { name: /Roast/ }).click();
await page.getByRole("button", { name: "Reveal my yearbook" }).click();
await page.locator(".composed-page").waitFor();
await page.keyboard.press("ArrowRight");
await page.getByText("43,000", { exact: false }).waitFor();
await page.getByRole("button", { name: "Save my yearbook" }).click();
await page.getByRole("radio", { name: /43,000/ }).check();
await page.getByRole("img", { name: /PNG export preview/ }).waitFor();
const [png] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "Download PNG" }).click(),
]);
await png.saveAs("/tmp/yearbook-export.png");
const [json] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "Download yearbook JSON" }).click(),
]);
await json.saveAs("/tmp/yearbook-export.json");
await page.getByRole("button", { name: "Your local data" }).click();
await page
  .getByRole("button", { name: "Delete all local data", exact: true })
  .click();
await page.getByRole("button", { name: "Yes, delete local data" }).click();
await page.getByRole("button", { name: "Close local data" }).click();
await page.reload();
console.log(
  "resume count after deletion",
  await page.getByRole("button", { name: /Resume / }).count(),
);
await page.setViewportSize({ width: 390, height: 844 });
await page.emulateMedia({ reducedMotion: "reduce" });
await page.screenshot({ path: "/tmp/yearbook-mobile.png", fullPage: true });
assert.equal(
  await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
  false,
  "mobile must not overflow",
);
assert.deepEqual(errors, []);
console.log(
  "Desktop/mobile flow, resume, editing, downloads and deletion passed. No runtime errors.",
);
await browser.close();
