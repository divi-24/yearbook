import {
  categories,
  type Book,
  type Highlight,
  type Memory,
} from "../validation/schema";
import { voiceCopy } from "./voices";
export function caption(h: Highlight, tone: Book["tone"], _index?: number) {
  return h.caption || voiceCopy[tone].fact(h);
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
  narration?: string;
};
export function chapters(b: Book, includeHidden = false): Chapter[] {
  const voice = voiceCopy[b.tone];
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
      b.profile.description || voice.cover,
      { narration: b.profile.description ? voice.cover : undefined },
    ),
  ];
  if (b.profile.openingNote.trim())
    result.push(
      make("opening", "opening", voice.opening, b.profile.openingNote),
    );
  categories.forEach((category, i) => {
    const group = facts.filter((h) => h.category === category);
    if (group.length)
      result.push(
        make(`recap:${i}`, "recap", category, voice.collection, { highlights: group }),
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
        m.title.trim() || voice.memory[m.prompt][0],
        m.caption || voice.memory[m.prompt][1],
        { memories: [m], narration: m.caption ? voice.memory[m.prompt][1] : undefined },
      ),
    ),
  );
  if (b.milestones.some((m) => m.trim()))
    result.push(
      make(
        "milestones",
        "achievement",
        voice.milestones,
        voice.milestoneNote,
        { achievements: b.milestones.filter((m) => m.trim()) },
      ),
    );
  result.push(
    make(
      "closing",
      "closing",
      voice.closing,
      voice.farewell,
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
