import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useMediaQuery } from "../../lib/motion";
import { usePreviewMotion } from "../../lib/usePreviewMotion";
import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { ArrowUp, ArrowDown, Eye, EyeOff, RotateCcw } from "lucide-react";
import { useBook } from "../../lib/store";
import { chapters, updateChapter } from "../../lib/story-templates";
import StoryPage from "../yearbook/StoryPage";
gsap.registerPlugin(Flip);
export default function ChapterEditor() {
  const { book, patch, offerUndo } = useBook();
  const all = chapters(book, true);
  const [selected, setSelected] = useState(all[0]?.id);
  const listRef = useRef<HTMLOListElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const flipState = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const flipTween = useRef<gsap.core.Timeline | null>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  usePreviewMotion(previewRef, [selected]);
  useLayoutEffect(() => {
    if (flipState.current && !reduced) {
      flipTween.current = Flip.from(flipState.current, {
        duration: 0.5,
        ease: "power3.inOut",
        stagger: 0.025,
      });
    }
    flipState.current = null;
  }, [all.map((chapter) => chapter.id).join("|"), reduced]);
  useEffect(() => {
    if (reduced && listRef.current)
      Flip.killFlipsOf(Array.from(listRef.current.children), true);
    return () => {
      flipTween.current?.kill();
    };
  }, [reduced]);

  const chapter = all.find((c) => c.id === selected) || all[0];
  function reorder(id: string, dir: number) {
    const order = all.map((c) => c.id);
    const from = order.indexOf(id),
      to = from + dir;
    if (to < 0 || to >= order.length) return;
    if (!reduced && listRef.current) {
      Flip.killFlipsOf(Array.from(listRef.current.children), true);
      flipState.current = Flip.getState(Array.from(listRef.current.children));
    }
    [order[from], order[to]] = [order[to], order[from]];
    patch({ chapterOrder: order });
  }
  return (
    <>
      <a className="mobile-preview-link" href="#chapter-preview">
        See this chapter’s preview ↘
      </a>
      <div className="chapter-editor-layout">
        <section>
          <div className="section-caption">
            <h2>The table of contents.</h2>
            <span>{all.filter((c) => !c.hidden).length} visible chapters</span>
          </div>
          <p className="fineprint">
            Move, rename or hide any chapter. Only confirmed highlights and
            memories with content appear here.
          </p>
          <ol ref={listRef} className="chapter-list">
            {all.map((c, i) => (
              <li
                key={c.id}
                data-flip-id={c.id}
                className={`${c.hidden ? "hidden-chapter" : ""} ${chapter?.id === c.id ? "selected-chapter" : ""}`}
              >
                <button
                  className="chapter-select"
                  aria-pressed={chapter?.id === c.id}
                  onClick={() => setSelected(c.id)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <small>{c.kind === "quest" ? "Side quest" : c.kind}</small>
                    <strong>{c.title}</strong>
                  </span>
                </button>
                <div className="chapter-tools">
                  <button
                    className="icon-button"
                    disabled={i === 0}
                    aria-label={`Move ${c.title} up`}
                    onClick={() => reorder(c.id, -1)}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    className="icon-button"
                    disabled={i === all.length - 1}
                    aria-label={`Move ${c.title} down`}
                    onClick={() => reorder(c.id, 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`${c.hidden ? "Show" : "Hide"} chapter ${c.title}`}
                    onClick={() => {
                      patch({
                        chapterEdits: updateChapter(book, c.id, {
                          hidden: !c.hidden,
                        }),
                      });
                      if (!c.hidden)
                        offerUndo("Chapter hidden.", () => {
                          const current = useBook.getState().book;
                          useBook.getState().patch({
                            chapterEdits: updateChapter(current, c.id, {
                              hidden: false,
                            }),
                          });
                        });
                    }}
                  >
                    {c.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </li>
            ))}
          </ol>
          {chapter && (
            <div className="chapter-copy-editor">
              <span className="eyebrow">
                EDITING CHAPTER {all.indexOf(chapter) + 1}
              </span>
              <label>
                Chapter title
                <input
                  maxLength={100}
                  value={
                    book.chapterEdits.find((e) => e.id === chapter.id)?.title ??
                    chapter.title
                  }
                  onChange={(e) =>
                    patch({
                      chapterEdits: updateChapter(book, chapter.id, {
                        title: e.target.value,
                      }),
                    })
                  }
                />
              </label>
              <label>
                {chapter.kind === "opening"
                  ? "Opening note"
                  : "Chapter caption"}
                <textarea
                  value={chapter.subtitle}
                  maxLength={1200}
                  onChange={(e) =>
                    patch({
                      chapterEdits: updateChapter(book, chapter.id, {
                        subtitle: e.target.value,
                      }),
                    })
                  }
                />
              </label>
              <button
                className="small-link text-link"
                onClick={() =>
                  patch({
                    chapterEdits: book.chapterEdits.map((e) =>
                      e.id === chapter.id ? { id: e.id, hidden: e.hidden } : e,
                    ),
                  })
                }
              >
                <RotateCcw size={14} /> Restore original title and caption
              </button>
            </div>
          )}
          <p className="fineprint achievement-rule">
            Achievement cards use only memories you marked “Something I’m proud
            of” and milestones you entered. No inferred awards or scores. Hide
            or remove them at any time.
          </p>
        </section>
        <aside
          ref={previewRef}
          className="live-preview chapter-live-preview"
          id="chapter-preview"
        >
          <div className="preview-label">
            <span className="status-dot" />{" "}
            {chapter?.hidden ? "HIDDEN FROM YOUR YEARBOOK" : "CHAPTER PREVIEW"}
          </div>
          {chapter && (
            <StoryPage
              book={book}
              chapter={chapter}
              index={all.indexOf(chapter)}
              total={all.length}
              compact
            />
          )}
        </aside>
      </div>
    </>
  );
}
