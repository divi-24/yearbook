import { usePreviewMotion } from "../../lib/usePreviewMotion";
import { useState, useRef } from "react";
import { Camera, ArrowRight, Trash2 } from "lucide-react";
import { useBook } from "../../lib/store";
import { accents, type Profile } from "../../lib/validation/schema";
import { chapters } from "../../lib/story-templates";
import { preparePhoto } from "../../lib/images";
import StoryPage, { Avatar } from "../yearbook/StoryPage";
import { Button } from "../../components/ui/Button";
const interests = [
  "Music",
  "Reading",
  "Making things",
  "Food",
  "Movement",
  "Exploring",
  "Games",
  "Learning",
  "Friends & family",
  "Quiet moments",
];
export default function Personal() {
  const { book, patch, go, notify } = useBook();
  const [busy, setBusy] = useState(false);
  const previewRef = useRef<HTMLElement>(null);
  usePreviewMotion(previewRef, [
    book.profile.accent,
    book.profile.avatar?.image,
  ]);
  const edit = (p: Partial<Profile>) =>
    patch({ profile: { ...book.profile, ...p } });
  return (
    <>
      <div className="workspace-heading">
        <span className="eyebrow">01 / A PERSONAL EDITION</span>
        <h1>
          Make room for <em>you.</em>
        </h1>
        <p>
          A name, a feeling, a few things you love. Everything here is optional.
        </p>
        <button
          className="skip-personal text-link"
          onClick={() => go("collect")}
        >
          Skip for now <ArrowRight size={15} />
        </button>
      </div>
      <a className="mobile-preview-link" href="#cover-preview">
        See your cover preview ↘
      </a>
      <div className="personal-layout">
        <section className="personal-editor">
          <div className="editor-section">
            <span className="section-number">01</span>
            <div>
              <h2>The person behind the pages.</h2>
              <div className="identity-portrait">
                <Avatar book={book} />
                <div>
                  <strong>{book.name || "Hello, main character."}</strong>
                  <span>
                    {book.profile.avatar
                      ? "Looking like your kind of year."
                      : "Your name. Your face. Your story."}
                  </span>
                </div>
                <span className="portrait-spark" aria-hidden="true">
                  ✳
                </span>
              </div>
              <label>
                Display name or nickname
                <input
                  value={book.name}
                  maxLength={60}
                  placeholder="Your name, or simply ‘Me’"
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </label>
              <div className="avatar-tools">
                <label className="photo-upload">
                  <Camera size={20} />
                  {busy
                    ? "Preparing photo…"
                    : book.profile.avatar
                      ? "Replace portrait"
                      : "Add a portrait"}
                  <input
                    aria-label="Upload avatar"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={busy}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      setBusy(true);
                      const id = book.id;
                      try {
                        const image = await preparePhoto(f);
                        const current = useBook.getState().book;
                        if (current.id === id)
                          patch({
                            profile: {
                              ...current.profile,
                              avatar: { image, x: 50, y: 50, zoom: 1 },
                            },
                          });
                      } catch (e) {
                        notify(
                          e instanceof Error
                            ? e.message
                            : "Could not prepare photo.",
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </label>
                {book.profile.avatar && (
                  <button
                    className="icon-button"
                    aria-label="Remove avatar"
                    onClick={() => edit({ avatar: undefined })}
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
              {book.profile.avatar && (
                <fieldset className="crop-controls">
                  <legend>Position your portrait</legend>
                  {(
                    [
                      ["x", "Horizontal position", 0, 100, 0.1],
                      ["y", "Vertical position", 0, 100, 0.1],
                      ["zoom", "Portrait zoom", 1, 2.5, 0.01],
                    ] as const
                  ).map(([key, label, min, max, step]) => (
                    <label key={key}>
                      {label}
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={book.profile.avatar![key]}
                        onChange={(e) =>
                          edit({
                            avatar: {
                              ...book.profile.avatar!,
                              [key]: +e.target.value,
                            },
                          })
                        }
                      />
                    </label>
                  ))}
                </fieldset>
              )}
              <p className="fineprint">
                Photos are resized on your device. PNG, JPEG or WebP, up to 15
                MB.
              </p>
            </div>
          </div>
          <div className="editor-section">
            <span className="section-number">02</span>
            <div>
              <h2>Give the year a feeling.</h2>
              <label>
                Your year in one line
                <textarea
                  rows={2}
                  maxLength={160}
                  value={book.profile.description}
                  placeholder="The year I learned to slow down."
                  onChange={(e) => edit({ description: e.target.value })}
                />
              </label>
              <label>
                Word of the year
                <input
                  maxLength={40}
                  value={book.profile.word}
                  placeholder="e.g. Curiosity"
                  onChange={(e) => edit({ word: e.target.value })}
                />
              </label>
              <label>Accent colour</label>
              <div className="accent-options">
                {Object.entries(accents).map(([id, a]) => (
                  <button
                    key={id}
                    style={{ "--swatch": a.light } as React.CSSProperties}
                    aria-pressed={book.profile.accent === id}
                    aria-label={`${a.name} accent`}
                    onClick={() => edit({ accent: id as Profile["accent"] })}
                  >
                    <span />
                    {a.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="editor-section">
            <span className="section-number">03</span>
            <div>
              <h2>Your kind of things.</h2>
              <p className="fineprint">Choose what belongs on your cover.</p>
              <div className="interest-picker">
                {interests.map((i) => (
                  <button
                    key={i}
                    aria-pressed={book.profile.interests.includes(i)}
                    onClick={() =>
                      edit({
                        interests: book.profile.interests.includes(i)
                          ? book.profile.interests.filter((v) => v !== i)
                          : [...book.profile.interests, i].slice(0, 10),
                      })
                    }
                  >
                    {i}
                  </button>
                ))}
              </div>
              <details className="opening-disclosure">
                <summary>Add an opening note</summary>
                <label>
                  A few words before the story begins
                  <textarea
                    value={book.profile.openingNote}
                    maxLength={1200}
                    placeholder="Dear future me…"
                    onChange={(e) => edit({ openingNote: e.target.value })}
                  />
                </label>
              </details>
            </div>
          </div>
          <Button className="blue" onClick={() => go("collect")}>
            Start collecting <ArrowRight size={18} />
          </Button>
        </section>
        <aside ref={previewRef} className="live-preview" id="cover-preview">
          <div className="preview-label">
            <span className="status-dot" /> YOUR COVER, TAKING SHAPE{" "}
            <span className="live-badge">LIVE</span>
          </div>
          <StoryPage
            book={book}
            chapter={chapters(book, true).find((c) => c.id === "cover")!}
            compact
          />
          <p className="fineprint">
            One of one. Made from the little things that make you, you.
          </p>
        </aside>
      </div>
    </>
  );
}
