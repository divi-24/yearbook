import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
const image = await page.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 400;
  const x = c.getContext("2d");
  x.fillStyle = "white";
  x.fillRect(0, 0, 900, 400);
  x.fillStyle = "black";
  x.font = "bold 65px Arial";
  x.fillText("MY 2026 RECAP", 50, 100);
  x.fillText("42860 minutes", 50, 220);
  return c.toDataURL().split(",")[1];
});
await page.getByRole("button", { name: "Build my year" }).first().click();
await page.getByRole("button",{name:"Skip for now"}).click();
await page.getByRole("tab",{name:/App recaps/}).click();
await page.getByRole("tab", { name: "Screenshots" }).click();
await page
  .getByLabel("Upload screenshots")
  .setInputFiles({
    name: "recap.png",
    mimeType: "image/png",
    buffer: Buffer.from(image, "base64"),
  });
await page.getByRole("button", { name: "Extract text" }).click();
await page.getByLabel("Extracted text").waitFor({ timeout: 120000 });
const text = await page.getByLabel("Extracted text").inputValue();
console.log("OCR result", text);
assert.match(text, /42860/);
await page.getByRole("button", { name: /\+ 42860 minutes/ }).click();
await page.getByRole("button", { name: "Shape my chapters" }).click();
await page.getByRole("tab",{name:/App highlights/}).click();
assert.equal(
  await page.getByLabel("I’ve checked this highlight").isChecked(),
  false,
);
await page.getByLabel("I’ve checked this highlight").check();
await page.getByLabel("Label", { exact: true }).fill("Listening time");
await page.getByRole("button", { name: "Choose your style" }).click();
console.log("OCR review passed; errors", errors);
await browser.close();
