import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const out = "/tmp/yearbook-edition";
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce", hasTouch: true });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page.getByRole("button", { name: "Build my year", exact: true }).first().click();
await page.getByLabel("Display name or nickname").fill("Divi");
await page.getByRole("button", { name: "2 Collect", exact: true }).click();
const prompt = page.getByRole("button", { name: "A moment I want to remember", exact: true });
await prompt.click();
await expect(page.getByRole("dialog")).toBeVisible();
await expect(page.getByLabel("Your memory", { exact: true })).toBeFocused();
await page.keyboard.press("Escape");
await expect(page.getByRole("dialog")).toHaveCount(0);
await expect(prompt).toBeFocused();
assert.equal(await page.evaluate(async () => (await import('/src/lib/store.ts')).useBook.getState().book.memories.length), 0, "An unopened blank must not remain");
await prompt.click();
await page.getByLabel("Your memory", { exact: true }).fill("An ordinary Sunday. A walk that became an adventure.");
await page.getByText("A title or a little context").click();
await page.getByLabel("Memory title", { exact: true }).fill("My little adventure");
await page.getByRole("button", { name: "Done, keep it" }).click();
for (let i = 0; i < 3; i++) {
  await prompt.click();
  await expect(page.getByLabel("Your memory", { exact: true })).toHaveValue("An ordinary Sunday. A walk that became an adventure.");
  await page.getByRole("button", { name: "Close memory", exact: true }).click();
}
assert.equal(await page.evaluate(async () => (await import('/src/lib/store.ts')).useBook.getState().book.memories.length), 1);
await page.getByRole("button", { name: "Something I’m proud of", exact: true }).click();
await page.getByLabel("Your memory", { exact: true }).fill("I finished my first project.");
await page.getByRole("button", { name: "Done, keep it" }).click();
// Check the card contents themselves, not just page-level overflow.
for (const width of [320, 390, 724, 820, 1440]) {
  await page.setViewportSize({ width, height: 1000 });
  const collisions = await page.locator('.prompt-grid > button').evaluateAll((cards) => cards.flatMap((card) => {
    const children = [...card.children].map((node) => ({ name: node.className.baseVal ?? node.className, rect: node.getBoundingClientRect() }));
    return children.flatMap((a, index) => children.slice(index + 1).filter((b) =>
      Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left) > 1 &&
      Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top) > 1
    ).map((b) => `${card.getAttribute('aria-label')}: ${a.name} overlaps ${b.name}`));
  }));
  assert.deepEqual(collisions, [], `Memory cards must not overlap at ${width}px`);
}
await page.screenshot({ path: `${out}/memories-desktop.png`, fullPage: true });
await page.getByRole("button", { name: "4 Style", exact: true }).click();
assert.equal(await page.locator('.edition-look-grid .theme-option').count(), 7);
assert.equal(await page.locator('.edition-voice-grid button').count(), 7);
const copies = new Set();
for (const tone of ['Wholesome', 'Funny', 'Roast', 'Nostalgic', 'Cinematic', 'Poetic', 'Hype']) {
  await page.locator('.edition-voice-grid button').filter({ has: page.locator('b', { hasText: new RegExp(`^${tone}$`) }) }).click();
  await expect(page.locator('#style-preview .story-page')).toHaveAttribute('data-voice', tone);
  copies.add(await page.locator('.voice-live-example p').innerText());
  await expect(page.locator('#style-preview h1')).toHaveText('My little adventure');
  await expect(page.locator('#style-preview .memory-prose')).toHaveText('An ordinary Sunday. A walk that became an adventure.');
}
assert.equal(copies.size, 7, 'Every voice changes actual narration');
await page.getByRole('button', { name: 'The cover', exact: true }).click();
for (const look of ['Editorial','Scrapbook','Afterhours','Golden','Blueprint','Pop','Cinema']) {
  await page.locator('.edition-look-grid button').filter({ has: page.locator('b', { hasText: new RegExp(`^${look}$`) }) }).click();
  await expect(page.locator('#style-preview .story-page')).toHaveClass(new RegExp(`theme-${look.toLowerCase()}`));
  await page.locator('#style-preview').screenshot({ path: `${out}/look-${look.toLowerCase()}.png` });
}
await page.screenshot({ path: `${out}/style-desktop.png`, fullPage: true });
// Arrow controls and keyboard navigation are alternatives to swiping.
await page.getByRole('button', { name: 'Next look', exact: true }).click();
await expect(page.locator('#style-preview .story-page')).toHaveClass(/theme-editorial/);
await page.locator('.edition-look-grid button').first().focus();
await page.keyboard.press('ArrowRight');
await expect(page.locator('.edition-look-grid button').nth(1)).toBeFocused();
await expect(page.locator('#style-preview .story-page')).toHaveClass(/theme-scrapbook/);
for (const width of [820, 390, 320]) {
  await page.setViewportSize({ width, height: 900 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.screenshot({ path: `${out}/style-${width}.png`, fullPage: true });
  await page.getByRole('button', { name: '2 Collect', exact: true }).click();
  await prompt.click();
  await expect(page.getByLabel('Your memory', { exact: true })).toBeFocused();
  const bounds = await page.getByRole('dialog').boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
  assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 901);
  await page.screenshot({ path: `${out}/memory-dialog-${width}.png` });
  await page.keyboard.press('Escape');
  await expect(prompt).toBeFocused();
  await page.getByRole('button', { name: '4 Style', exact: true }).click();
}
// Live motion preference and real touch gestures on the preview + bottom sheet.
await page.setViewportSize({ width: 390, height: 844 });
await page.emulateMedia({ reducedMotion: 'no-preference' });
await page.getByRole('button', { name: 'The cover', exact: true }).click();
await page.locator('.style-preview-paper').scrollIntoViewIfNeeded();
const cdp = await page.context().newCDPSession(page);
async function swipe(x1, y1, x2, y2) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] });
  for (let i=1;i<=6;i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x:x1+(x2-x1)*i/6,y:y1+(y2-y1)*i/6 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const r = await page.locator('.style-preview-paper').boundingBox();
const before = await page.locator('#style-preview .story-page').getAttribute('class');
await swipe(r.x+r.width-30, Math.max(80,r.y+90), r.x+25, Math.max(80,r.y+90));
await expect(page.locator('#style-preview .story-page')).not.toHaveAttribute('class', before);
await page.getByRole('button', { name: '2 Collect', exact: true }).click();
await prompt.click();
await expect(page.getByRole('dialog')).toBeVisible();
await page.waitForTimeout(450);
const grip = await page.locator('.memory-sheet-grip').boundingBox();
await swipe(195, grip.y+12, 195, grip.y+105);
await expect(page.getByRole('dialog')).toHaveCount(0);
await page.emulateMedia({ reducedMotion: 'reduce' });
assert.deepEqual(errors, []);
await browser.close();
console.log('Seven looks/voices, authored copy preservation, focused memory editing, repeated taps, focus restoration, responsive dialogs, keyboard look selection, touch swipe and swipe-to-close passed.');
