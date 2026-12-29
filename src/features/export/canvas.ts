import {
  accentColor,
  type Book,
  type Highlight,
} from "../../lib/validation/schema";
import { chapters, captionFor, type Chapter } from "../../lib/story-templates";
import { decodePhoto } from "../../lib/images";
export type Format = "story" | "square" | "poster";
export type ExportCard = {
  id: string;
  chapterId: string;
  kind: Chapter["kind"] | "fact";
  title: string;
  label: string;
  body: string;
  caption: string;
  photo?: string;
  highlight?: Highlight;
};
export function exportCards(book: Book): ExportCard[] {
  return chapters(book).flatMap<ExportCard>((c) => {
    const common = {
      chapterId: c.id,
      kind: c.kind,
      label:
        c.kind === "quest"
          ? "SIDE QUEST"
          : c.kind === "achievement"
            ? "PERSONAL MILESTONE"
            : c.kind.toUpperCase(),
      body: c.subtitle,
      caption: "",
    };
    if (c.highlights.length)
      return c.highlights.map((h, i) => ({
        ...common,
        id: `fact:${h.id}`,
        kind: "fact" as const,
        title: `${h.value}${h.unit ? " " + h.unit : ""}`,
        label: `${h.source} / ${h.label}`,
        body: captionFor(book, h),
        highlight: h,
        caption: c.subtitle,
      }));
    if (c.memories.length)
      return c.memories.map((m) => ({
        ...common,
        id: `memory:${m.id}`,
        title: c.title,
        photo: m.photo,
        body: m.text,
        caption: c.subtitle,
      }));
    if (c.achievements.length)
      return c.achievements.map((a, i) => ({
        ...common,
        id: `milestone:${i}`,
        title: a,
        label: c.title,
        body: c.subtitle,
      }));
    return [
      {
        ...common,
        id: c.id,
        title: c.title,
        label:
          c.kind === "cover"
            ? "A LIFE IN CHAPTERS"
            : c.kind === "closing"
              ? "TO BE CONTINUED"
              : c.kind.toUpperCase(),
        photo: c.kind === "cover" ? book.profile.avatar?.image : undefined,
      },
    ];
  });
}
const font = (size: number, weight = 500) =>
  `${weight} ${size}px "Inter Variable", sans-serif`;
