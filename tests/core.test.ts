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

describe("v2 personal editions", () => {
  it("migrates v1 JSON without changing existing facts or source images", () => {
    const {
      profile,
      memories,
      chapterOrder,
      chapterEdits,
      gameMode,
      ...original
    } = sampleBook();
    const legacy = { ...original, version: 1 };
    const result = bookSchema.parse(legacy);
    expect(result.version).toBe(2);
    expect(result.id).toBe(legacy.id);
    expect(result.highlights).toEqual(legacy.highlights);
    expect(result.profile.accent).toBe("cobalt");
    expect(result.memories).toEqual([]);
    expect(result.gameMode).toBe(false);
  });
  it("migrates persisted v1 drafts on read and writes v2 on the next save", async () => {
    await db.drafts.clear();
    const { profile, memories, chapterOrder, chapterEdits, gameMode, ...base } =
      newBook();
    await db.table("drafts").put({ ...base, version: 1 });
    const [restored] = await readDrafts();
    expect(restored.version).toBe(2);
    await saveDraft(restored);
    expect((await db.drafts.get(restored.id))?.version).toBe(2);
  });
  it("round trips profile, crop, photos, chapter edits and presentation settings", () => {
    const b = newBook();
    b.profile = {
      description: "A slower year.",
      word: "余白",
      interests: ["Reading"],
      accent: "forest",
      openingNote: "Dear future me",
      avatar: { image: "data:image/jpeg;base64,YQ==", x: 23, y: 74, zoom: 1.8 },
    };
    b.memories = [
      {
        id: "m",
        prompt: "quest",
        title: "A detour",
        text: "Walked somewhere new.",
        photo: "data:image/jpeg;base64,YQ==",
        caption: "Sunday",
        visible: true,
      },
    ];
    b.gameMode = true;
    b.chapterOrder = ["memory:m", "cover", "closing"];
    b.chapterEdits = [
      {
        id: "memory:m",
        title: "The scenic route",
        subtitle: "An afternoon to keep.",
        hidden: false,
      },
    ];
    expect(bookSchema.parse(JSON.parse(JSON.stringify(b)))).toEqual(b);
  });
  it("creates personal-only chapters, ignores blank/hidden memories and never invents achievements", () => {
    const b = newBook();
    b.memories = [
      {
        id: "one",
        prompt: "quest",
        title: "A side quest",
        text: "Found a bookshop.",
        caption: "",
        visible: true,
      },
      {
        id: "empty",
        prompt: "proud",
        title: "",
        text: "",
        caption: "",
        visible: true,
      },
      {
        id: "hidden",
        prompt: "proud",
        title: "Secret",
        text: "Hidden",
        caption: "",
        visible: false,
      },
    ];
    const result = chapters(b);
    expect(result.map((c) => c.kind)).toEqual(["cover", "quest", "closing"]);
    expect(result.some((c) => c.kind === "achievement")).toBe(false);
  });
  it("respects chapter order, renamed copy, visibility and explicit achievements", () => {
    const b = newBook();
    b.milestones = ["Finished my first project"];
    b.chapterOrder = ["milestones", "cover", "closing"];
    b.chapterEdits = [
      {
        id: "milestones",
        title: "Made by me",
        subtitle: "My own caption",
        hidden: false,
      },
      { id: "cover", hidden: true },
    ];
    const result = chapters(b);
    expect(result.map((c) => c.id)).toEqual(["milestones", "closing"]);
    expect(result[0].title).toBe("Made by me");
    expect(result[0].achievements).toEqual(["Finished my first project"]);
    expect(chapters(b, true)).toHaveLength(3);
  });
  it("rejects invalid crops, unsafe photos and duplicate memory IDs", () => {
    const b = newBook();
    expect(
      bookSchema.safeParse({
        ...b,
        profile: {
          ...b.profile,
          avatar: {
            image: "data:image/jpeg;base64,YQ==",
            x: 200,
            y: 50,
            zoom: 1,
          },
        },
      }).success,
    ).toBe(false);
    const m = {
      id: "m",
      prompt: "remember",
      title: "",
      text: "A memory",
      caption: "",
      visible: true,
    };
    expect(bookSchema.safeParse({ ...b, memories: [m, m] }).success).toBe(
      false,
    );
    expect(
      bookSchema.safeParse({
        ...b,
        memories: [{ ...m, photo: "https://example.com/photo.jpg" }],
      }).success,
    ).toBe(false);
  });
});

