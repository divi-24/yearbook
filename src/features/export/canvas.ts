import type { Book } from "../../lib/validation/schema";
import { caption } from "../../lib/story-templates";
export type Format = "story" | "square" | "poster";
export async function renderExport(book: Book, format: Format) {
  await document.fonts.ready;
  const facts = book.highlights.filter(
    (h) => h.confirmed && h.visible && h.year === book.year,
  );
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  const headerHeight = 650;
  const rowHeight = 490;
  const milestoneHeight = book.milestones.filter(Boolean).length * 100;
  canvas.height =
    format === "square"
      ? 1080
      : format === "story"
        ? 1920
        : Math.max(
            1920,
            headerHeight + facts.length * rowHeight + milestoneHeight + 230,
          );
  if (canvas.height > 60000)
    throw Error(
      "This poster is too tall. Hide some highlights or use Story export.",
    );
  const ctx = canvas.getContext("2d")!;
  const dark = book.theme === "afterhours";
  const bg = dark
    ? "#18191d"
    : book.theme === "scrapbook"
      ? "#f4e4cb"
      : "#f7f3ea";
  const ink = dark ? "#f7f3ea" : "#111111";
  const accent = dark ? "#d9ff43" : "#173bff";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, canvas.height);
  const font = (s: number, w = 700) =>
    `${w} ${s}px "Inter Variable", sans-serif`;
  function wrap(
    text: string,
    x: number,
    y: number,
    width: number,
    size: number,
    weight = 700,
    maxLines = 100,
  ) {
    ctx.font = font(size, weight);
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      let parts = [word];
      if (ctx.measureText(word).width > width) {
        parts = [];
        let part = "";
        for (const char of word) {
          if (ctx.measureText(part + char).width > width) {
            parts.push(part);
            part = "";
          }
          part += char;
        }
        if (part) parts.push(part);
      }
      for (const part of parts) {
        if (
          ctx.measureText(line + (line ? " " : "") + part).width > width &&
          line
        ) {
          lines.push(line);
          line = part;
        } else line += (line ? " " : "") + part;
      }
    }
    if (line) lines.push(line);
    lines
      .slice(0, maxLines)
      .forEach((l, i) =>
        ctx.fillText(
          i === maxLines - 1 && lines.length > maxLines
            ? l.slice(0, -2) + "…"
            : l,
          x,
          y + i * size * 1.15,
        ),
      );
    return Math.min(lines.length, maxLines) * size * 1.15;
  }
  ctx.fillStyle = ink;
  ctx.font = font(36, 800);
  ctx.fillText("✱ yearbook", 64, 85);
  ctx.font = font(24);
  ctx.fillText(String(book.year), 930, 85);
  ctx.strokeStyle = ink;
  ctx.beginPath();
  ctx.moveTo(64, 120);
  ctx.lineTo(1016, 120);
  ctx.stroke();
  ctx.fillStyle = ink;
  wrap(`${book.name || "Your"} ${book.year}`, 64, 225, 950, 68, 900, 2);
  ctx.fillStyle = accent;
  wrap("Quite a year.", 64, 390, 950, 100, 900, 1);
  ctx.fillStyle = ink;
  ctx.font = font(27, 500);
  ctx.fillText("All the little things. One very you story.", 64, 465);
  const max = format === "square" ? 1 : format === "story" ? 3 : facts.length;
  const shown = facts.slice(0, max);
  let y = format === "square" ? 550 : 600;
  for (const h of shown) {
    ctx.fillStyle = accent;
    ctx.fillRect(64, y - 22, 6, format === "poster" ? 390 : 280);
    ctx.fillStyle = ink;
    wrap(`${h.source} / ${h.label}`, 94, y + 9, 880, 23, 700, 2);
    let next = y + 90;
    next += wrap(
      `${h.value}${h.unit ? " " + h.unit : ""}`,
      94,
      next,
      880,
      h.value.length > 80
        ? 36
        : h.value.length > 45
          ? 44
          : format === "poster"
            ? 64
            : 56,
      900,
      3,
    );
    ctx.fillStyle = ink;
    wrap(caption(h, book.tone), 94, next + 30, 880, 25, 500, 3);
    y += format === "poster" ? rowHeight : 360;
  }
  if (format === "poster") {
    book.milestones.filter(Boolean).forEach((m) => {
      ctx.fillStyle = ink;
      y += wrap("• " + m, 64, y, 950, 30, 600, 2) + 25;
    });
  }
  if (!facts.length) {
    ctx.fillStyle = accent;
    ctx.font = font(250, 900);
    ctx.fillText("✱", 390, 850);
  }
  ctx.fillStyle = ink;
  ctx.font = font(23, 600);
  ctx.fillText(
    `${format !== "poster" && facts.length > max ? `${max} of ${facts.length} highlights · ` : ""}Made with Yearbook. Made for you.`,
    64,
    canvas.height - 65,
  );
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
