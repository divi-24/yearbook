import Dexie, { type Table } from "dexie";
import { bookSchema, type Book } from "../validation/schema";
export class YearbookDB extends Dexie {
  drafts!: Table<Book, string>;
  constructor(name = "yearbook-local") {
    super(name);
    this.version(1).stores({ drafts: "id,updatedAt" });
  }
}
export const db = new YearbookDB();
export async function saveDraft(book: Book) {
  await db.drafts.put(bookSchema.parse(book));
}
export async function readDrafts() {
  return (await db.drafts.orderBy("updatedAt").reverse().toArray()).map((b) =>
    bookSchema.parse(b),
  );
}
