import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useBook } from "../../lib/store";
import { chapters, caption } from "../../lib/story-templates";
import { Button } from "../../components/ui/Button";
export default function Viewer() {
  const { book, sample } = useBook();
  const pages = chapters(book);
  const [page, setPage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.45 },
      );
  }, [page]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,textarea,select")) return;
      if (e.key === "ArrowRight")
        setPage((p) => Math.min(p + 1, pages.length - 1));
      if (e.key === "ArrowLeft") setPage((p) => Math.max(p - 1, 0));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [pages.length]);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setPage((p) => {
        if (p >= pages.length - 1) {
          setPlaying(false);
          return p;
        }
        return p + 1;
      });
    }, 7000);
    return () => clearInterval(t);
  }, [playing, pages.length]);
  const chapter = pages[page];
  return (
    <div className="viewer-wrap">
      {sample && (
        <p className="sample-banner">
          FICTIONAL SAMPLE · These are demonstration highlights.
        </p>
      )}
      <div className="viewer-navigation">
        <span className="eyebrow">YOUR YEAR, PAGE BY PAGE</span>
        <button
          className="icon-button"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? "Pause autoplay" : "Start autoplay"}
        >
          {playing ? <Pause /> : <Play />}
        </button>
      </div>
      <article
        className={`story-page theme-${book.theme}`}
        ref={ref}
        aria-live="polite"
      >
        <div className="row between">
          <span className="wordmark small">✱ yearbook</span>
          <span>{book.year}</span>
        </div>
        <span className="story-index">
          {String(page + 1).padStart(2, "0")} /{" "}
          {String(pages.length).padStart(2, "0")}
        </span>
        <h1>{chapter.title}</h1>
        <p className="story-subtitle">{chapter.subtitle}</p>
        {chapter.highlights.length ? (
          <div className="story-facts">
            {chapter.highlights.map((h) => (
              <section key={h.id}>
                <span className="eyebrow">
                  {h.source} / {h.label}
                </span>
                <strong>
                  {h.value} <small>{h.unit}</small>
                </strong>
                <p>{caption(h, book.tone)}</p>
              </section>
            ))}
          </div>
        ) : (
          <div className="story-decoration" aria-hidden="true">
            <span>✱</span>
            <b>
              {page === 0 ? "ALL THE LITTLE THINGS." : "HERE’S TO WHAT’S NEXT."}
            </b>
          </div>
        )}
        <div className="story-bottom">
          ONE VERY YOU STORY. <span>MADE WITH YEARBOOK ↗</span>
        </div>
      </article>
      <div className="viewer-controls">
        <Button disabled={page === 0} onClick={() => setPage(page - 1)}>
          <ArrowLeft size={18} /> Previous
        </Button>
        <span aria-label={`Page ${page + 1} of ${pages.length}`}>
          {page + 1} / {pages.length}
        </span>
        <Button
          disabled={page === pages.length - 1}
          onClick={() => setPage(page + 1)}
        >
          Next <ArrowRight size={18} />
        </Button>
      </div>
      <div className="page-dots">
        {pages.map((p, i) => (
          <button
            key={i}
            className={page === i ? "active" : ""}
            aria-label={`Go to ${p.title}`}
            aria-current={page === i ? "step" : undefined}
            onClick={() => setPage(i)}
          />
        ))}
      </div>
    </div>
  );
}
