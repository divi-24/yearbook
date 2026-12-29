import { useEffect, useRef, useState } from "react";
import { useViewportSafety } from "./lib/useViewportSafety";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import {
  Music2,
  Code2,
  Sandwich,
  Dumbbell,
  Gamepad2,
  Plus,
  ArrowUpRight,
  ArrowLeft,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Hero from "./components/hero/Hero";
import { Button } from "./components/ui/Button";
import { lazy, Suspense } from "react";
import Personal from "./features/personal/Personal";
import Sample from "./components/hero/Sample";
import { hasContent } from "./lib/story-templates";
import Collect from "./features/import/Collect";
import Review from "./features/review/Review";
import Themes from "./features/themes/Themes";
const Viewer = lazy(() => import("./features/yearbook/Viewer"));
const Export = lazy(() => import("./features/export/Export"));
import { useBook } from "./lib/store";
import {
  bookSchema,
  newBook,
  sampleBook,
  categories,
  type Book,
} from "./lib/validation/schema";
import { db, readDrafts, saveDraft } from "./lib/storage";
gsap.registerPlugin(useGSAP);
const steps = [
  "personal",
  "collect",
  "review",
  "themes",
  "viewer",
  "export",
] as const;
export default function App() {
  useViewportSafety();
  const {
    book,
    sample,
    screen,
    notice,
    setBook,
    go: changeScreen,
    notify,
    undoAction,
    undo,
  } = useBook();
  const [drafts, setDrafts] = useState<Book[]>([]);
  const [saved, setSaved] = useState("");
  const [collectionMode, setCollectionMode] = useState<"memories" | "apps">(
    "memories",
  );
  const [initialCategory, setInitialCategory] = useState<
    (typeof categories)[number]
  >(categories[0]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [manage, setManage] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLElement>(null);
  const pending = useRef<Promise<unknown>>(Promise.resolve());
  function go(destination: typeof screen) {
    if (screen !== "home" && !sample) {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const validated = bookSchema.safeParse(book);
      if (validated.success) {
        pending.current = pending.current
          .then(() => saveDraft(validated.data))
          .catch(() =>
            notify("Could not save your draft. Export JSON to keep a copy."),
          );
      }
    }
    changeScreen(destination);
  }
  useEffect(() => {
    pending.current
      .then(() => readDrafts())
      .then(setDrafts)
      .catch(() =>
        notify(
          "Browser storage is unavailable. You can still build and download your yearbook.",
        ),
      );
  }, [screen, notify]);
  useEffect(() => {
    if (screen === "home" || sample) return;
    setSaved("Saving…");
    const timer = setTimeout(() => {
      pending.current = pending.current
        .then(() => saveDraft(book))
        .then(() => setSaved("Saved in this browser"))
        .catch(() => {
          setSaved("Not saved");
          notify("Could not save your draft. Export JSON to keep a copy.");
        });
    }, 450);
    saveTimer.current = timer;
    return () => clearTimeout(timer);
  }, [book, screen, sample, notify]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(""), 6000);
    return () => clearTimeout(timer);
  }, [notice, notify, undoAction]);
  useGSAP(
    () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(".hero-copy h1 .line", {
        y: 35,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power3.out",
      });
      gsap.from(".hero-art .recap-card", {
        y: 30,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: "power3.out",
      });
      gsap.from(
        ".workspace-heading, .collection-grid, .theme-grid, .export-grid",
        { y: 14, opacity: 0, duration: 0.4, stagger: 0.06 },
      );
    },
    { scope: shell, dependencies: [screen], revertOnUpdate: true },
  );
  useEffect(() => {
    if (screen !== "home") heading.current?.focus();
  }, [screen]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = shell.current!;
    const over = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest(
        ".button, .category-tile",
      );
      if (target)
        gsap.to(target, { scale: 1.025, duration: 0.2, overwrite: true });
    };
    const out = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest(
        ".button, .category-tile",
      );
      if (target) gsap.to(target, { scale: 1, duration: 0.2, overwrite: true });
    };
    root.addEventListener("pointerover", over);
    root.addEventListener("pointerout", out);
    return () => {
      root.removeEventListener("pointerover", over);
      root.removeEventListener("pointerout", out);
      gsap.killTweensOf(root.querySelectorAll(".button, .category-tile"));
    };
  }, []);
  function start() {
    setInitialCategory(categories[0]);
    setBook(newBook());
    setCollectionMode("memories");
    go("personal");
  }
  function sampleStart() {
    setBook(sampleBook(), true);
    go("viewer");
  }
  function next() {
    const parsed = bookSchema.safeParse({
      ...book,
      milestones: book.milestones.filter(Boolean),
    });
    if (!parsed.success) {
      notify(
        "Please complete each highlight’s app, label and value before continuing.",
      );
      return;
    }
    if (screen === "review" && !hasContent(book)) {
      notify(
        "Add a memory, a description of your year, or a confirmed highlight.",
      );
      return;
    }
    setBook(parsed.data, sample);
    go(
      steps[
        Math.min(
          steps.indexOf(screen as (typeof steps)[number]) + 1,
          steps.length - 1,
        )
      ],
    );
  }
  async function removeAll() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    await pending.current;
    await db.drafts.clear();
    setDrafts([]);
    setBook(newBook());
    changeScreen("home");
    setConfirmDelete(false);
    notify("All local drafts, photos and screenshots deleted.");
  }
  return (
    <div ref={shell}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <button
          className="wordmark"
          aria-label="Yearbook home"
          onClick={() => go("home")}
        >
          <span>✱</span> yearbook
        </button>
        <nav aria-label="Main navigation">
          <a
            href="#explore"
            onClick={() => {
              if (screen !== "home") go("home");
            }}
          >
            Explore wraps
          </a>
          <a
            href="#how-it-works"
            onClick={() => {
              if (screen !== "home") go("home");
            }}
          >
            How it works
          </a>
        </nav>
        <div className="header-actions">
          <span className="edition">2026 EDITION</span>
          <Button onClick={start}>
            Build my year <ArrowUpRight size={19} />
          </Button>
        </div>
      </header>
      {screen === "home" ? (
        <main id="main">
          <section className="hero">
            <div className="hero-copy">
              <span className="hero-pill">YOUR YEAR, ALL TOGETHER</span>
              <h1>
                <span className="line">you had a year.</span>
                <span className="line">we brought</span>
                <span className="line">
                  the <em>receipts.</em>
                </span>
              </h1>
              <p className="hero-subtitle">
                All your recaps. One very you story.
              </p>
              <div className="hero-actions">
                <Button className="blue" onClick={start}>
                  Build my year <ArrowUpRight />
                </Button>
                <button className="text-link" onClick={sampleStart}>
                  Try a sample
                </button>
              </div>
              <p className="privacy-line">
                Free. No signup. Your screenshots stay yours.
              </p>
              {drafts.length > 0 && (
                <button
                  className="resume-link"
                  onClick={() => {
                    setBook(drafts[0]);
                    go("collect");
                  }}
                >
                  ↳ Resume {drafts[0].name || "your"} {drafts[0].year} edition{" "}
                  <span>
                    ({drafts[0].highlights.length} highlights ·{" "}
                    {drafts[0].memories.length} memories)
                  </span>
                </button>
              )}
            </div>
            <Hero />
          </section>
          <section id="explore" className="explore">
            <div className="explore-content">
              <h2>Every app. Every era.</h2>
              <p>Bring your recaps. We’ll bring them together.</p>
              <div className="category-grid">
                {[
                  ["Music", Music2],
                  ["Coding", Code2],
                  ["Food", Sandwich],
                  ["Fitness", Dumbbell],
                  ["Gaming", Gamepad2],
                  ["Add anything", Plus],
                ].map(([label, Icon], i) => (
                  <button
                    className="category-tile"
                    key={String(label)}
                    onClick={() => {
                      start();
                      setCollectionMode("apps");
                      changeScreen("collect");
                      setInitialCategory(categories[i === 5 ? 6 : i]);
                      notify(
                        `Add your ${label === "Add anything" ? "personal" : String(label).toLowerCase()} highlights using screenshots or manual entry.`,
                      );
                    }}
                  >
                    <Icon size={45} strokeWidth={2.5} />
                    <span>{String(label)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="share-demo">
              <span className="made-to-share">
                Made to
                <br />
                share <i>⤵</i>
              </span>
              <button
                className="phone"
                aria-label="Open sample yearbook"
                onClick={sampleStart}
              >
                <span className="phone-camera" />
                <span className="phone-status">
                  9:41 <span>▰ ▰</span>
                </span>
                <span className="phone-brand">
                  ✱ yearbook <span>☰</span>
                </span>
                <strong>
                  My 2026
                  <br />
                  <em>Yearbook</em>
                </strong>
                <div className="phone-collage">
                  <span>✱</span>
                  <i>26</i>
                  <b>
                    what a<br />
                    time to
                    <br />
                    be me.
                  </b>
                </div>
                <span className="phone-footer">
                  THE LITTLE THINGS WERE BIG.
                </span>
              </button>
            </div>
          </section>
          <Sample open={sampleStart} start={start} />
          <section className="how-section" id="how-it-works">
            <span className="eyebrow">NO COMPLICATED PLOT TWISTS.</span>
            <h2>Your year, in three little steps.</h2>
            <div className="how-grid">
              {[
                [
                  "01",
                  "Bring your recaps.",
                  "Upload screenshots or type in the moments that mattered. Any app, any era.",
                ],
                [
                  "02",
                  "Make it very you.",
                  "Review your highlights, choose a look, and give your story a voice.",
                ],
                [
                  "03",
                  "Keep it forever.",
                  "Download a beautiful yearbook. Your camera roll just got a little more personal.",
                ],
              ].map(([n, title, body]) => (
                <article key={n}>
                  <span>{n}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
            <Button className="blue" onClick={start}>
              Let’s make a year of it <ArrowUpRight size={20} />
            </Button>
          </section>
        </main>
      ) : (
        <main
          id="main"
          className={`workspace workspace-${screen}`}
          ref={heading}
          tabIndex={-1}
        >
          <div className="workspace-top">
            <button className="back-link" onClick={() => go("home")}>
              <ArrowLeft size={17} /> Home
            </button>
            <span
              className={`save-status ${saved === "Not saved" ? "save-error" : ""}`}
              role="status"
            >
              <span className="status-dot" />
              {sample ? "Fictional sample · not saved" : saved}
            </span>
          </div>
          <nav className="step-nav" aria-label="Yearbook creation steps">
            {steps.map((s, i) => (
              <button
                aria-current={screen === s ? "step" : undefined}
                key={s}
                onClick={() => go(s)}
              >
                <span>{i + 1}</span>
                {
                  [
                    "Identity",
                    "Collect",
                    "Chapters",
                    "Style",
                    "Read",
                    "Export",
                  ][i]
                }
              </button>
            ))}
          </nav>
          <Suspense
            fallback={
              <div className="panel empty" role="status">
                Opening your yearbook…
              </div>
            }
          >
            {screen === "personal" ? (
              <Personal />
            ) : screen === "collect" ? (
              <Collect
                initialCategory={initialCategory}
                initialMode={collectionMode}
              />
            ) : screen === "review" ? (
              <Review />
            ) : screen === "themes" ? (
              <Themes />
            ) : screen === "viewer" ? (
              <Viewer />
            ) : (
              <Export />
            )}
          </Suspense>
          <div className="flow-actions">
            <Button
              onClick={() => go(steps[Math.max(0, steps.indexOf(screen) - 1)])}
              disabled={screen === "personal"}
            >
              ← Back
            </Button>
            {screen !== "export" && (
              <Button className="blue" onClick={next}>
                {screen === "personal"
                  ? "Start collecting"
                  : screen === "collect"
                    ? "Shape my chapters"
                    : screen === "review"
                      ? "Choose your style"
                      : screen === "themes"
                        ? "Reveal my yearbook"
                        : "Save my yearbook"}{" "}
                <ArrowUpRight size={18} />
              </Button>
            )}
            {sample && <Button onClick={start}>Start my own</Button>}
          </div>
        </main>
      )}
      <footer className="site-footer">
        <span className="wordmark small">✱ yearbook</span>
        <p>Made for your memories. Kept on your device.</p>
        <button onClick={() => setManage(true)}>Your local data ↗</button>
        <span>© 2026 Yearbook</span>
      </footer>
      {notice && (
        <div className="toast" role="status">
          <ShieldCheck size={20} />
          <span>{notice}</span>
          {undoAction && (
            <button className="undo-button" onClick={undo}>
              Undo
            </button>
          )}
          <button aria-label="Dismiss notification" onClick={() => notify("")}>
            ×
          </button>
        </div>
      )}
      {manage && (
        <div
          className="dialog-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setManage(false);
          }}
        >
          <LocalDialog close={() => setManage(false)}>
            <div className="row between">
              <h2>Your local data.</h2>
              <button
                className="icon-button"
                aria-label="Close local data"
                onClick={() => setManage(false)}
              >
                ×
              </button>
            </div>
            <p>
              Drafts belong to this browser. Clearing browser storage may erase
              them. Export JSON for a portable backup.
            </p>
            {drafts.map((d) => (
              <div key={d.id} className="draft-row">
                <button
                  onClick={() => {
                    setBook(d);
                    go("collect");
                    setManage(false);
                  }}
                >
                  {d.name || "Your"} {d.year} · {d.highlights.length} highlights
                  · {d.memories.length} memories
                </button>
                <button
                  aria-label="Delete draft"
                  onClick={async () => {
                    try {
                      if (saveTimer.current) clearTimeout(saveTimer.current);
                      await pending.current;
                      await db.drafts.delete(d.id);
                      setDrafts(await readDrafts());
                      if (book.id === d.id) {
                        changeScreen("home");
                        setBook(newBook());
                      }
                    } catch {
                      notify("Could not delete draft. Please retry.");
                    }
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
            <label className="import-json">
              Import yearbook JSON
              <input
                type="file"
                accept="application/json,.json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    if (file.size > 50 * 1024 * 1024) throw Error("size");
                    const parsed = bookSchema.parse(
                      JSON.parse(await file.text()),
                    );
                    setBook({ ...parsed, id: crypto.randomUUID() });
                    go("review");
                    setManage(false);
                    notify("Yearbook imported and validated.");
                  } catch {
                    notify(
                      "This file is not a valid Yearbook v1/v2 JSON (maximum 50 MB).",
                    );
                  }
                }}
              />
            </label>
            {confirmDelete ? (
              <div className="warning">
                <p>
                  Permanently delete all drafts, photos and screenshots in this
                  browser?
                </p>
                <Button
                  onClick={() =>
                    void removeAll().catch(() =>
                      notify("Deletion failed. Please try again."),
                    )
                  }
                >
                  Yes, delete local data
                </Button>
                <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
              </div>
            ) : (
              <button className="danger" onClick={() => setConfirmDelete(true)}>
                Delete all local data
              </button>
            )}
          </LocalDialog>
        </div>
      )}
    </div>
  );
}
function LocalDialog({
  children,
  close,
}: {
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const el = ref.current!;
    el.querySelector<HTMLElement>("button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const all = Array.from(
          el.querySelectorAll<HTMLElement>("button,input,a"),
        ).filter((x) => !x.hasAttribute("disabled"));
        if (e.shiftKey && document.activeElement === all[0]) {
          e.preventDefault();
          all.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === all.at(-1)) {
          e.preventDefault();
          all[0]?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [close]);
  return (
    <div
      className="local-dialog panel"
      role="dialog"
      aria-modal="true"
      aria-label="Your local data"
      ref={ref}
    >
      {children}
    </div>
  );
}
