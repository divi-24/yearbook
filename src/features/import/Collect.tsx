import AnimatedPanel from "../../components/motion/AnimatedPanel";
import MotionSelection from "../../components/motion/MotionSelection";
import { useRef, useState, useEffect } from "react";
import { Upload, Plus, Link2, Trash2, ScanText } from "lucide-react";
import { useBook } from "../../lib/store";
import {
  categories,
  highlightSchema,
  type Source,
} from "../../lib/validation/schema";
import { universalAdapter } from "../../lib/recap-adapters";
import Memories from "../personal/Memories";
import { Button } from "../../components/ui/Button";
export default function Collect({
  initialCategory,
  initialMode = "memories",
}: {
  initialMode?: "memories" | "apps";
  initialCategory: (typeof categories)[number];
}) {
  const { book, patch, notify } = useBook();
  const [tab, setTab] = useState("manual");
  const [collection, setCollection] = useState(initialMode);
  const [yearInput, setYearInput] = useState(String(book.year));
  const [category, setCategory] =
    useState<(typeof categories)[number]>(initialCategory);
  const [busy, setBusy] = useState("");
  const worker = useRef<import("tesseract.js").Worker | null>(null);
  const operation = useRef(0);
  useEffect(
    () => () => {
      operation.current += 1;
      void worker.current?.terminate();
    },
    [],
  );
  async function upload(files: FileList | null) {
    if (!files) return;
    setBusy("Checking images…");
    try {
      const sources: Source[] = [];
      if (book.sources.length + files.length > 30)
        throw Error("Maximum 30 sources per yearbook.");
      for (const file of Array.from(files)) {
        if (
          !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
          file.size > 10 * 1024 * 1024
        )
          throw Error("Use PNG, JPEG or WebP, up to 10 MB each.");
        const bitmap = await createImageBitmap(file);
        const valid =
          bitmap.width >= 32 &&
          bitmap.height >= 32 &&
          bitmap.width <= 8192 &&
          bitmap.height <= 8192 &&
          bitmap.width * bitmap.height <= 24000000;
        bitmap.close();
        if (!valid)
          throw Error(
            "Images must be 32–8192 pixels on each side and at most 24 megapixels.",
          );
        const image = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = reject;
          r.readAsDataURL(file);
        });
        sources.push({
          id: crypto.randomUUID(),
          kind: "screenshot",
          name: file.name.slice(0, 120),
          image,
          text: "",
        });
      }
      patch({ sources: [...book.sources, ...sources] });
      notify(
        "Screenshots added. Extract text or enter your highlights manually.",
      );
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "This image could not be decoded.",
      );
    } finally {
      setBusy("");
    }
  }
  async function ocr(source: Source) {
    const run = ++operation.current;
    let localWorker: import("tesseract.js").Worker | null = null;
    setBusy("Loading local text recognition…");
    try {
      const { createWorker } = await import("tesseract.js");
      const w = await createWorker("eng", 1, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr",
        langPath: "/ocr",
        logger: (m) => {
          if (run === operation.current)
            setBusy(`${m.status} ${Math.round((m.progress || 0) * 100)}%`);
        },
      });
      localWorker = w;
      if (run !== operation.current) {
        await w.terminate();
        return;
      }
      worker.current = w;
      const result = await w.recognize(source.image!);
      if (run === operation.current) {
        const current = useBook.getState().book;
        patch({
          sources: current.sources.map((s) =>
            s.id === source.id
              ? { ...s, text: result.data.text.slice(0, 30000) }
              : s,
          ),
        });
        notify("Text extracted. Review it, then turn a line into a highlight.");
      }
    } catch {
      if (run === operation.current)
        notify(
          "Text recognition failed. You can still add highlights manually.",
        );
    } finally {
      await localWorker?.terminate().catch(() => undefined);
      if (run === operation.current) {
        worker.current = null;
        setBusy("");
      }
    }
  }
  function suggest(text: string, source: Source) {
    if (book.highlights.length >= 100) {
      notify("Maximum 100 highlights.");
      return;
    }
    patch({
      highlights: [
        ...book.highlights,
        {
          id: crypto.randomUUID(),
          source: source.name.slice(0, 80),
          year: book.year,
          label: "Extracted highlight",
          value: text.slice(0, 120),
          unit: "",
          category,
          origin: "OCR",
          confirmed: false,
          visible: true,
          caption: "",
        },
      ],
    });
    notify(
      "Suggestion added to Review. Edit and confirm it before it appears in your yearbook.",
    );
  }
  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">02 / COLLECT YOUR YEAR</span>
        <h1>
          Keep the <em>good stuff.</em>
        </h1>
        <p>
          A personal memory, a favourite photo, an app recap. Start anywhere.
        </p>
      </div>
      <MotionSelection
        className="workspace-tabs"
        label="Collection type"
        active={collection}
      >
        <button
          role="tab"
          aria-selected={collection === "memories"}
          onClick={() => setCollection("memories")}
        >
          Personal memories <span>{book.memories.length}</span>
        </button>
        <button
          role="tab"
          aria-selected={collection === "apps"}
          onClick={() => setCollection("apps")}
        >
          App recaps <span>{book.highlights.length}</span>
        </button>
      </MotionSelection>
      <AnimatedPanel active={collection}>
      {collection === "memories" ? (
        <Memories />
      ) : (
        <>
          <div className="identity-grid">
            <label>
              Year
              <input
                type="number"
                min="1900"
                max="2100"
                value={yearInput}
                disabled={book.highlights.length > 0}
                onChange={(e) => setYearInput(e.target.value)}
                onBlur={() => {
                  const year = Number(yearInput);
                  if (Number.isInteger(year) && year >= 1900 && year <= 2100)
                    patch({ year });
                  else {
                    setYearInput(String(book.year));
                    notify("Choose a year between 1900 and 2100.");
                  }
                }}
              />
            </label>
            <label>
              Your name (optional)
              <input
                maxLength={60}
                placeholder="What should we call you?"
                value={book.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
          </div>
          <div className="source-chips">
            {Array.from(new Set(book.highlights.map((h) => h.source))).map(
              (source) => (
                <span className="source-chip" key={source}>
                  {source}
                </span>
              ),
            )}
          </div>
          <div className="collection-grid">
            <section className="panel">
              <div className="tabs" role="tablist" aria-label="Add a recap">
                {[
                  ["manual", "Add manually"],
                  ["upload", "Screenshots"],
                  ["link", "Paste a link"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label>
                Category
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as typeof category)
                  }
                >
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              {tab === "manual" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    const h = highlightSchema.safeParse({
                      id: crypto.randomUUID(),
                      source: f.get("source"),
                      label: f.get("label"),
                      value: f.get("value"),
                      unit: f.get("unit"),
                      category,
                      year: book.year,
                      origin: "manual",
                      confirmed: true,
                      visible: true,
                      caption: "",
                    });
                    if (!h.success) {
                      notify("Please fill in the app, label and value.");
                      return;
                    }
                    if (book.highlights.length >= 100) {
                      notify("Maximum 100 highlights.");
                      return;
                    }
                    patch({ highlights: [...book.highlights, h.data] });
                    e.currentTarget.reset();
                    notify("Highlight added. A little more you.");
                  }}
                >
                  <label>
                    App or source
                    <input
                      name="source"
                      required
                      maxLength={80}
                      placeholder="e.g. Spotify, Strava, or just life"
                    />
                  </label>
                  <label>
                    Highlight label
                    <input
                      name="label"
                      required
                      maxLength={100}
                      placeholder="e.g. Listening time"
                    />
                  </label>
                  <div className="field-pair">
                    <label>
                      Value
                      <input
                        name="value"
                        required
                        maxLength={120}
                        placeholder="42,860"
                      />
                    </label>
                    <label>
                      Unit (optional)
                      <input name="unit" maxLength={40} placeholder="minutes" />
                    </label>
                  </div>
                  <Button className="blue" type="submit">
                    <Plus size={18} /> Add highlight
                  </Button>
                </form>
              )}
              {tab === "upload" && (
                <>
                  <label className="upload-zone">
                    <Upload size={36} />
                    <strong>Drop your year right here.</strong>
                    <span>Choose screenshots</span>
                    <input
                      aria-label="Upload screenshots"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      disabled={!!busy}
                      onChange={(e) => {
                        void upload(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <p className="fineprint">
                    PNG, JPEG or WebP · 10 MB each · 32–8192 px · up to 24 MP.
                    Images stay on this device. OCR is optional and may misread
                    stylised text.
                  </p>
                </>
              )}
              {tab === "link" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      if (book.sources.length >= 30) throw Error("limit");
                      const url = universalAdapter.validateLink(
                        String(new FormData(e.currentTarget).get("url")),
                      );
                      patch({
                        sources: [
                          ...book.sources,
                          {
                            id: crypto.randomUUID(),
                            name: new URL(url).hostname,
                            kind: "bookmark",
                            url,
                            text: "",
                          },
                        ],
                      });
                      e.currentTarget.reset();
                      notify("Bookmark saved. Add its highlights manually.");
                    } catch {
                      notify(
                        "Use a valid http or https link (maximum 30 sources).",
                      );
                    }
                  }}
                >
                  <label>
                    Recap URL
                    <input
                      name="url"
                      type="url"
                      required
                      placeholder="https://…"
                      maxLength={2048}
                    />
                  </label>
                  <p className="fineprint">
                    Link bookmark only. We don’t fetch links or automatically
                    import app data. Add a screenshot or enter the numbers
                    yourself.
                  </p>
                  <Button type="submit">
                    <Link2 size={18} /> Save bookmark
                  </Button>
                </form>
              )}
            </section>
            <aside className="collection-note">
              <span className="big-asterisk">✱</span>
              <h2>
                Small moments.
                <br />
                Big year energy.
              </h2>
              <p>
                {book.highlights.length} highlights collected
                <br />
                {book.sources.length} sources added
              </p>
              <p className="fineprint">
                Screenshot and manual support for every app. No official
                partnerships or automatic imports.
              </p>
            </aside>
          </div>
          {busy && (
            <div className="status" role="status">
              {busy}
              <button
                disabled={busy === "Checking images…"}
                onClick={() => {
                  operation.current += 1;
                  void worker.current?.terminate();
                  setBusy("");
                }}
              >
                Cancel OCR
              </button>
            </div>
          )}
          <div className="sources">
            {book.sources.map((source) => (
              <article className="source panel" key={source.id}>
                {source.image && (
                  <img src={source.image} alt={`Screenshot: ${source.name}`} />
                )}
                <div>
                  <strong>{source.name}</strong>
                  <p className="fineprint">
                    {source.kind === "bookmark"
                      ? "Link bookmark only"
                      : "Screenshot · stored in this browser"}
                  </p>
                  {source.url && (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open bookmark ↗
                    </a>
                  )}
                  {source.image && (
                    <Button disabled={!!busy} onClick={() => void ocr(source)}>
                      <ScanText size={16} /> Extract text
                    </Button>
                  )}
                  <button
                    aria-label={`Remove ${source.name}`}
                    className="icon-button"
                    disabled={!!busy}
                    onClick={() =>
                      patch({
                        sources: book.sources.filter((s) => s.id !== source.id),
                      })
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                  {source.text && (
                    <>
                      <label>
                        Extracted text — review before using
                        <textarea
                          value={source.text}
                          onChange={(e) =>
                            patch({
                              sources: book.sources.map((s) =>
                                s.id === source.id
                                  ? {
                                      ...s,
                                      text: e.target.value.slice(0, 30000),
                                    }
                                  : s,
                              ),
                            })
                          }
                        />
                      </label>
                      <p className="fineprint">
                        Choose a line to create an unconfirmed suggestion:
                      </p>
                      {source.text
                        .split("\n")
                        .filter((t) => t.trim())
                        .slice(0, 12)
                        .map((t, i) => (
                          <button
                            className="suggestion"
                            key={i}
                            onClick={() => suggest(t, source)}
                          >
                            + {t.slice(0, 120)}
                          </button>
                        ))}
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      </AnimatedPanel>
    </>
  );
}
