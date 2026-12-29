import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const page = await browser.newPage({ reducedMotion: "reduce" });
await page.goto("http://localhost:5173");
const legacy = await page.evaluate(async () => {
  const { newBook } = await import("/src/lib/validation/schema.ts");
  const { db } = await import("/src/lib/storage/index.ts");
  const { profile, memories, chapterOrder, chapterEdits, gameMode, ...base } =
    newBook();
  const old = {
    ...base,
    version: 1,
    name: "Legacy reader",
    milestones: ["Made my first garden."],
  };
  await db.drafts.put(old);
  return old;
});
await page.reload();
await page.getByRole("button", { name: /Resume Legacy reader/ }).click();
await page.getByRole("button", { name: "1 Identity", exact: true }).click();
assert.equal(
  await page.getByLabel("Display name or nickname").inputValue(),
  "Legacy reader",
);
await page.getByLabel("Word of the year").fill("Growth");
await page.waitForTimeout(700);
await page.reload();
await page.getByRole("button", { name: /Resume Legacy reader/ }).click();
await page.getByRole("button", { name: "1 Identity", exact: true }).click();
assert.equal(await page.getByLabel("Word of the year").inputValue(), "Growth");
await page.getByRole("button", { name: "Your local data" }).click();
await page
  .getByLabel("Import yearbook JSON")
  .setInputFiles({
    name: "old.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(legacy)),
  });
await page
  .getByRole("heading", { name: "A place for every chapter." })
  .waitFor();
await page.getByRole("button", { name: "5 Read", exact: true }).click();
await page.locator(".composed-page").waitFor();
await page.keyboard.press("ArrowRight");
await page.getByText("Made my first garden.", { exact: true }).waitFor();
console.log(
  "Browser: v1 IndexedDB draft migration, profile persistence and v1 JSON import passed.",
);
await browser.close();
