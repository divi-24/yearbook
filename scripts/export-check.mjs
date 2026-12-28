import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto("http://localhost:5173");
const result = await page.evaluate(async () => {
  const { sampleBook } = await import("/src/lib/validation/schema.ts");
  const { renderExport } = await import("/src/features/export/canvas.ts");
  const b = sampleBook();
  b.name = "Alexandria Catherine Montgomery With An Extremely Long Name";
  b.highlights[0].value =
    "123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890";
  b.highlights[0].caption = "A very long memory ".repeat(15);
  b.milestones = ["A personal milestone that deserves its own space."];
  const output = [];
  for (const theme of ["editorial", "scrapbook", "afterhours"]) {
    b.theme = theme;
    for (const format of ["story", "square", "poster"]) {
      const c = await renderExport(b, format);
      output.push({
        theme,
        format,
        width: c.width,
        height: c.height,
        url: c.toDataURL(),
      });
    }
  }
  return output;
});
for (const r of result) {
  assert.equal(r.width, 1080);
  assert.equal(
    r.height,
    r.format === "story" ? 1920 : r.format === "square" ? 1080 : r.height,
  );
  assert.ok(r.url.length > 1000);
}
console.log(
  "Nine theme/format exports rendered with long names, large values and milestones.",
);
await page.setContent(`<img src="${result[2].url}" style="width:540px"/>`);
await page.screenshot({
  path: "/tmp/yearbook-long-poster.png",
  fullPage: true,
});
await browser.close();
