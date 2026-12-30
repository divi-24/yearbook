import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { getFontEmbedCSS, toCanvas } from "html-to-image";
import type { Book } from "../../lib/validation/schema";
import { chapters, type Chapter } from "../../lib/story-templates";
import StoryPage from "../yearbook/StoryPage";
import { SHEET_WIDTH } from "../yearbook/StorySheet";

export { downloadBlob } from "./download";

function checkCancelled(signal?: AbortSignal) {
  signal?.throwIfAborted();
}

/** Capture the same DOM, styles, fonts, and cropped photos used by Read. */
export async function renderPage(
  book: Book,
  chapter: Chapter,
  index: number,
  total: number,
  signal?: AbortSignal,
) {
  checkCancelled(signal);
  const host = document.createElement("div");
  host.className = "story-sheet export-render-host";
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  document.body.append(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(<StoryPage book={book} chapter={chapter} index={index} total={total} />));
    await document.fonts.ready;
    const node = host.firstElementChild as HTMLElement;
    await Promise.all(Array.from(node.querySelectorAll("img"), (img) => img.decode()));
    checkCancelled(signal);
    const height = Math.ceil(node.getBoundingClientRect().height);
    // Keep long chapters inside mobile canvas limits without dropping content.
    const pixelRatio = Math.min(2, 8192 / height, Math.sqrt(16_000_000 / (SHEET_WIDTH * height)));
    const fontEmbedCSS = await getFontEmbedCSS(node);
    const canvas = await toCanvas(node, {
      width: SHEET_WIDTH,
      height,
      pixelRatio,
      fontEmbedCSS,
      skipAutoScale: true,
      style: { margin: "0", boxShadow: "none", transform: "none" },
    });
    checkCancelled(signal);
    return canvas;
  } finally {
    root.unmount();
    host.remove();
  }
}

export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => blob ? resolve(blob) : reject(new Error("The image could not be saved. Please try again.")),
    "image/png",
  ));
}

export async function renderYearbookPDF(
  book: Book,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
) {
  const pages = chapters(book);
  if (!pages.length) throw new Error("Show at least one chapter before downloading your yearbook.");
  const { jsPDF } = await import("jspdf");
  let pdf: InstanceType<typeof jsPDF> | undefined;
  for (let index = 0; index < pages.length; index++) {
    checkCancelled(signal);
    onProgress(index, pages.length);
    const canvas = await renderPage(book, pages[index], index, pages.length, signal);
    // Custom page dimensions preserve each complete chapter, including long notes.
    const width = Math.min(270, 14_000 * canvas.width / canvas.height);
    const height = width * canvas.height / canvas.width;
    if (!pdf) {
      pdf = new jsPDF({ unit: "pt", format: [width, height], compress: true });
      pdf.setProperties({ title: `${book.name || "Your"} ${book.year} Yearbook`, creator: "Yearbook" });
    } else pdf.addPage([width, height], "portrait");
    pdf.addImage(canvas, "PNG", 0, 0, width, height, undefined, "FAST");
    canvas.width = 0;
    canvas.height = 0;
    onProgress(index + 1, pages.length);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  checkCancelled(signal);
  return pdf!.output("blob");
}
