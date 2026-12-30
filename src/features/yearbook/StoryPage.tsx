import { voiceCopy } from "../../lib/story-templates/voices";
import type { CSSProperties } from "react";
import { ArrowUpRight, Compass, Flag, BookOpen, Sparkles } from "lucide-react";
import { accentColor, type Book } from "../../lib/validation/schema";
import { captionFor, type Chapter } from "../../lib/story-templates";
export function Avatar({ book }: { book: Book }) {
  const a = book.profile.avatar;
  return a ? (
    <div className="portrait-crop">
      <img
        src={a.image}
        alt={book.name ? `${book.name}’s portrait` : "Your portrait"}
        style={{
          objectPosition: `${a.x}% ${a.y}%`,
          transform: `scale(${a.zoom})`,
          transformOrigin: `${a.x}% ${a.y}%`,
        }}
      />
    </div>
  ) : (
    <div className="portrait-monogram" aria-hidden="true">
      {book.name ? Array.from(book.name)[0].toUpperCase() : "✱"}
    </div>
  );
}
export default function StoryPage({
  book,
  chapter,
  index = 0,
  total = 1,
  compact = false,
}: {
  book: Book;
  chapter: Chapter;
  index?: number;
  total?: number;
  compact?: boolean;
}) {
  const c = chapter;
  return (
    <article
      className={`story-page composed-page theme-${book.theme} chapter-${c.kind} ${book.gameMode ? "game-details" : ""} ${compact ? "compact-story" : ""}`}
      data-voice={book.tone}
      style={{ "--story-accent": accentColor(book) } as CSSProperties}
    >
      <header className="page-masthead">
        <span className="wordmark small">✱ yearbook</span>
        <span>{book.year} / PERSONAL EDITION</span>
      </header>
      <div className="page-kicker">
        <span>
          {String(index + 1).padStart(2, "0")} —{" "}
          {c.kind === "recap"
            ? "THE COLLECTION"
            : c.kind === "cover"
              ? "A LIFE IN CHAPTERS"
              : c.kind === "quest"
                ? "SIDE QUEST"
                : c.kind === "achievement"
                  ? "PERSONAL MILESTONE"
                  : c.kind === "closing"
                    ? "TO BE CONTINUED"
                    : "FROM THE MEMORY BOOK"}
        </span>
        {book.gameMode && (
          <span className="chapter-symbol">
            {c.kind === "quest" ? (
              <Compass size={18} />
            ) : c.kind === "achievement" ? (
              <Flag size={18} />
            ) : (
              <BookOpen size={18} />
            )}
          </span>
        )}
      </div>
      {c.kind === "cover" ? (
        <>
          <div className="cover-title">
            <span className="cover-small">THIS WAS</span>
            <h1>{c.title}</h1>
            <p>{c.subtitle}</p>
            {c.narration && <p className="story-voice-note">{c.narration}</p>}
          </div>
          <div className="cover-art">
            <span className="cover-orbit" aria-hidden="true" />
            <Avatar book={book} />
            <span className="cover-year" aria-hidden="true">
              {String(book.year).slice(-2)}
            </span>
            {book.profile.word && (
              <div className="word-card">
                <span>WORD OF THE YEAR</span>
                <strong>{book.profile.word}</strong>
              </div>
            )}
          </div>
          {book.profile.interests.length > 0 && (
            <div className="interest-line">
              {book.profile.interests.map((i) => (
                <span key={i}>{i}</span>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <h1>{c.title}</h1>
          {c.subtitle && (
            <p
              className={`story-subtitle ${c.kind === "opening" ? "opening-note" : ""}`}
            >
              {c.subtitle}
            </p>
          )}
          {c.narration && <p className="story-voice-note">{c.narration}</p>}
          {c.highlights.length > 0 && (
            <div className="story-facts collectible-grid">
              {c.highlights.map((h, i) => (
                <section key={h.id}>
                  <span className="card-number">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="eyebrow">
                    {h.source} / {h.label}
                  </span>
                  <strong>
                    {h.value} <small>{h.unit}</small>
                  </strong>
                  <p>{captionFor(book, h)}</p>
                </section>
              ))}
            </div>
          )}
          {c.memories.map((m) => (
            <div className="memory-story" key={m.id}>
              {m.photo && (
                <figure>
                  <img
                    src={m.photo}
                    alt={m.caption || m.title || "A personal memory"}
                  />
                </figure>
              )}
              {m.text.trim() && <p className="memory-prose">{m.text}</p>}
              {c.kind === "achievement" && (
                <span className="achievement-note">
                  <Flag size={15} /> {voiceCopy[book.tone].milestoneNote}
                </span>
              )}
            </div>
          ))}
          {c.achievements.map((a, i) => (
            <div className="achievement-card" key={i}>
              <Flag size={26} />
              <span>{a}</span>
              <small>PERSONAL MILESTONE</small>
            </div>
          ))}
          {c.kind === "closing" && (
            <div className="closing-art">
              <ArrowUpRight aria-hidden="true" />
              <p>{book.year + 1}</p>
            </div>
          )}
          {c.kind === "opening" && (
            <span className="note-signature">
              — {book.name || "Me"}, {book.year}
            </span>
          )}
        </>
      )}
      <footer className="story-bottom">
        <span>
          {book.name
            ? `AN EDITION OF ${book.name.toUpperCase()}`
            : "A YEAR TO COME BACK TO"}
        </span>
        <span>
          {String(index + 1).padStart(2, "0")} /{" "}
          {String(total).padStart(2, "0")} <Sparkles size={11} />
        </span>
      </footer>
    </article>
  );
}
