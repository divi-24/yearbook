import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useBook } from "../../lib/store";
import {
  renderExport,
  downloadBlob,
  downloadJSON,
  type Format,
} from "./canvas";
import { Button } from "../../components/ui/Button";
export default function Export() {
  const { book, notify, go } = useBook();
  const [format, setFormat] = useState<Format>("story");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let disposed = false;
    setBusy(true);
    setPreview("");
    renderExport(book, format)
      .then((canvas) => {
        if (!disposed) setPreview(canvas.toDataURL("image/png"));
      })
      .catch(() =>
        notify("Could not render this export. Try fewer highlights."),
      )
      .finally(() => {
        if (!disposed) setBusy(false);
      });
    return () => {
      disposed = true;
    };
  }, [book, format, notify]);
  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">05 / KEEP THE GOOD STUFF</span>
        <h1>A year worth saving.</h1>
        <p>For your camera roll, your group chat, your future self.</p>
      </div>
      <div className="export-grid">
        <div>
          <div className="format-options">
            {(
              [
                [
                  "story",
                  "Instagram Story",
                  "1080 × 1920 · first 3 highlights",
                ],
                ["square", "Square", "1080 × 1080 · first highlight"],
                [
                  "poster",
                  "Combined poster",
                  "1080 wide · all visible highlights",
                ],
              ] as const
            ).map(([id, name, size]) => (
              <button
                className={`panel ${format === id ? "selected" : ""}`}
                key={id}
                onClick={() => setFormat(id)}
                aria-pressed={format === id}
              >
                <strong>{name}</strong>
                <span>{size}</span>
              </button>
            ))}
          </div>
          <Button
            className="blue"
            disabled={busy || !preview}
            onClick={async () => {
              try {
                const c = await renderExport(book, format);
                c.toBlob((blob) => {
                  if (blob) {
                    downloadBlob(blob, `yearbook-${book.year}-${format}.png`);
                    notify("PNG downloaded. Your year, to keep.");
                  } else notify("Export failed. Please try again.");
                }, "image/png");
              } catch {
                notify("Export failed. Please try again.");
              }
            }}
          >
            <Download size={18} /> {busy ? "Preparing…" : "Download PNG"}
          </Button>
          <Button onClick={() => downloadJSON(book)}>
            Download yearbook JSON
          </Button>
          <p className="fineprint">
            The preview is the exact downloadable layout. Story and square use
            the first visible highlights; the poster includes them all.
          </p>
          <button className="text-link" onClick={() => go("review")}>
            Edit or hide highlights ↗
          </button>
        </div>
        <div className="export-preview">
          {preview ? (
            <img src={preview} alt={`${format} PNG export preview`} />
          ) : (
            <p role="status">Building your keepsake…</p>
          )}
        </div>
      </div>
    </>
  );
}
