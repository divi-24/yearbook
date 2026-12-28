import { create } from "zustand";
import { newBook, type Book } from "./validation/schema";
type State = {
  book: Book;
  sample: boolean;
  screen: "home" | "collect" | "review" | "themes" | "viewer" | "export";
  notice: string;
  setBook: (book: Book, sample?: boolean) => void;
  patch: (patch: Partial<Book>) => void;
  go: (screen: State["screen"]) => void;
  notify: (notice: string) => void;
};
export const useBook = create<State>((set) => ({
  book: newBook(),
  sample: false,
  screen: "home",
  notice: "",
  setBook: (book, sample = false) => set({ book, sample }),
  patch: (patch) =>
    set((s) => ({
      book: { ...s.book, ...patch, updatedAt: new Date().toISOString() },
    })),
  go: (screen) => {
    set({ screen });
    window.scrollTo({ top: 0, behavior: "instant" });
  },
  notify: (notice) => set({ notice }),
}));
