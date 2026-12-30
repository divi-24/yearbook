import type { Book } from "../../lib/validation/schema";

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function downloadJSON(book: Book) {
  downloadBlob(new Blob([JSON.stringify(book, null, 2)], { type: "application/json" }), `yearbook-${book.year}.json`);
}
