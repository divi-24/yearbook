import AnimatedPanel from "../../components/motion/AnimatedPanel";
import MotionSelection from "../../components/motion/MotionSelection";
import { useState } from "react";
import ChapterEditor from "../chapters/ChapterEditor";
import { Trash2, Eye, EyeOff, Copy } from "lucide-react";
import { useBook } from "../../lib/store";
import { categories, type Highlight } from "../../lib/validation/schema";
import { captionFor } from "../../lib/story-templates";
export default function Review() {
  const { book, patch, go, offerUndo } = useBook();
  const [tab, setTab] = useState("chapters");
  function edit(id: string, p: Partial<Highlight>) {
    patch({
      highlights: book.highlights.map((h) =>
        h.id === id ? { ...h, ...p } : h,
      ),
    });
  }
  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">03 / SHAPE THE STORY</span>
        <h1>
          A life, <em>in chapters.</em>
        </h1>
        <p>
          Check the facts, keep the favourites. Hidden or unconfirmed highlights
          won’t be exported.
        </p>
      </div>
      <MotionSelection
        className="workspace-tabs"
        label="Review sections"
        active={tab}
      >
        <button
          role="tab"
          aria-selected={tab === "chapters"}
          onClick={() => setTab("chapters")}
        >
          Chapter order{" "}
          <span>
            {book.memories.length + book.highlights.length > 0 ? "✳" : ""}
          </span>
        </button>
        <button
          role="tab"
          aria-selected={tab === "facts"}
          onClick={() => setTab("facts")}
        >
          App highlights <span>{book.highlights.length}</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === "milestones"}
          onClick={() => setTab("milestones")}
        >
          Milestones
        </button>
      </MotionSelection>
      <AnimatedPanel active={tab}>
      {tab === "chapters" && <ChapterEditor />}
      {tab === "facts" && (
        <>
          {!book.highlights.length && (
            <div className="panel empty">
              No app highlights yet. Personal memories are enough for a complete
              yearbook.{" "}
              <button
                className="text-link small-link"
                onClick={() => go("collect")}
              >
                Add a recap ↗
              </button>
            </div>
          )}
          <div className="review-grid">
            {book.highlights.map((h, i) => (
              <details
                open={i === 0 || !h.confirmed}
                className={`panel highlight-editor ${!h.visible ? "muted" : ""}`}
                key={h.id}
              >
                <summary className="fact-summary">
                  <span
                    className={`confirmation-chip ${h.confirmed ? "confirmed" : "unconfirmed"}`}
                  >
                    {h.confirmed ? "✓ Confirmed" : "Review OCR suggestion"}
                  </span>
                  <strong>
                    {h.value} <small>{h.unit}</small>
                  </strong>
                  <span>
                    {h.source} · {h.label}
                  </span>
                </summary>
                <div className="row between">
                  <span className="eyebrow">
                    {h.origin} · {h.year}
                  </span>
                  <div>
                    <button
                      className="icon-button"
                      aria-label="Duplicate highlight"
                      disabled={book.highlights.length >= 100}
                      onClick={() =>
                        patch({
                          highlights: [
                            ...book.highlights,
                            { ...h, id: crypto.randomUUID() },
                          ],
                        })
                      }
                    >
                      <Copy size={18} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={
                        h.visible ? "Hide highlight" : "Show highlight"
                      }
                      onClick={() => edit(h.id, { visible: !h.visible })}
                    >
                      {h.visible ? <Eye size={18} /> : <EyeOff size={18} />}
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Delete highlight"
                      onClick={() => {
                        patch({
                          highlights: book.highlights.filter(
                            (v) => v.id !== h.id,
                          ),
                        });
                        offerUndo("Highlight removed.", () => {
                          const current = useBook.getState().book.highlights;
                          if (current.length < 100) {
                            const restored = [...current];
                            restored.splice(Math.min(i, current.length), 0, h);
                            useBook.getState().patch({ highlights: restored });
                          }
                        });
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                <label>
                  App / source
                  <input
                    value={h.source}
                    maxLength={80}
                    onChange={(e) => edit(h.id, { source: e.target.value })}
                  />
                </label>
                <label>
                  Label
                  <input
                    value={h.label}
                    maxLength={100}
                    onChange={(e) => edit(h.id, { label: e.target.value })}
                  />
                </label>
                <div className="field-pair">
                  <label>
                    Value
                    <input
                      value={h.value}
                      maxLength={120}
                      onChange={(e) => edit(h.id, { value: e.target.value })}
                    />
                  </label>
                  <label>
                    Unit
                    <input
                      value={h.unit}
                      maxLength={40}
                      onChange={(e) => edit(h.id, { unit: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  Category
                  <select
                    value={h.category}
                    onChange={(e) =>
                      edit(h.id, {
                        category: e.target.value as Highlight["category"],
                      })
                    }
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Caption
                  <textarea
                    maxLength={300}
                    value={h.caption}
                    placeholder={captionFor(book, h)}
                    onChange={(e) => edit(h.id, { caption: e.target.value })}
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={h.confirmed}
                    onChange={(e) =>
                      edit(h.id, { confirmed: e.target.checked })
                    }
                  />{" "}
                  I’ve checked this highlight
                </label>
                {book.highlights.some(
                  (other) =>
                    other.id !== h.id &&
                    other.source === h.source &&
                    other.label === h.label &&
                    other.value === h.value,
                ) && (
                  <p className="warning">
                    Possible duplicate — keep or remove it above.
                  </p>
                )}
              </details>
            ))}
          </div>
        </>
      )}
      {tab === "milestones" && (
        <label className="panel milestone">
          Personal milestones (one per line, up to 30)
          <textarea
            placeholder="Moved into my first apartment…"
            value={book.milestones.join("\n")}
            onChange={(e) =>
              patch({
                milestones: e.target.value
                  .split("\n")
                  .slice(0, 30)
                  .map((s) => s.slice(0, 200)),
              })
            }
          />
        </label>
      )}
      </AnimatedPanel>
    </>
  );
}
