import { useMediaQuery } from "../../lib/motion";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  LayoutGrid,
  X,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { useBook } from "../../lib/store";
import { chapters } from "../../lib/story-templates";
import { Button } from "../../components/ui/Button";
import StorySheet from "./StorySheet";
export default function Viewer() {
  const { book, sample, go } = useBook();
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const pages = chapters(book);
  const [page, setPage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cinema = useRef<HTMLDivElement>(null);
  const cinemaButton = useRef<HTMLButtonElement>(null);
  const [immersive, setImmersive] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = Math.min(page, Math.max(0, pages.length - 1));
  function navigate(n: number) {
    setPage(Math.max(0, Math.min(pages.length - 1, n)));
    setPlaying(false);
    setSelecting(false);
  }
  useEffect(() => {
    if (!ref.current || reduced)
      return;
    const ctx = gsap.context(() => {
      const timeline = gsap.timeline();
      timeline.fromTo(
        ref.current,
        { opacity: 0, y: 25, rotateY: -7, scale: 0.975 },
        {
          opacity: 1,
          y: 0,
          rotateY: 0,
          scale: 1,
          duration: 0.65,
          ease: "power3.out",
        },
      );
      timeline.from(
        ".page-kicker, .cover-title, .story-page > h1, .story-subtitle, .story-facts > section, .memory-story, .achievement-card",
        {
          opacity: 0,
          y: 18,
          duration: 0.55,
          stagger: 0.08,
          ease: "power3.out",
        },
        0.12,
      );
      timeline.from(
        ".cover-art, .closing-art",
        {
          opacity: 0,
          scale: 0.83,
          rotation: -10,
          duration: 0.85,
          ease: "back.out(1.4)",
        },
        0.18,
      );
    }, ref);
    return () => ctx.revert();
  }, [current, selecting, reduced]);
  useEffect(() => {
    if (!immersive) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cinemaButton.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setImmersive(false);
        return;
      }
      if (event.key !== "Tab") return;
      const controls = Array.from(
        cinema.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]',
        ) || [],
      ).filter((el) => el.getClientRects().length);
      const first = controls[0],
        last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", key);
      cinemaButton.current?.focus({ preventScroll: true });
    };
  }, [immersive]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]",
        )
      )
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        setPlaying(false);
        setSelecting(false);
        setPage((p) =>
          Math.max(
            0,
            Math.min(pages.length - 1, p + (e.key === "ArrowRight" ? 1 : -1)),
          ),
        );
      }
    };
    const visibility = () => {
      if (document.hidden) setPlaying(false);
    };
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [pages.length]);
  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);
  useEffect(() => {
    if (!playing) return;
    if (current >= pages.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setPage((p) => p + 1), 9000);
    return () => clearTimeout(timer);
  }, [playing, current, pages.length]);
  if (!pages.length)
    return (
      <div className="panel empty">
        <h2>Your chapters are hidden.</h2>
        <p>Show at least one chapter to see your yearbook.</p>
        <Button onClick={() => go("review")}>Edit chapter order</Button>
      </div>
    );
  return (
    <div
      ref={cinema}
      data-kind={pages[current]?.kind}
      className={`viewer-experience ${immersive ? "is-immersive" : ""}`}
      role={immersive ? "dialog" : undefined}
      aria-modal={immersive ? true : undefined}
      aria-label={immersive ? "Yearbook cinema view" : undefined}
    >
      {sample && (
        <p className="sample-banner">
          FICTIONAL SAMPLE · Illustrative memories and numbers, never your data.
        </p>
      )}
      <div className="viewer-toolbar">
        <div>
          <span className="eyebrow">
            {book.name
              ? `${book.name}’s personal edition`
              : "YOUR PERSONAL EDITION"}
          </span>
          <p>
            {current + 1} of {pages.length} chapters
          </p>
        </div>
        <div className="row">
          <button
            ref={cinemaButton}
            className="viewer-cinema-button"
            onClick={() => setImmersive(!immersive)}
            aria-pressed={immersive}
          >
            {immersive ? <Minimize2 size={15} /> : <Maximize2 size={15} />}{" "}
            {immersive ? "Exit cinema" : "Cinema view"}
          </button>
          <Button
            className="quiet-button"
            onClick={() => {
              setSelecting(!selecting);
              setPlaying(false);
            }}
          >
            {selecting ? <X size={16} /> : <LayoutGrid size={16} />} Chapter
            select
          </Button>
          <button
            className="icon-button"
            aria-label={playing ? "Pause autoplay" : "Start autoplay"}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>
        </div>
      </div>
      {selecting ? (
        <div
          className={`chapter-select-grid ${book.gameMode ? "game-select" : ""}`}
        >
          <div className="chapter-select-intro">
            <span className="eyebrow">YOUR YEAR, AT A GLANCE</span>
            <h2>Choose a chapter.</h2>
            <p>Every part of the story has a place.</p>
          </div>
          {pages.map((c, i) => (
            <button
              key={c.id}
              onClick={() => navigate(i)}
              className={current === i ? "current" : ""}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              <small>{c.kind === "quest" ? "Side quest" : c.kind}</small>
              <strong>{c.title}</strong>
              <ArrowUpRightIcon />
            </button>
          ))}
        </div>
      ) : (
        <div className="viewer-layout">
          <aside className="chapter-rail" aria-label="Chapters">
            {pages.map((c, i) => (
              <button
                key={c.id}
                aria-current={current === i ? "step" : undefined}
                onClick={() => navigate(i)}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                <span>{c.title}</span>
              </button>
            ))}
          </aside>
          <div className="viewer-stage">
            <div
              ref={ref}
              className="swipe-story"
              onPointerDown={(e) => {
                if (e.pointerType === "touch")
                  touch.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                if (!touch.current) return;
                const dx = e.clientX - touch.current.x,
                  dy = e.clientY - touch.current.y;
                touch.current = null;
                if (Math.abs(dx) > 55 && Math.abs(dy) < 80)
                  navigate(current + (dx < 0 ? 1 : -1));
              }}
              onPointerCancel={() => {
                touch.current = null;
              }}
            >
              <StorySheet
                book={book}
                chapter={pages[current]}
                index={current}
                total={pages.length}
              />
            </div>
            <div className="viewer-controls">
              <Button
                disabled={current === 0}
                onClick={() => navigate(current - 1)}
              >
                <ArrowLeft size={17} /> Previous
              </Button>
              <span role="status" aria-live="polite">
                {current + 1} / {pages.length}
              </span>
              <Button
                disabled={current === pages.length - 1}
                onClick={() => navigate(current + 1)}
              >
                Next <ArrowRight size={17} />
              </Button>
            </div>
            <div
              className="chapter-progress"
              role="progressbar"
              aria-label="Chapter progress"
              aria-valuemin={1}
              aria-valuemax={pages.length}
              aria-valuenow={current + 1}
            >
              <span
                style={{ width: `${((current + 1) / pages.length) * 100}%` }}
              />
            </div>
            <nav className="viewer-chapter-dots" aria-label="Jump to chapter">
              {pages.map((chapter, index) => (
                <button
                  key={chapter.id}
                  aria-label={`Read chapter ${index + 1}: ${chapter.title}`}
                  aria-current={index === current ? true : undefined}
                  onClick={() => navigate(index)}
                >
                  <span />
                </button>
              ))}
            </nav>
            <p className="viewer-hint">
              Use the arrow keys, swipe, or take it one page at a time.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
function ArrowUpRightIcon() {
  return (
    <span className="chapter-arrow" aria-hidden="true">
      ↗
    </span>
  );
}
