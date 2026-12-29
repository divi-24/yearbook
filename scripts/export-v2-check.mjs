import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto("http://localhost:5173");
const result = await page.evaluate(async () => {
  const { newBook, sampleBook } = await import("/src/lib/validation/schema.ts");
  const { renderExport, exportCards } =
    await import("/src/features/export/canvas.ts");
  const b = sampleBook();
  b.name = "Alexandria Catherine Montgomery With An Extremely Long Name";
  b.profile.word = "A little more room for curiosity";
  b.profile.description =
    "Μια χρονιά γεμάτη μικρές στιγμές. Год маленьких открытий.";
  b.highlights[0].value = "1234567890".repeat(12);
  b.highlights[0].caption = "A long caption with space to breathe. "
    .repeat(8)
    .slice(0, 300);
  b.memories[0].text = "A small memory, carefully kept for another day. "
    .repeat(28)
    .slice(0, 1200);
  const img = document.createElement("canvas");
  img.width = 600;
  img.height = 900;
  const x = img.getContext("2d");
  x.fillStyle = "#bbcaa6";
  x.fillRect(0, 0, 600, 900);
  x.fillStyle = "#3c5e42";
  x.fillRect(100, 220, 350, 600);
  b.memories[0].photo = img.toDataURL("image/jpeg");
  b.memories[0].caption = "A photo caption. ".repeat(15).slice(0, 240);
  b.profile.avatar = { image: b.memories[0].photo, x: 20, y: 70, zoom: 1.6 };
  const all = exportCards(b);
  const outputs = [];
  for (const theme of ["editorial", "scrapbook", "afterhours"]) {
    b.theme = theme;
    for (const format of ["story", "square", "poster"]) {
      const ids =
        format === "poster"
          ? undefined
          : [all.find((c) => c.kind === "quest").id];
      const c = await renderExport(b, format, ids);
      outputs.push({
        name: `${theme}-${format}`,
        w: c.width,
        h: c.height,
        data: c.toDataURL().split(",")[1],
      });
    }
    const cover = await renderExport(b, "square", ["cover"]);
    outputs.push({
      name: `${theme}-cover-square`,
      w: cover.width,
      h: cover.height,
      data: cover.toDataURL().split(",")[1],
    });
    const fact = await renderExport(b, "story", [
      all.find((c) => c.kind === "fact").id,
    ]);
    outputs.push({
      name: `${theme}-long-number`,
      w: fact.width,
      h: fact.height,
      data: fact.toDataURL().split(",")[1],
    });
  }
  const many = newBook();
  const example = b.highlights[1];
  many.highlights = Array.from({ length: 100 }, (_, i) => ({
    ...example,
    id: `h${i}`,
    label: `Highlight ${i + 1}`,
    value: String(i + 1),
  }));
  const manyCanvas = await renderExport(many, "poster");
  let emptyRejected = false;
  try {
    await renderExport(b, "poster", []);
  } catch {
    emptyRejected = true;
  }
  return { outputs, manyHeight: manyCanvas.height, emptyRejected };
});
await fs.mkdir("/tmp/yearbook-v2/exports", { recursive: true });
for (const r of result.outputs) {
  assert.equal(r.w, 1080);
  assert.ok(r.h >= 1080 && r.h <= 30000);
  await fs.writeFile(
    `/tmp/yearbook-v2/exports/${r.name}.png`,
    Buffer.from(r.data, "base64"),
  );
}
assert.ok(result.manyHeight < 30000);
assert.equal(result.emptyRejected, true);
console.log(
  `15 export compositions passed: long names/captions, portrait photos, crop, large numbers, Greek/Cyrillic text, three themes. A 100-highlight poster rendered within the canvas limit. Empty selection correctly rejected.`,
);
await browser.close();
