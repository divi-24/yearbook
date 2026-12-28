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
  .refine(
    (s) => ["https:", "http:"].includes(new URL(s).protocol),
    "Use an http or https URL",
  );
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
export const bookSchema = z
  .object({
    version: z.literal(1),
    id: z.string(),
    year: z.number().int().min(1900).max(2100),
    name: z.string().max(60),
    theme: z.enum(["editorial", "scrapbook", "afterhours"]),
    tone: z.enum(["Wholesome", "Funny", "Roast"]),
    sources: z.array(sourceSchema).max(30),
    highlights: z.array(highlightSchema).max(100),
    milestones: z.array(z.string().max(200)).max(30),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .refine(
    (b) => b.highlights.every((h) => h.year === b.year),
    "All highlights must match the yearbook year",
  );
export type Book = z.infer<typeof bookSchema>;
export type Highlight = z.infer<typeof highlightSchema>;
export type Source = z.infer<typeof sourceSchema>;
export function newBook(): Book {
  const now = new Date().toISOString();
  return {
    version: 1,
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
  return b;
}
