import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useMediaQuery } from "../../lib/motion";
import { useBook } from "../../lib/store";
import type { Book } from "../../lib/validation/schema";
export default function Themes() {
  const { book, patch } = useBook();
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useGSAP(
    () => {
      if (!reduced)
        gsap.fromTo(
          ".theme-option.selected .theme-swatch",
          { scale: 0.97 },
          { scale: 1, duration: 0.3, ease: "power2.out" },
        );
    },
    { scope: ref, dependencies: [book.theme, reduced], revertOnUpdate: true },
  );
  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">04 / SET THE MOOD</span>
        <h1>Same year. Your style.</h1>
        <p>Choose a visual language for your personal edition.</p>
      </div>
      <div className="theme-grid" ref={ref}>
        {(["editorial", "scrapbook", "afterhours"] as const).map((theme) => (
          <button
            key={theme}
            aria-pressed={book.theme === theme}
            className={`theme-option ${book.theme === theme ? "selected" : ""}`}
            onClick={() => patch({ theme })}
          >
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
              <span>{book.theme === theme ? "● Selected" : "○ Select"}</span>
            </div>
          </button>
        ))}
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
      <h2 className="section-title">How should it read?</h2>
      <div className="tone-grid">
        {(["Wholesome", "Funny", "Roast"] as Book["tone"][]).map((tone, i) => (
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
        ))}
      </div>
      <p className="fineprint">
        Captions are made on your device from local templates. Your facts stay
        yours. Edit any caption in Review.
      </p>
    </>
  );
}