import { themeIds, toneIds } from "../src/lib/edition-presets";
import { openMemoryPrompt } from "../src/lib/memory-prompts";
import { prompts } from "../src/lib/validation/schema";

describe("looks and voices", () => {
  it("persists every look and voice without breaking older editions", async () => {
    for (const theme of themeIds) {
      for (const tone of toneIds) {
        const b = { ...newBook(), theme, tone };
        expect(bookSchema.parse(JSON.parse(JSON.stringify(b)))).toEqual(b);
      }
    }
    const b = { ...newBook(), theme: "cinema" as const, tone: "Poetic" as const };
    await saveDraft(b);
    expect((await readDrafts()).find((draft) => draft.id === b.id)).toEqual(b);
  });
  it("changes every prompt's generated copy, cover, recap and ending for all seven voices", () => {
    const b = sampleBook();
    b.profile.description = "";
    b.memories = Object.keys(prompts).map((prompt, i) => ({ id: `voice-${i}`, prompt: prompt as keyof typeof prompts, title: "", text: "My real memory.", caption: "", visible: true }));
    const editions = toneIds.map((tone) => chapters({ ...b, tone }));
    for (const id of ["cover", "closing", ...b.memories.map((m) => `memory:${m.id}`)]) {
      expect(new Set(editions.map((pages) => pages.find((p) => p.id === id)!.subtitle)).size).toBe(toneIds.length);
    }
    expect(new Set(toneIds.map((tone) => caption(b.highlights[0], tone))).size).toBe(toneIds.length);
    for (const tone of toneIds) {
      const pages = chapters({ ...b, tone });
      expect(pages.flatMap((p) => p.memories).map((m) => m.text)).toEqual(b.memories.map((m) => m.text));
      expect(pages.flatMap((p) => p.highlights)).toEqual(b.highlights);
    }
  });
  it("keeps authored titles, captions, notes and overrides while changing the generated narration", () => {
    const b = sampleBook();
    b.profile.description = "My own cover line.";
    b.chapterEdits = [{ id: "closing", title: "A custom ending", subtitle: "Exactly my words", hidden: false }];
    const original = JSON.stringify(b);
    const narrations = new Set();
    for (const tone of toneIds) {
      const pages = chapters({ ...b, tone });
      expect(pages[0].subtitle).toBe("My own cover line.");
      narrations.add(pages[0].narration);
      expect(pages.find((p) => p.id === "closing")?.subtitle).toBe("Exactly my words");
      for (const m of b.memories) {
        const page = pages.find((p) => p.id === `memory:${m.id}`)!;
        expect(page.title).toBe(m.title);
        expect(page.subtitle).toBe(m.caption);
        expect(page.memories[0]).toEqual(m);
      }
    }
    expect(narrations.size).toBe(7);
    expect(JSON.stringify(b)).toBe(original);
  });
});
describe("one memory per prompt", () => {
  it("repeated activation reuses the same ID and doesn't append blanks", () => {
    const first = openMemoryPrompt([], "quest");
    const second = openMemoryPrompt(first.memories, "quest");
    const third = openMemoryPrompt(second.memories, "quest");
    expect(third.memory.id).toBe(first.memory.id);
    expect(third.memories).toHaveLength(1);
    expect(third.created).toBe(false);
    expect(openMemoryPrompt(third.memories, "first").memories).toHaveLength(2);
  });
  it("reopens an existing written memory and retains legacy duplicates without data loss", () => {
    const blank = openMemoryPrompt([], "remember").memory;
    const written = { ...blank, id: "written", text: "Keep this, please." };
    const result = openMemoryPrompt([blank, written], "remember");
    expect(result.memory).toEqual(written);
    expect(result.memories).toEqual([blank, written]);
  });
});
