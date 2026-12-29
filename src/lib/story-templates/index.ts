import {
  categories,
  prompts,
  type Book,
  type Highlight,
  type Memory,
} from "../validation/schema";
const words = {
  Wholesome: [
    "A little piece of a year worth remembering.",
    "A detail worth keeping.",
    "One for the memory book.",
    "Part of the rhythm of your year.",
    "A moment, now a keepsake.",
    "Your year, in your own words.",
    "Some things are worth writing down.",
  ],
  Funny: [
    "Filed under: a year well documented.",
    "Yes, this gets its own page.",
    "A small detail with excellent timing.",
    "For the record, this happened.",
    "Consider the receipt saved.",
    "Future you may appreciate the evidence.",
    "The footnotes deserve a little attention.",
  ],
  Roast: [
    "A whole page for this? Absolutely.",
    "The evidence has been carefully preserved.",
    "We kept the receipt. You’re welcome.",
    "No need to pretend you don’t remember.",
    "This made the edit. Make of that what you will.",
    "Your annual report has some range.",
    "Consider this an unusually well-documented year.",
  ],
};
export function caption(h: Highlight, tone: Book["tone"], index?: number) {
  if (h.caption) return h.caption;
  const seed =
    index ??
    Array.from(h.label + h.source).reduce(
      (sum, c) => sum + c.codePointAt(0)!,
      0,
    );
  return words[tone][Math.max(0, seed) % words[tone].length];
}
export type ChapterKind =
  | "cover"
  | "opening"
  | "recap"
  | "memory"
  | "achievement"
  | "quest"
  | "reflection"
  | "closing";
export type Chapter = {
  id: string;
  kind: ChapterKind;
  title: string;
  subtitle: string;
  highlights: Highlight[];
  memories: Memory[];
  achievements: string[];
  hidden: boolean;
};
export function chapters(b: Book, includeHidden = false): Chapter[] {
  const facts = b.highlights.filter(
    (h) =>
      h.confirmed &&
      h.visible &&
      h.year === b.year &&
      h.label.trim() &&
      h.value.trim(),
  );
  const memories = b.memories.filter(
    (m) => m.visible && (m.text.trim() || m.photo),
  );
  const make = (
    id: string,
    kind: ChapterKind,
    title: string,
    subtitle = "",
    extra: Partial<Chapter> = {},
  ): Chapter => ({
    id,
    kind,
    title,
    subtitle,
    highlights: [],
    memories: [],
    achievements: [],
    hidden: false,
    ...extra,
  });
  const result: Chapter[] = [
    make(
      "cover",
      "cover",
      `${b.name ? b.name + (b.name === "My" ? "" : "’s") : "Your"} ${b.year}`,
      b.profile.description || "A year, entirely yours.",
    ),
  ];
  if (b.profile.openingNote.trim())
    result.push(
      make("opening", "opening", "Before we begin.", b.profile.openingNote),
    );
  categories.forEach((category, i) => {
    const group = facts.filter((h) => h.category === category);
    if (group.length)
      result.push(
        make(`recap:${i}`, "recap", category, "", { highlights: group }),
      );
  });
  memories.forEach((m) =>
    result.push(
      make(
        `memory:${m.id}`,
        m.prompt === "quest"
          ? "quest"
          : m.prompt === "proud"
            ? "achievement"
            : ["next", "future"].includes(m.prompt)
              ? "reflection"
              : "memory",
        m.title.trim() || prompts[m.prompt],
        m.caption,
        { memories: [m] },
      ),
    ),
  );
  if (b.milestones.some((m) => m.trim()))
    result.push(
      make(
        "milestones",
        "achievement",
        "Things I made happen.",
        "Milestones you chose to celebrate.",
        { achievements: b.milestones.filter((m) => m.trim()) },
      ),
    );
  result.push(
    make(
      "closing",
      "closing",
      "The next chapter is yours.",
      "A collection of the things you chose to remember.",
    ),
  );
  const ranks = new Map(b.chapterOrder.map((id, i) => [id, i]));
  return result
    .map((c) => {
      const edit = b.chapterEdits.find((e) => e.id === c.id);
      return {
        ...c,
        ...edit,
        title: edit?.title?.trim() || c.title,
        subtitle: edit?.subtitle ?? c.subtitle,
      };
    })
    .sort(
      (a, c) =>
        (ranks.get(a.id) ?? 1000 + result.findIndex((x) => x.id === a.id)) -
        (ranks.get(c.id) ?? 1000 + result.findIndex((x) => x.id === c.id)),
    )
    .filter((c) => includeHidden || !c.hidden);
}
export function hasContent(b: Book) {
  return (
    b.highlights.some((h) => h.confirmed && h.visible && h.value.trim()) ||
    b.memories.some((m) => m.visible && (m.text.trim() || m.photo)) ||
    b.milestones.some(Boolean) ||
    !!b.profile.openingNote.trim() ||
    !!b.profile.description.trim()
  );
}
export function updateChapter(
  b: Book,
  id: string,
  patch: Partial<Book["chapterEdits"][number]>,
) {
  const current = b.chapterEdits.find((e) => e.id === id) || {
    id,
    hidden: false,
  };
  return [
    ...b.chapterEdits.filter((e) => e.id !== id),
    { ...current, ...patch, id },
  ];
}

export function captionFor(book: Book, h: Highlight) {
  return caption(
    h,
    book.tone,
    book.highlights
      .filter((v) => v.confirmed && v.visible && v.year === book.year)
      .findIndex((v) => v.id === h.id),
  );
}
