import { usePreviewMotion } from "../../lib/usePreviewMotion";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useMediaQuery } from "../../lib/motion";
import { useBook } from "../../lib/store";
import StoryPage from "../yearbook/StoryPage";
import { chapters } from "../../lib/story-templates";
import type { Book } from "../../lib/validation/schema";
export default function Themes() {
  const { book, patch } = useBook();
  const ref = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  usePreviewMotion(previewRef, [book.theme, book.gameMode]);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useGSAP(
    () => {
      if (!reduced)
        gsap.fromTo(
          ".theme-option.selected .theme-swatch",
          { scale: 0.96, rotation: -1.5 },
          {
            scale: 1,
            rotation: 0,
            duration: 0.6,
            ease: "back.out(1.5)",
            clearProps: "transform",
          },
        );
    },
    { scope: ref, dependencies: [book.theme, reduced], revertOnUpdate: true },
  );
  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">04 / SET THE MOOD</span>
        <h1>
          Find your <em>feeling.</em>
        </h1>
        <p>Choose a visual language for your personal edition.</p>
      </div>
      <a className="mobile-preview-link" href="#style-preview">
        See this look on your cover ↘
      </a>
      <div className="style-studio">
        <section className="style-controls">
          <div className="studio-section-label">
            <span>01 / THE LOOK</span>
            <span>THREE WAYS TO BE YOU</span>
          </div>
          <div className="theme-grid" ref={ref}>
            {(["editorial", "scrapbook", "afterhours"] as const).map(
              (theme) => (
                <button
                  key={theme}
                  aria-pressed={book.theme === theme}
                  className={`theme-option ${book.theme === theme ? "selected" : ""}`}
                  onClick={() => patch({ theme })}
                >
                  <span className="theme-check" aria-hidden="true">
                    ✓
                  </span>
                  <div className={`theme-swatch theme-${theme}`}>
                    <span>YOUR {book.year}</span>
                    <strong>
                      Quite
                      <br />a year<span className="accent">.</span>
                    </strong>
                    <span className="swatch-star">✱</span>
                  </div>
                  <div className="row between">
                    <b>{theme[0].toUpperCase() + theme.slice(1)}</b>
                    <small className="theme-personality">
                      {theme === "editorial"
                        ? "Clean & timeless"
                        : theme === "scrapbook"
                          ? "Playful & personal"
                          : "Bold after dark"}
                    </small>
                    <span>
                      {book.theme === theme ? "● Selected" : "○ Select"}
                    </span>
                  </div>
                </button>
              ),
            )}
          </div>
          <div className="game-mode-option">
            <div>
              <span className="eyebrow">AN OPTIONAL LAYER</span>
              <h2>A little sense of adventure.</h2>
              <p>
                Chapter-select cards, collection numbers and side-quest details.
                Your own milestones, with no scores or rankings.
              </p>
            </div>
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={book.gameMode}
                onChange={(e) => patch({ gameMode: e.target.checked })}
              />
              <span>Game-inspired details</span>
            </label>
          </div>
          <h2 className="section-title">Give it a voice.</h2>
          <div className="tone-grid">
            {(["Wholesome", "Funny", "Roast"] as Book["tone"][]).map(
              (tone, i) => (
                <button
                  aria-pressed={book.tone === tone}
                  className={`panel ${book.tone === tone ? "selected" : ""}`}
                  key={tone}
                  onClick={() => patch({ tone })}
                >
                  <b>
                    {["♡", "☺", "♨"][i]} {tone}
                  </b>
                  <p>
                    {
                      [
                        "A year worth remembering.",
                        "The receipts have entered the chat.",
                        "And you said you did nothing.",
                      ][i]
                    }
                  </p>
                </button>
              ),
            )}
          </div>
          <p className="fineprint">
            Captions are made on your device from local templates. Your facts
            stay yours. Edit any caption in Review.
          </p>
        </section>
        <aside
          ref={previewRef}
          className="live-preview style-live-preview"
          id="style-preview"
        >
          <div className="preview-label">
            <span className="status-dot" /> YOUR YEAR. YOUR LOOK.{" "}
            <span className="live-badge">LIVE</span>
          </div>
          <StoryPage
            book={book}
            chapter={chapters(book, true).find((c) => c.id === "cover")!}
            compact
          />
          <p className="fineprint">
            {book.theme === "editorial"
              ? "Quiet confidence. A modern classic."
              : book.theme === "scrapbook"
                ? "A little messy. A lot of heart."
                : "For a year that glows differently after dark."}
          </p>
        </aside>
      </div>
    </>
  );
}
