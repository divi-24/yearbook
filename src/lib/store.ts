import { create } from "zustand";
import { newBook, type Book } from "./validation/schema";
type State = {
  book: Book;
  sample: boolean;
  screen:
    "home" | "personal" | "collect" | "review" | "themes" | "viewer" | "export";
  notice: string;
  undoAction: (() => void) | null;
  offerUndo: (notice: string, action: () => void) => void;
  undo: () => void;
  setBook: (book: Book, sample?: boolean) => void;
  patch: (patch: Partial<Book>) => void;
  go: (screen: State["screen"]) => void;
  notify: (notice: string) => void;
};
export const useBook = create<State>((set, get) => ({
  book: newBook(),
  sample: false,
  screen: "home",
  notice: "",
  undoAction: null,
  offerUndo: (notice, undoAction) => set({ notice, undoAction }),
  undo: () => {
    get().undoAction?.();
    set({ undoAction: null, notice: "Removal undone." });
  },
  setBook: (book, sample = false) => set({ book, sample, undoAction: null }),
  patch: (patch) =>
    set((s) => ({
      book: { ...s.book, ...patch, updatedAt: new Date().toISOString() },
    })),
  go: (screen) => {
    set({ screen });
    window.scrollTo({ top: 0, behavior: "instant" });
  },
  notify: (notice) => set({ notice, undoAction: null }),
}));
