import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Check, Image, BookOpen, ArrowLeft, ArrowRight } from "lucide-react";
import { useBook } from "../../lib/store";
import { canvasBlob, downloadBlob, renderPage, renderYearbookPDF } from "./page-export";
import { chapters } from "../../lib/story-templates";
import { Button } from "../../components/ui/Button";

type Format = "story" | "pdf";
export default function Export() {
  const { book, notify, go } = useBook();
  const pages = useMemo(() => chapters(book), [book]);
  const [format, setFormat] = useState<Format>("story");
  const [page, setPage] = useState(0);
  const [preview, setPreview] = useState<{ url: string; blob: Blob }>();
  const [preparing, setPreparing] = useState(true);
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const downloadTask = useRef<AbortController | null>(null);
  const current = format === "story" ? 0 : Math.min(page, Math.max(0, pages.length - 1));

  useEffect(() => {
    const controller = new AbortController();
    let url = "";
    setPreparing(true);
    setError("");
    setPreview(undefined);
    if (!pages[current]) {
      setPreparing(false);
      return;
    }
    renderPage(book, pages[current], current, pages.length, controller.signal)
      .then(canvasBlob)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setPreview({ url, blob });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : "Your preview could not be prepared. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPreparing(false);
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [book, pages, current, retry]);

  useEffect(() => () => downloadTask.current?.abort(), [book]);

  async function download() {
    if (downloadTask.current) return;
    setError("");
    if (format === "story") {
      if (!preview) return;
      downloadBlob(preview.blob, `yearbook-${book.year}-story.png`);
      notify("Your first page is ready for your story.");
      return;
    }
    const controller = new AbortController();
    downloadTask.current = controller;
    setProgress({ done: 0, total: pages.length });
    try {
      const blob = await renderYearbookPDF(book, (done, total) => {
        if (!controller.signal.aborted) setProgress({ done, total });
      }, controller.signal);
      downloadBlob(blob, `yearbook-${book.year}.pdf`);
      notify("Your complete yearbook is ready to keep.");
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : "The download failed. Please try again.");
    } finally {
      downloadTask.current = null;
      if (!controller.signal.aborted) setProgress(undefined);
    }
  }

  if (!pages.length) return (
    <div className="panel empty">
      <h2>Your chapters are hidden.</h2>
      <p>Show a chapter to preview and download your yearbook.</p>
      <Button onClick={() => go("review")}>Edit chapter visibility</Button>
    </div>
  );

  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">06 / TAKE IT WITH YOU</span>
        <h1>Keep the year. <em>Share the cover.</em></h1>
        <p>Your yearbook, exactly as you read it. A story for now. A PDF for years to come.</p>
      </div>
      <div className="export-grid refined-export keepsake-export">
        <section className="export-options-panel">
          <div className="format-options" aria-label="What would you like to save?">
            {([
              ["story", "First page", "A story-ready PNG", Image],
              ["pdf", "Whole yearbook", `${pages.length} ${pages.length === 1 ? "page" : "pages"} · PDF`, BookOpen],
            ] as const).map(([id, name, detail, Icon]) => (
              <button key={id} className={`panel ${format === id ? "selected" : ""}`}
                onClick={() => setFormat(id)} aria-pressed={format === id} disabled={!!progress}>
                <span className={`format-visual format-${id}`} aria-hidden="true"><Icon /></span>
                <div className="row between"><strong>{name}</strong>{format === id && <Check size={17} />}</div>
                <span>{detail}</span>
              </button>
            ))}
          </div>
          <div className="export-details">
            <span className="eyebrow">{format === "story" ? "YOUR YEAR, AT FIRST GLANCE" : "EVERY CHAPTER, TOGETHER"}</span>
            <h2>{format === "story" ? "Made for your story." : "An edition worth keeping."}</h2>
            <p>{format === "story"
              ? "Save the first page to your photos, then add it to your Instagram or WhatsApp story. Your design stays just as it is."
              : "Every visible chapter, in your chosen order. Your photos, words, and page designs stay together in one PDF."}</p>
            <div className="export-assurance"><Check size={16} /> Same design as Read</div>
            <div className="export-assurance"><Check size={16} /> Prepared privately on your device</div>
          </div>
        </section>
        <aside className="export-preview-column" data-format={format}>
          <div className="preview-label"><Image size={14} /> {format === "story" ? "YOUR FIRST PAGE · AS IT IS" : `INSIDE YOUR PDF · PAGE ${current + 1} OF ${pages.length}`}</div>
          <div className="export-preview" aria-busy={preparing}>
            {preview ? <img src={preview.url} alt={format === "story" ? "First page story preview" : `Yearbook PDF page ${current + 1} preview`} />
              : <p role="status">{preparing ? "Preparing your page…" : "Preview unavailable. Please retry below."}</p>}
          </div>
          {format === "pdf" && (
            <nav className="export-page-controls" aria-label="PDF preview pages">
              <button aria-label="Previous PDF page" disabled={current === 0 || !!progress} onClick={() => setPage(current - 1)}><ArrowLeft size={18} /></button>
              <span aria-live="polite">{current + 1} / {pages.length}</span>
              <button aria-label="Next PDF page" disabled={current === pages.length - 1 || !!progress} onClick={() => setPage(current + 1)}><ArrowRight size={18} /></button>
            </nav>
          )}
          <p className="fineprint">Your full page, without extra borders or a different layout.</p>
        </aside>
        <section className="export-save-panel" aria-busy={!!progress}>
          <div className="save-panel-heading"><span>YOURS TO KEEP</span><strong>{format === "story" ? "One page. A whole year of you." : "The whole story comes with you."}</strong></div>
          <div className="export-downloads">
            <Button className="blue" disabled={preparing || !preview || !!progress} onClick={download}>
              <Download size={18} />{progress ? `Preparing PDF · ${progress.done}/${progress.total}` : preparing ? "Preparing…" : format === "story" ? "Download first page" : "Download yearbook PDF"}
            </Button>
          </div>
          {progress && <p className="fineprint" role="status">Preparing page {Math.min(progress.done + 1, progress.total)} of {progress.total}. Keep this page open.</p>}
          {error && <div className="export-error" role="alert"><p>{error}</p><button onClick={() => { setError(""); setRetry((n) => n + 1); }}>Try again</button></div>}
          <p className="fineprint">{format === "story" ? "PNG image · ready for your camera roll and stories." : "PDF document · includes every visible chapter, from first page to last."}</p>
          <button className="text-link small-link" disabled={!!progress} onClick={() => go("review")}>Edit chapters and visibility ↗</button>
        </section>
      </div>
    </>
  );
}
