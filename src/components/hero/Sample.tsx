import { useMemo, useState } from "react";
import { ArrowUpRight, LockKeyhole, ImagePlus, PenLine } from "lucide-react";
import { sampleBook } from "../../lib/validation/schema";
import { chapters } from "../../lib/story-templates";
import StoryPage from "../../features/yearbook/StoryPage";
export default function Sample({
  open,
  start,
}: {
  open: () => void;
  start: () => void;
}) {
  const book = useMemo(() => sampleBook(), []);
  const all = chapters(book);
  const pages = [
    all[0],
    all.find((c) => c.kind === "quest")!,
    all.find((c) => c.kind === "recap")!,
  ];
  const [page, setPage] = useState(0);
  return (
    <>
      <section className="sample-section">
        <div className="sample-explainer">
          <span className="eyebrow">MORE THAN YOUR NUMBERS</span>
          <h2>
            A year is made
            <br />
            of <em>moments.</em>
          </h2>
          <p>
            The walk you took. The thing you finally made. The song you kept
            coming back to. There’s a place for all of it.
          </p>
          <div
            className="sample-tabs"
            role="tablist"
            aria-label="Sample chapters"
          >
            {["The cover", "A personal memory", "An app recap"].map(
              (label, i) => (
                <button
                  role="tab"
                  aria-selected={page === i}
                  onClick={() => setPage(i)}
                  key={label}
                >
                  <span>0{i + 1}</span>
                  {label}
                  <ArrowUpRight size={16} />
                </button>
              ),
            )}
          </div>
          <button className="text-link" onClick={open}>
            Explore the complete sample ↗
          </button>
          <p className="fineprint">
            Fictional sample. Your edition starts with your own words.
          </p>
        </div>
        <div className="homepage-preview">
          <div className="preview-label">
            A REAL YEARBOOK LAYOUT · FICTIONAL CONTENT
          </div>
          <StoryPage
            book={book}
            chapter={pages[page]}
            index={page}
            total={3}
            compact
          />
        </div>
      </section>
      <section className="support-strip">
        <article>
          <PenLine size={24} />
          <h3>No recap? Still your year.</h3>
          <p>
            Start with a memory or a milestone. A meaningful yearbook doesn’t
            need app statistics.
          </p>
          <button onClick={start}>Start with a memory ↗</button>
        </article>
        <article>
          <ImagePlus size={24} />
          <h3>Bring what you have.</h3>
          <p>
            Add screenshots or type your highlights. Optional OCR extracts text
            for you to review. Pasted links are bookmarks only.
          </p>
        </article>
        <article>
          <LockKeyhole size={24} />
          <h3>Personal means private.</h3>
          <p>
            Photos, OCR and drafts stay in this browser. No account, tracking or
            remote processing. Download a backup before clearing browser
            storage.
          </p>
        </article>
      </section>
    </>
  );
}
