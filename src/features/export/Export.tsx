import { useEffect, useMemo, useState } from "react";
import { Download, Check, Image } from "lucide-react";
import { useBook } from "../../lib/store";
import {
  renderExport,
  downloadBlob,
  downloadJSON,
  exportCards,
  type Format,
} from "./canvas";
import { chapters } from "../../lib/story-templates";
import { Button } from "../../components/ui/Button";
export default function Export() {
  const { book, notify, go } = useBook();
  const cards = useMemo(() => exportCards(book), [book]);
  const [format, setFormat] = useState<Format>("story");
  const [selected, setSelected] = useState<string[]>(() =>
    cards.map((c) => c.id),
  );
  const [single, setSingle] = useState(cards[0]?.id || "");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ids = useMemo(
    () => (format === "poster" ? selected : [single]),
    [format, selected, single],
  );
  useEffect(() => {
    let disposed = false;
    let url = "";
    setBusy(true);
    setError("");
    setPreview("");
    renderExport(book, format, ids)
      .then(
        (c) =>
          new Promise<Blob>((resolve, reject) =>
            c.toBlob(
              (b) =>
                b
                  ? resolve(b)
                  : reject(
                      Error(
                        "This canvas is too large to export. Choose fewer cards.",
                      ),
                    ),
              "image/png",
            ),
          ),
      )
      .then((blob) => {
        if (!disposed) {
          url = URL.createObjectURL(blob);
          setPreview(url);
        }
      })
      .catch((e) => {
        if (!disposed)
          setError(
            e instanceof Error ? e.message : "Export could not be rendered.",
          );
      })
      .finally(() => {
        if (!disposed) setBusy(false);
      });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [book, format, ids]);
  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((v) => v !== id) : [...current, id],
    );
  }
  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">06 / TAKE IT WITH YOU</span>
        <h1>
          Made to <em>keep.</em>
        </h1>
        <p>
          A page for your camera roll. A collection for your wall. Always yours.
        </p>
      </div>
      <div className="export-grid refined-export">
        <section className="export-options-panel">
          <div className="format-options">
            {(
              [
                ["story", "Story", "1080 × 1920"],
                ["square", "Square", "1080 × 1080"],
                ["poster", "Collection poster", "1080 wide · adaptive height"],
              ] as const
            ).map(([id, name, size]) => (
              <button
                className={`panel ${format === id ? "selected" : ""}`}
                key={id}
                onClick={() => setFormat(id)}
                aria-pressed={format === id}
              >
                <span
                  className={`format-visual format-${id}`}
                  aria-hidden="true"
                >
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <div className="row between">
                  <strong>{name}</strong>
                  {format === id && <Check size={17} />}
                </div>
                <span>{size}</span>
              </button>
            ))}
          </div>
          <div className="export-selection">
            <div className="section-caption">
              <h2>
                {format === "poster"
                  ? "Build your collection."
                  : "Choose a page."}
              </h2>
              <span>
                {format === "poster"
                  ? `${selected.length} selected`
                  : "One card per PNG"}
              </span>
            </div>
            {format === "poster" && (
              <div className="selection-actions">
                <button onClick={() => setSelected(cards.map((c) => c.id))}>
                  Select all
                </button>
                <button onClick={() => setSelected([])}>Clear selection</button>
              </div>
            )}
            <div className="export-card-list">
              {chapters(book).map((chapter) => {
                const group = cards.filter((c) => c.chapterId === chapter.id);
                return (
                  <fieldset key={chapter.id}>
                    <legend>{chapter.title}</legend>
                    {format === "poster" && group.length > 1 && (
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={group.every((c) => selected.includes(c.id))}
                          onChange={() =>
                            setSelected((prev) =>
                              group.every((c) => prev.includes(c.id))
                                ? prev.filter(
                                    (id) => !group.some((c) => c.id === id),
                                  )
                                : [
                                    ...new Set([
                                      ...prev,
                                      ...group.map((c) => c.id),
                                    ]),
                                  ],
                            )
                          }
                        />{" "}
                        Whole chapter
                      </label>
                    )}
                    {group.map((c) => (
                      <label className="check export-choice" key={c.id}>
                        <input
                          type={format === "poster" ? "checkbox" : "radio"}
                          name="export-card"
                          checked={
                            format === "poster"
                              ? selected.includes(c.id)
                              : single === c.id
                          }
                          onChange={() =>
                            format === "poster" ? toggle(c.id) : setSingle(c.id)
                          }
                        />
                        <span>
                          {c.title}
                          <small>{c.kind === "fact" ? c.label : c.kind}</small>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                );
              })}
            </div>
          </div>
        </section>
        <aside className="export-preview-column" data-format={format}>
          <div className="preview-label">
            <Image size={14} /> EXACT EXPORT PREVIEW
          </div>
          <div className="export-preview">
            {preview ? (
              <img src={preview} alt={`${format} PNG export preview`} />
            ) : (
              <p role={error ? "alert" : "status"}>
                {error || "Composing your keepsake…"}
              </p>
            )}
          </div>
          <p className="fineprint">
            Private by default. Share the downloaded file wherever you choose.
          </p>
        </aside>
        <section className="export-save-panel">
          <div className="save-panel-heading">
            <span>YOURS TO KEEP</span>
            <strong>A little time capsule.</strong>
          </div>
          <div className="export-downloads">
            <Button
              className="blue"
              disabled={busy || !preview}
              onClick={async () => {
                try {
                  const blob = await (await fetch(preview)).blob();
                  downloadBlob(blob, `yearbook-${book.year}-${format}.png`);
                  notify("Your yearbook PNG is ready to keep.");
                } catch {
                  notify("Download failed. Please try again.");
                }
              }}
            >
              <Download size={18} />
              {busy ? "Preparing…" : "Download PNG"}
            </Button>
            <Button className="quiet-button" onClick={() => downloadJSON(book)}>
              Download yearbook JSON
            </Button>
          </div>
          <p className="fineprint">
            The preview is the downloaded image. Long text may be condensed with
            an ellipsis in small formats; the poster provides more room. JSON
            preserves your complete text and photos.
          </p>
          <button className="text-link small-link" onClick={() => go("review")}>
            Edit chapters and visibility ↗
          </button>
        </section>
      </div>
    </>
  );
}
