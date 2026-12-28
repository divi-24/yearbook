import { Trash2, Eye, EyeOff } from "lucide-react";
import { useBook } from "../../lib/store";
import { categories, type Highlight } from "../../lib/validation/schema";
import { caption } from "../../lib/story-templates";
export default function Review() {
  const { book, patch } = useBook();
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
        <span className="eyebrow">02 / MAKE IT YOURS</span>
        <h1>Your year. Your edit.</h1>
        <p>
          Check the facts, keep the favourites. Hidden or unconfirmed highlights
          won’t be exported.
        </p>
      </div>
      {!book.highlights.length && (
        <div className="panel empty">
          Your pages are waiting. Go back and add your first highlight.
        </div>
      )}
      <div className="review-grid">
        {book.highlights.map((h) => (
          <article
            className={`panel highlight-editor ${!h.visible ? "muted" : ""}`}
            key={h.id}
          >
            <div className="row between">
              <span className="eyebrow">
                {h.origin} · {h.year}
              </span>
              <div>
                <button
                  className="icon-button"
                  aria-label={h.visible ? "Hide highlight" : "Show highlight"}
                  onClick={() => edit(h.id, { visible: !h.visible })}
                >
                  {h.visible ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
                <button
                  className="icon-button"
                  aria-label="Delete highlight"
                  onClick={() =>
                    patch({
                      highlights: book.highlights.filter((v) => v.id !== h.id),
                    })
                  }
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
                placeholder={caption(h, book.tone)}
                onChange={(e) => edit(h.id, { caption: e.target.value })}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={h.confirmed}
                onChange={(e) => edit(h.id, { confirmed: e.target.checked })}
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
          </article>
        ))}
      </div>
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
    </>
  );
}
