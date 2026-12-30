import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await fs.mkdir("/tmp/yearbook-v2", { recursive: true });
await page.goto("http://localhost:5173");
async function snap(name) {
  await page.screenshot({
    path: `/tmp/yearbook-v2/${name}.png`,
    fullPage: true,
  });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
    `${name} has horizontal overflow`,
  );
}
await snap("home-1440");
await page.getByRole("button", { name: "Build my year" }).first().click();
await page.getByLabel("Display name or nickname").fill("Alex Rivera");
await page
  .getByLabel("Your year in one line")
  .fill("The year I made room for the little things.");
await page.getByLabel("Word of the year").fill("Curiosity");
await page.getByRole("button", { name: "Exploring", exact: true }).click();
await page.getByRole("button", { name: "Forest accent" }).click();
const photo = await page.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 600;
  const x = c.getContext("2d");
  x.fillStyle = "#d9e5ba";
  x.fillRect(0, 0, 900, 600);
  x.fillStyle = "#567a54";
  x.beginPath();
  x.moveTo(0, 500);
  x.lineTo(300, 150);
  x.lineTo(700, 600);
  x.fill();
  x.fillStyle = "#df9b62";
  x.beginPath();
  x.arc(640, 170, 70, 0, Math.PI * 2);
  x.fill();
  return c.toDataURL().split(",")[1];
});
await page
  .getByLabel("Upload avatar")
  .setInputFiles({
    name: "portrait.png",
    mimeType: "image/png",
    buffer: Buffer.from(photo, "base64"),
  });
await page.getByLabel("Horizontal position").fill("35");
await page.getByLabel("Portrait zoom").fill("1.3");
await page.getByText("Add an opening note", { exact: true }).click();
await page
  .getByLabel("A few words before the story begins")
  .fill("I want to remember how it felt to begin again.");
await snap("identity-1440");
await page
  .getByRole("button", { name: "Start collecting", exact: true })
  .last()
  .click();
await page.getByRole("button", { name: /A side quest/ }).click();
await page.getByText("A title or a little context").click();
await page.getByLabel("Memory title").fill("The long way home");
await page
  .getByLabel("Your memory", { exact: true })
  .fill(
    "A Sunday walk became an afternoon in a tiny bookshop. I stayed until it started raining, then took the long way home.",
  );
await page
  .getByLabel("Caption (optional)")
  .fill("An ordinary afternoon, worth remembering.");
await page
  .getByLabel("Upload memory photo")
  .setInputFiles({
    name: "memory.png",
    mimeType: "image/png",
    buffer: Buffer.from(photo, "base64"),
  });
await page
  .getByRole("img", { name: "An ordinary afternoon, worth remembering." })
  .waitFor();
await page.getByRole("button", { name: "Remove memory", exact: true }).click();
await page.getByRole("button", { name: "Undo", exact: true }).click();
await page.getByRole("button", { name: /Something I’m proud of/ }).click();
await page.getByText("A title or a little context").click();
await page.getByLabel("Memory title").fill("Finished my little project");
await page
  .getByLabel("Your memory", { exact: true })
  .fill("A project I made for myself, finally finished.");
await page.waitForTimeout(700);
await page.reload();
await page.getByRole("button", { name: /Resume Alex Rivera/ }).click();
await page.getByRole("button", { name: "1 Identity", exact: true }).click();
assert.equal(
  await page.getByLabel("Word of the year").inputValue(),
  "Curiosity",
);
assert.equal(await page.getByLabel("Portrait zoom").inputValue(), "1.3");
await page.getByRole("button", { name: "2 Collect", exact: true }).click();
await page.getByRole("button", { name: "Shape my chapters" }).click();
await page
  .getByRole("button", { name: "Move The long way home up", exact: true })
  .click();
await page
  .getByRole("button", { name: "Hide chapter Before we begin.", exact: true })
  .click();
await page.getByRole("button", { name: /03.*The long way home/ }).count();
await page
  .locator(".chapter-select")
  .filter({ hasText: "The long way home" })
  .click();
await page.getByLabel("Chapter title", { exact: true }).fill("A small detour");
await snap("chapters-1440");
await page.getByRole("button", { name: "Choose your style" }).click();
await page.getByRole("button", { name: /Scrapbook/ }).click();
await page.getByLabel("Game-inspired details").check();
await page.getByRole("button", { name: /Funny/ }).click();
await page.getByRole("button", { name: "Reveal my yearbook" }).click();
await page.getByRole("button", { name: "Chapter select", exact: true }).click();
await page.getByRole("button", { name: /A small detour/ }).click();
await snap("memory-viewer-1440");
await page.keyboard.press("ArrowRight");
await page.getByRole("button", { name: "Save my yearbook" }).click();
await page.getByRole("img", { name: /First page story preview/ }).waitFor();
const [download] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "Download first page" }).click(),
]);
await download.saveAs("/tmp/yearbook-v2/memory-story.png");
await page.getByRole("button", { name: /Whole yearbook/ }).click();
await page.getByRole("img", { name: /Yearbook PDF page 1 preview/ }).waitFor();
await snap("exports-1440");
await page.getByRole("button", { name: "Your local data" }).click();
const [backup] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "Download yearbook JSON" }).click(),
]);
await backup.saveAs("/tmp/yearbook-v2/backup.json");
await page.getByRole("button", { name: "Close local data" }).click();
const data = JSON.parse(
  await fs.readFile("/tmp/yearbook-v2/backup.json", "utf8"),
);
assert.equal(data.version, 2);
assert.equal(data.memories.length, 2);
assert.ok(data.profile.avatar.image.startsWith("data:image/jpeg"));
assert.ok(data.memories[0].photo);
assert.equal(data.profile.accent, "forest");
assert.equal(data.gameMode, true);
for (const width of [360, 390, 768, 1024, 1440]) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 1024 });
  for (const [step, name] of [
    ["1 Identity", "identity"],
    ["2 Collect", "collect"],
    ["3 Chapters", "chapters"],
    ["4 Style", "style"],
    ["5 Read", "viewer"],
    ["6 Export", "export"],
  ]) {
    await page.getByRole("button", { name: step, exact: true }).click();
    await page.waitForTimeout(120);
    await snap(`${name}-${width}`);
  }
}
await page.getByRole("button", { name: "Your local data" }).click();
await page
  .getByRole("button", { name: "Delete all local data", exact: true })
  .click();
await page.getByRole("button", { name: "Yes, delete local data" }).click();
await page.getByRole("button", { name: "Close local data" }).click();
await page.reload();
assert.equal(await page.getByRole("button", { name: /Resume / }).count(), 0);
const count = await page.evaluate(async () => {
  const { db } = await import("/src/lib/storage/index.ts");
  return db.drafts.count();
});
assert.equal(count, 0);
assert.deepEqual(errors, []);
console.log(
  "Personal-only flow, photos/crop, undo, persistence, chapter order/visibility, themes, exports, all five viewport widths and complete deletion passed.",
);
await browser.close();
