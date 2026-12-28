import { categories, type Book, type Highlight } from "../validation/schema";
export function caption(h: Highlight, tone: Book["tone"]) {
  if (h.caption) return h.caption;
  const n = h.label.length % 3;
  return {
    Wholesome: [
      "A little piece of a year worth remembering.",
      "You made room for what you love.",
      "One for the memory book.",
    ],
    Funny: [
      "Yes, this deserves its own page.",
      "The receipts have entered the chat.",
      "Consider this your very official recap.",
    ],
    Roast: [
      "And you said you did nothing this year.",
      "A whole page for this? Absolutely.",
      "We kept the receipt. You’re welcome.",
    ],
  }[tone][n];
}
export function chapters(b: Book) {
  const milestones = b.milestones.filter((m) => m.trim());
  const visible = b.highlights.filter(
    (h) => h.confirmed && h.visible && h.year === b.year,
  );
  return [
    {
      title: `${b.name ? b.name + (b.name === "My" ? "" : "’s") : "Your"} ${b.year}`,
      subtitle: "A year, entirely yours.",
      highlights: [] as Highlight[],
    },
    ...categories
      .filter((c) => visible.some((h) => h.category === c))
      .map((c) => ({
        title: c,
        subtitle: "The moments that made it.",
        highlights: visible.filter((h) => h.category === c),
      })),
    ...(milestones.length
      ? [
          {
            title: "Personal milestones",
            subtitle: milestones.join(" · "),
            highlights: [] as Highlight[],
          },
        ]
      : []),
    {
      title: "That was a year.",
      subtitle: `${visible.length} highlights. One very you story.`,
      highlights: [] as Highlight[],
    },
  ];
}