/** Grapheme-aware wrapping also works for words without spaces and bundled Greek/Cyrillic. */
export function linesFor(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    const parts = Array.from(
      new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
        paragraph,
      ),
      (s) => s.segment,
    );
    for (const char of parts) {
      if (ctx.measureText(line + char).width > width && line) {
        const at = line.lastIndexOf(" ");
        if (at > 0) {
          lines.push(line.slice(0, at));
          line = line.slice(at + 1) + char;
        } else {
          lines.push(line);
          line = char;
        }
      } else line += char;
    }
    lines.push(line.trimEnd());
  }
  return lines;
}
function textBox(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  weight = 500,
  min = 22,
) {
  let chosen = size,
    lines: string[] = [];
  for (; chosen >= min; chosen -= 2) {
    ctx.font = font(chosen, weight);
    lines = linesFor(ctx, text, w);
    if (lines.length * chosen * 1.22 <= h) break;
  }
  chosen = Math.max(min, chosen);
  ctx.font = font(chosen, weight);
  lines = linesFor(ctx, text, w);
  const max = Math.max(1, Math.floor(h / (chosen * 1.22)));
  ctx.textBaseline = "top";
  lines.slice(0, max).forEach((line, i) => {
    if (i === max - 1 && lines.length > max) {
      while (ctx.measureText(line + "…").width > w)
        line = Array.from(line).slice(0, -1).join("");
      line = line.trimEnd() + "…";
    }
    ctx.fillText(line, x, y + i * chosen * 1.22);
  });
  return Math.min(max, lines.length) * chosen * 1.22;
}
function photo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  crop?: Book["profile"]["avatar"],
) {
  const zoom = crop?.zoom || 1;
  const scale = Math.max(w / img.width, h / img.height) * zoom;
  const sw = w / scale,
    sh = h / scale;
  const sx = ((img.width - sw) * (crop?.x ?? 50)) / 100,
    sy = ((img.height - sh) * (crop?.y ?? 50)) / 100;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function palette(b: Book) {
  const dark = b.theme === "afterhours";
  return {
    bg: dark ? "#17191c" : b.theme === "scrapbook" ? "#f0e5d3" : "#f7f3ea",
    ink: dark ? "#faf8ef" : "#151515",
    accent: accentColor(b),
    card: dark ? "#22262a" : b.theme === "scrapbook" ? "#fffbef" : "#eeeadf",
    line: dark ? "#606567" : "#bcb9ae",
  };
}
export async function renderExport(
  book: Book,
  format: Format,
  selectedIds?: string[],
) {
  let cards = exportCards(book);
  if (selectedIds) cards = cards.filter((c) => selectedIds.includes(c.id));
  if (!cards.length) throw Error("Select at least one visible card to export.");
  if (format !== "poster") cards = cards.slice(0, 1);
  const glyphs = [
    ...new Set(
      Array.from(
        book.name +
          book.profile.word +
          book.profile.description +
          book.profile.interests.join("") +
          cards.map((c) => c.title + c.body + c.caption + c.label).join(""),
      ),
    ),
  ].join("");
  await Promise.all(
    [500, 750, 850, 900].map((weight) =>
      document.fonts.load(`${weight} 24px "Inter Variable"`, glyphs),
    ),
  );
  await document.fonts.ready;
  const images = new Map<string, HTMLImageElement>();
  await Promise.all(
    [...new Set(cards.flatMap((c) => (c.photo ? [c.photo] : [])))].map(
      async (src) => {
        try {
          images.set(src, await decodePhoto(src));
        } catch {
          throw Error(
            "A photo could not be decoded. Remove or replace it before exporting.",
          );
        }
      },
    ),
  );
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas export is unavailable.");
  const p = palette(book);
  const posterLayouts = cards.map((c) => {
    const titleSize = c.kind === "fact" && c.title.length < 60 ? 48 : 34;
    ctx.font = font(titleSize, 850);
    const titleHeight = linesFor(ctx, c.title, 412).length * titleSize * 1.22;
    const body =
      c.body +
      (c.kind === "cover"
        ? `\n${book.profile.interests.join(" · ")}${book.profile.word ? "\nWord of the year: " + book.profile.word : ""}`
        : "");
    ctx.font = font(24);
    const bodyHeight = linesFor(ctx, body, 412).length * 24 * 1.22;
    ctx.font = font(22);
    const captionHeight = c.caption
      ? linesFor(ctx, c.caption, 412).length * 22 * 1.22
      : 0;
    return {
      titleSize,
      titleHeight,
      bodyHeight,
      captionHeight,
      body,
      height: Math.ceil(
        110 +
          titleHeight +
          25 +
          (c.photo ? 300 : 0) +
          bodyHeight +
          20 +
          captionHeight +
          35,
      ),
    };
  });
  const posterHeights = posterLayouts.map((l) => l.height);
  const rowHeights: number[] = [];
  for (let i = 0; i < cards.length; i += 2)
    rowHeights.push(Math.max(posterHeights[i], posterHeights[i + 1] || 0));
  canvas.height =
    format === "square"
      ? 1080
      : format === "story"
        ? 1920
        : Math.max(
            1400,
            430 + rowHeights.reduce((a, b) => a + b + 28, 0) + 130,
          );
  if (canvas.height > 30000)
    throw Error(
      "This selection is too tall for a reliable poster. Select fewer chapters and export in parts.",
    );
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, 1080, canvas.height);
  ctx.fillStyle = p.ink;
  ctx.font = font(32, 850);
  ctx.textBaseline = "top";
  ctx.fillText("✱ yearbook", 72, 52);
  ctx.font = font(22, 600);
  ctx.textAlign = "right";
  ctx.fillText(`${book.year} / PERSONAL EDITION`, 1008, 60);
  ctx.textAlign = "left";
  ctx.strokeStyle = p.line;
  ctx.beginPath();
  ctx.moveTo(72, 112);
  ctx.lineTo(1008, 112);
  ctx.stroke();
  if (format === "poster") {
    ctx.fillStyle = p.accent;
    textBox(
      ctx,
      `${book.name || "My"} ${book.year}`,
      72,
      154,
      936,
      165,
      76,
      900,
      42,
    );
    ctx.fillStyle = p.ink;
    textBox(
      ctx,
      book.profile.description || "A collection of the things that mattered.",
      72,
      325,
      936,
      65,
      27,
      500,
      22,
    );
    let y = 430;
    cards.forEach((c, i) => {
      const x = i % 2 === 0 ? 64 : 554;
      const h = posterHeights[i];
      const layout = posterLayouts[i];
      ctx.fillStyle = p.card;
      ctx.fillRect(x, y, 462, h);
      ctx.fillStyle = p.accent;
      ctx.fillRect(x, y, 462, 6);
      ctx.fillStyle = p.ink;
      ctx.font = font(17, 700);
      textBox(
        ctx,
        `${String(i + 1).padStart(2, "0")} / ${c.label}`,
        x + 25,
        y + 28,
        412,
        65,
        17,
        700,
        15,
      );
      let cursor = y + 110;
      cursor +=
        textBox(
          ctx,
          c.title,
          x + 25,
          cursor,
          412,
          layout.titleHeight + 2,
          layout.titleSize,
          850,
          26,
        ) + 25;
      if (c.photo) {
        const image = images.get(c.photo)!;
        photo(
          ctx,
          image,
          x + 25,
          cursor,
          412,
          275,
          c.kind === "cover" ? book.profile.avatar : undefined,
        );
        cursor += 300;
      }
      ctx.fillStyle = p.ink;
      cursor +=
        textBox(
          ctx,
          layout.body,
          x + 25,
          cursor,
          412,
          layout.bodyHeight + 2,
          24,
          500,
          22,
        ) + 20;
      if (c.caption)
        textBox(
          ctx,
          c.caption,
          x + 25,
          cursor,
          412,
          layout.captionHeight + 2,
          22,
          500,
          20,
        );
      if (i % 2 === 1 || i === cards.length - 1)
        y += rowHeights[Math.floor(i / 2)] + 28;
    });
  } else {
    const c = cards[0],
      square = format === "square";
    ctx.fillStyle = p.accent;
    textBox(ctx, c.label, 72, 154, 936, 72, 22, 750, 20);
    if (c.kind === "cover") {
      ctx.fillStyle = p.ink;
      textBox(
        ctx,
        c.title,
        72,
        245,
        936,
        square ? 245 : 340,
        square ? 92 : 120,
        900,
        48,
      );
      ctx.fillStyle = p.ink;
      textBox(
        ctx,
        c.body,
        72,
        square ? 510 : 620,
        936,
        square ? 110 : 180,
        square ? 34 : 42,
        500,
        28,
      );
      const artY = square ? 670 : 940,
        artSize = square ? 245 : 430;
      if (c.photo) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(540, artY + artSize / 2, artSize / 2, 0, Math.PI * 2);
        ctx.clip();
        photo(
          ctx,
          images.get(c.photo)!,
          540 - artSize / 2,
          artY,
          artSize,
          artSize,
          book.profile.avatar,
        );
        ctx.restore();
      } else {
        ctx.fillStyle = p.accent;
        ctx.font = font(artSize, 850);
        ctx.textAlign = "center";
        ctx.fillText("✱", 540, artY - 25);
        ctx.textAlign = "left";
      }
      if (book.profile.word) {
        ctx.fillStyle = p.accent;
        textBox(
          ctx,
          "WORD OF THE YEAR",
          72,
          square ? 720 : 1490,
          square ? 210 : 936,
          45,
          18,
          750,
          18,
        );
        ctx.fillStyle = p.ink;
        textBox(
          ctx,
          book.profile.word,
          72,
          square ? 765 : 1550,
          square ? 220 : 936,
          square ? 130 : 100,
          square ? 36 : 66,
          850,
          24,
        );
      }
      ctx.fillStyle = p.ink;
      textBox(
        ctx,
        book.profile.interests.join("  ·  "),
        72,
        square ? 935 : 1740,
        936,
        70,
        22,
        600,
        20,
      );
    } else if (c.kind === "fact") {
      ctx.fillStyle = p.accent;
      textBox(
        ctx,
        c.title,
        72,
        square ? 300 : 390,
        936,
        square ? 350 : 610,
        c.title.length > 65 ? 66 : square ? 108 : 140,
        900,
        40,
      );
      ctx.fillStyle = p.ink;
      textBox(
        ctx,
        c.body,
        72,
        square ? 740 : 1150,
        936,
        square ? 180 : 360,
        square ? 36 : 48,
        500,
        28,
      );
      if (c.caption)
        textBox(
          ctx,
          c.caption,
          72,
          square ? 930 : 1620,
          936,
          square ? 65 : 160,
          24,
          500,
          20,
        );
    } else {
      ctx.fillStyle = p.ink;
      const titleHeight = square ? 160 : 240;
      textBox(
        ctx,
        c.title,
        72,
        240,
        936,
        titleHeight,
        square ? 64 : 88,
        850,
        40,
      );
      let bodyY = square ? 445 : 560;
      if (c.photo) {
        const height = square ? 280 : 550;
        photo(ctx, images.get(c.photo)!, 72, bodyY, 936, height);
        bodyY += height + 32;
      }
      ctx.fillStyle = p.ink;
      const bottom = square ? 940 : 1740;
      const captionReserve = c.caption ? (square ? 75 : 130) : 0;
      textBox(
        ctx,
        c.body,
        72,
        bodyY,
        936,
        c.kind === "closing"
          ? square
            ? 180
            : 340
          : Math.max(90, bottom - bodyY - captionReserve),
        square ? 32 : 42,
        500,
        square ? 24 : 28,
      );
      if (c.caption)
        textBox(
          ctx,
          c.caption,
          72,
          bottom - captionReserve + 10,
          936,
          captionReserve,
          24,
          500,
          22,
        );
      if (c.kind === "closing") {
        ctx.fillStyle = p.accent;
        ctx.font = font(square ? 180 : 330, 850);
        ctx.textAlign = "center";
        ctx.fillText("↗", 540, square ? 650 : 1050);
        ctx.textAlign = "left";
      }
    }
  }
  ctx.fillStyle = p.ink;
  ctx.font = font(18, 650);
  ctx.textBaseline = "top";
  ctx.fillText("A YEAR TO COME BACK TO.", 72, canvas.height - 58);
  ctx.textAlign = "right";
  ctx.fillText("MADE WITH YEARBOOK ↗", 1008, canvas.height - 58);
  ctx.textAlign = "left";
  return canvas;
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function downloadJSON(book: Book) {
  downloadBlob(
    new Blob([JSON.stringify(book, null, 2)], { type: "application/json" }),
    `yearbook-${book.year}.json`,
  );
}
