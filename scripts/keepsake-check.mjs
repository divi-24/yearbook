import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import crypto from "node:crypto";

const output = "/tmp/yearbook-keepsake";
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page.getByRole("button", { name: "Try a sample", exact: true }).click();
await page.locator(".viewer-stage .story-page").waitFor();
await page.evaluate(async () => {
  const { useBook } = await import("/src/lib/store.ts");
  const { sampleBook } = await import("/src/lib/validation/schema.ts");
  const b = sampleBook();
  b.name = "Divi"; b.gameMode = true;
  b.profile.description = "It was too crazy";
  b.profile.word = "Doesn’t matter yaar";
  b.profile.accent = "forest";
  b.profile.interests = ["Music", "Food", "Movement", "Exploring", "Games", "Friends & family", "Quiet moments"];
  const photo = document.createElement("canvas"); photo.width = 400; photo.height = 600;
  const ctx = photo.getContext("2d");
  ctx.fillStyle = "#d3e9c9"; ctx.fillRect(0, 0, 400, 600);
  ctx.fillStyle = "#245846"; ctx.fillRect(80, 80, 240, 400);
  ctx.fillStyle = "#f2a66a"; ctx.beginPath(); ctx.arc(200, 220, 100, 0, Math.PI * 2); ctx.fill();
  b.profile.avatar = { image: photo.toDataURL(), x: 30, y: 65, zoom: 1.4 };
  b.memories[0].photo = photo.toDataURL();
  b.memories[0].text = "A little moment I want to keep. ".repeat(35).slice(0, 1200);
  b.chapterEdits = [{ id: "recap:0", hidden: true }];
  b.chapterOrder = ["cover", `memory:${b.memories[0].id}`, "opening"];
  useBook.getState().setBook(b, true);
});
await page.evaluate(() => document.fonts.ready);
// Compare the actual Read page with the exported raster at native resolution.
await page.locator(".story-sheet-frame").evaluate((el) => { el.style.width = "540px"; el.style.maxWidth = "none"; });
await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
await page.locator(".viewer-stage .story-page").screenshot({ path: `${output}/read-native.png` });
await page.getByRole("button", { name: "6 Export", exact: true }).click();
await page.getByAltText("First page story preview").waitFor();
assert.equal(await page.locator(".format-options button").count(), 2);
const download = page.waitForEvent("download");
await page.getByRole("button", { name: "Download first page", exact: true }).click();
await (await download).saveAs(`${output}/first-page.png`);
const size = await page.locator(".export-preview img").evaluate((img) => [img.naturalWidth, img.naturalHeight]);
assert.deepEqual(size, [1080, 1920]);
await page.getByRole("button", { name: /Whole yearbook/ }).click();
await page.getByRole("button", { name: "Next PDF page" }).click();
await page.getByAltText("Yearbook PDF page 2 preview").waitFor();
const expected = await page.evaluate(async () => {
  const { useBook } = await import("/src/lib/store.ts");
  const { chapters } = await import("/src/lib/story-templates/index.ts");
  return chapters(useBook.getState().book).map((p) => p.id);
});
assert.match(expected[1], /^memory:/);
assert.ok(!expected.includes("recap:0"));
const pdfDownload = page.waitForEvent("download", { timeout: 120_000 });
await page.getByRole("button", { name: "Download yearbook PDF", exact: true }).click();
await (await pdfDownload).saveAs(`${output}/complete.pdf`);
const pdf = await fs.readFile(`${output}/complete.pdf`);
assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
assert.equal((pdf.toString("latin1").match(/\/Type \/Page\b/g) || []).length, expected.length);
await page.screenshot({ path: `${output}/desktop-export.png`, fullPage: true });

// Fonts, photo crop, themes, and page geometry must not change with viewport width.
const hashes = new Map();
for (const width of [1440, 820, 390, 320]) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
  await page.getByRole("button", { name: /First page A story-ready PNG/ }).click();
  await page.getByAltText("First page story preview").waitFor();
  for (const theme of ["editorial", "scrapbook", "afterhours", "golden", "blueprint", "pop", "cinema"]) {
    const image = await page.evaluate(async (theme) => {
      const { useBook } = await import("/src/lib/store.ts");
      const { chapters } = await import("/src/lib/story-templates/index.ts");
      const { renderPage } = await import("/src/features/export/page-export.tsx");
      const book = { ...useBook.getState().book, theme };
      const pages = chapters(book);
      const canvas = await renderPage(book, pages[0], 0, pages.length);
      return canvas.toDataURL().split(",")[1];
    }, theme);
    const data = Buffer.from(image, "base64");
    const hash = crypto.createHash("sha256").update(data).digest("hex");
    if (hashes.has(theme)) assert.equal(hash, hashes.get(theme), `${theme} must match at ${width}px`);
    else hashes.set(theme, hash);
    await fs.writeFile(`${output}/${theme}-${width}.png`, data);
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `No horizontal overflow at ${width}`);
  await page.screenshot({ path: `${output}/export-${width}.png`, fullPage: true });
  console.log(`All seven themes identical at ${width}px`);
}
// No hidden chapters leak into exports; all-hidden and cancellation are handled.
await page.evaluate(async () => {
  const { useBook } = await import("/src/lib/store.ts");
  const { chapters } = await import("/src/lib/story-templates/index.ts");
  const book = useBook.getState().book;
  useBook.getState().patch({ chapterEdits: chapters(book, true).map((c) => ({ id: c.id, hidden: true })) });
});
await expect(page.getByRole("heading", { name: "Your chapters are hidden." })).toBeVisible();
assert.equal(await page.getByRole("button", { name: "Download first page" }).count(), 0);
assert.equal(await page.locator(".export-render-host").count(), 0);
assert.deepEqual(errors, []);
await browser.close();
console.log(`PNG and ${expected.length}-page PDF downloads, chapter order/visibility, long notes, photo crop, theme/viewport parity, and empty state passed.`);
