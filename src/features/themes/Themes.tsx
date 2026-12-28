import { useBook } from "../../lib/store";
import type { Book } from "../../lib/validation/schema";
export default function Themes() {
  const { book, patch } = useBook();
  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">03 / SET THE MOOD</span>
        <h1>Same year. Your style.</h1>
        <p>A little editorial? A little chaotic? Pick your kind of keepsake.</p>
      </div>
      <div className="theme-grid">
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
      <h2 className="section-title">And the voice?</h2>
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
