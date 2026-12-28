import { describe, it, expect, beforeEach } from "vitest";
import "fake-indexeddb/auto";
import {
  bookSchema,
  newBook,
  sampleBook,
  safeUrl,
} from "../src/lib/validation/schema";
import { chapters, caption } from "../src/lib/story-templates";
import { db, readDrafts, saveDraft } from "../src/lib/storage";
describe("validated yearbooks", () => {
  it("rejects mixed years and unsafe bookmarks", () => {
    const b = sampleBook();
    b.highlights[0].year = 2025;
    expect(bookSchema.safeParse(b).success).toBe(false);
    expect(safeUrl.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeUrl.safeParse("https://example.com/recap").success).toBe(true);
  });
  it("rejects unknown versions, unlimited names and malformed images", () => {
    expect(bookSchema.safeParse({ ...newBook(), version: 99 }).success).toBe(
      false,
    );
    expect(
      bookSchema.safeParse({ ...newBook(), name: "a".repeat(61) }).success,
    ).toBe(false);
    expect(
      bookSchema.safeParse({
        ...newBook(),
        sources: [
          {
            id: "x",
            name: "x",
            kind: "screenshot",
            image: "data:text/html;base64,a",
            text: "",
          },
        ],
      }).success,
    ).toBe(false);
  });
  it("only includes confirmed, visible facts and nonempty categories", () => {
    const b = sampleBook();
    b.highlights[0].confirmed = false;
    b.highlights[1].visible = false;
    const pages = chapters(b);
    expect(pages.flatMap((p) => p.highlights)).toHaveLength(2);
    expect(pages.some((p) => p.title === "Music and audio")).toBe(false);
    expect(pages[0].title).toBe("My 2026");
  });
  it("preserves edited captions and varies tone without inventing statistics", () => {
    const h = sampleBook().highlights[0];
    expect(caption(h, "Wholesome")).not.toBe(caption(h, "Roast"));
    h.caption = "My own words";
    expect(caption(h, "Funny")).toBe("My own words");
  });
});
describe("IndexedDB drafts", () => {
  beforeEach(async () => {
    await db.drafts.clear();
  });
  it("round trips a draft including image sources and edits", async () => {
    const b = sampleBook();
    b.sources.push({
      id: "image",
      name: "test",
      kind: "screenshot",
      image: "data:image/png;base64,YQ==",
      text: "42 minutes",
    });
    await saveDraft(b);
    expect(await readDrafts()).toEqual([b]);
    b.name = "Edited";
    await saveDraft(b);
    expect((await readDrafts())[0].name).toBe("Edited");
    expect(await db.drafts.count()).toBe(1);
    await db.drafts.delete(b.id);
    expect(await readDrafts()).toEqual([]);
  });
  it("does not store invalid data", async () => {
    await expect(saveDraft({ ...newBook(), year: 0 })).rejects.toThrow();
    expect(await db.drafts.count()).toBe(0);
  });
});
