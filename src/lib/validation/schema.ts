import { themeIds, toneIds } from "../edition-presets";
import { z } from "zod";
export const categories = [
  "Music and audio",
  "Coding and learning",
  "Food and shopping",
  "Fitness and travel",
  "Gaming and entertainment",
  "Personal milestones",
  "Other",
] as const;
export const safeUrl = z
  .string()
  .max(2048)
  .url()
  .refine((s) => {
    try {
      return ["https:", "http:"].includes(new URL(s).protocol);
    } catch {
      return false;
    }
  }, "Use an http or https URL");
export const highlightSchema = z.object({
  id: z.string(),
  source: z.string().min(1).max(80),
  year: z.number().int().min(1900).max(2100),
  label: z.string().min(1).max(100),
  value: z.string().min(1).max(120),
  unit: z.string().max(40).default(""),
  category: z.enum(categories),
  origin: z.enum(["manual", "OCR", "supported integration"]),
  confirmed: z.boolean(),
  visible: z.boolean(),
  caption: z.string().max(300).default(""),
});
export const sourceSchema = z.object({
  id: z.string(),
  name: z.string().max(120),
  kind: z.enum(["screenshot", "bookmark"]),
  url: safeUrl.optional(),
  image: z
    .string()
    .max(15000000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  text: z.string().max(30000).default(""),
});
export const imageDataSchema = z
  .string()
  .max(15000000)
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/);
export const prompts = {
  remember: "A moment I want to remember",
  proud: "Something I’m proud of",
  first: "A first time",
  quest: "A side quest",
  someone: "Someone who made my year",
  learned: "Something I learned",
  next: "What I’m taking into next year",
  future: "A note to my future self",
} as const;
export const accents = {
  cobalt: { name: "Cobalt", light: "#173bff", dark: "#9eafff" },
  forest: { name: "Forest", light: "#216248", dark: "#98dfb6" },
  rust: { name: "Terracotta", light: "#a43e23", dark: "#ffb394" },
  plum: { name: "Plum", light: "#793a68", dark: "#e9b3d7" },
} as const;
export const profileSchema = z.object({
  description: z.string().max(160).default(""),
  word: z.string().max(40).default(""),
  interests: z.array(z.string().min(1).max(40)).max(10).default([]),
  accent: z.enum(["cobalt", "forest", "rust", "plum"]).default("cobalt"),
  openingNote: z.string().max(1200).default(""),
  avatar: z
    .object({
      image: imageDataSchema,
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
      zoom: z.number().min(1).max(2.5),
    })
    .optional(),
});
export const memorySchema = z.object({
  id: z.string().min(1),
  prompt: z.enum([
    "remember",
    "proud",
    "first",
    "quest",
    "someone",
    "learned",
    "next",
    "future",
  ]),
  title: z.string().max(100),
  text: z.string().max(1200),
  photo: imageDataSchema.optional(),
  caption: z.string().max(240).default(""),
  visible: z.boolean().default(true),
});
const baseFields = {
  id: z.string().min(1),
  year: z.number().int().min(1900).max(2100),
  name: z.string().max(60),
  theme: z.enum(themeIds),
  tone: z.enum(toneIds),
  sources: z.array(sourceSchema).max(30),
  highlights: z.array(highlightSchema).max(100),
  milestones: z.array(z.string().max(200)).max(30),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
};
const sameYear = (b: {
  year: number;
  highlights: z.infer<typeof highlightSchema>[];
}) => b.highlights.every((h) => h.year === b.year);
export const legacyBookSchema = z
  .object({ version: z.literal(1), ...baseFields })
  .refine(sameYear, "All highlights must match the yearbook year")
  .refine(
    (b) => new Set(b.highlights.map((h) => h.id)).size === b.highlights.length,
    "Duplicate item IDs are not supported",
  );
const currentBookSchema = z
  .object({
    version: z.literal(2),
    ...baseFields,
    profile: profileSchema,
    memories: z.array(memorySchema).max(40),
    chapterOrder: z.array(z.string().max(160)).max(100),
    chapterEdits: z
      .array(
        z.object({
          id: z.string().max(160),
          title: z.string().max(100).optional(),
          subtitle: z.string().max(1200).optional(),
          hidden: z.boolean().default(false),
        }),
      )
      .max(100),
    gameMode: z.boolean(),
  })
  .refine(sameYear, "All highlights must match the yearbook year")
  .refine(
    (b) =>
      new Set(b.memories.map((m) => m.id)).size === b.memories.length &&
      new Set(b.highlights.map((h) => h.id)).size === b.highlights.length,
    "Duplicate item IDs are not supported",
  );
export const bookSchema = z.union([
  currentBookSchema,
  legacyBookSchema.transform((b) => ({
    ...b,
    version: 2 as const,
    profile: profileSchema.parse({}),
    memories: [],
    chapterOrder: [],
    chapterEdits: [],
    gameMode: false,
  })),
]);
export type Book = z.infer<typeof currentBookSchema>;
export type Memory = z.infer<typeof memorySchema>;
export type Profile = z.infer<typeof profileSchema>;
export function accentColor(book: Book) {
  return accents[book.profile.accent][
    ["afterhours", "blueprint", "cinema"].includes(book.theme) ? "dark" : "light"
  ];
}
export type Highlight = z.infer<typeof highlightSchema>;
export type Source = z.infer<typeof sourceSchema>;
export function newBook(): Book {
  const now = new Date().toISOString();
  return {
    version: 2,
    profile: profileSchema.parse({}),
    memories: [],
    chapterOrder: [],
    chapterEdits: [],
    gameMode: false,
    id: crypto.randomUUID(),
    year: 2026,
    name: "",
    theme: "editorial",
    tone: "Wholesome",
    sources: [],
    highlights: [],
    milestones: [],
    createdAt: now,
    updatedAt: now,
  };
}
export function sampleBook(): Book {
  const b = newBook();
  b.name = "My";
  b.highlights = [
    ["Music and audio", "Music", "Listening time", "42,860", "minutes"],
    ["Coding and learning", "Code", "Contributions", "824", "contributions"],
    ["Food and shopping", "Food", "Comfort order", "Pizza, obviously.", ""],
    [
      "Personal milestones",
      "Life",
      "A little adventure",
      "Took the scenic route",
      "",
    ],
  ].map(([category, source, label, value, unit]) => ({
    id: crypto.randomUUID(),
    source,
    label,
    value,
    unit,
    category: category as Highlight["category"],
    year: 2026,
    origin: "manual",
    confirmed: true,
    visible: true,
    caption: "",
  }));
  b.profile.description = "The year I made room for the little things.";
  b.profile.word = "Curiosity";
  b.profile.interests = ["Music", "Exploring", "Making things"];
  b.memories = [
    {
      id: "sample-quest",
      prompt: "quest",
      title: "The long way home",
      text: "I took a different route on a Sunday walk and found a tiny bookshop. No big plan. Just an afternoon I’m glad I didn’t rush.",
      caption: "A small detour. A favourite memory.",
      visible: true,
    },
    {
      id: "sample-proud",
      prompt: "proud",
      title: "Made something of my own",
      text: "Finished the little project I kept putting off. It wasn’t perfect, but it was mine.",
      caption: "A milestone I chose to celebrate.",
      visible: true,
    },
  ];
  return b;
}
