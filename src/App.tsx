import { Analytics } from "@vercel/analytics/react";
import ExperienceEffects from "./components/motion/ExperienceEffects";
import MotionControl from "./components/motion/MotionControl";
import { downloadJSON } from "./features/export/download";
import { useEffect, useRef, useState } from "react";
import ScreenMotion from "./components/motion/ScreenMotion";
import MotionSelection from "./components/motion/MotionSelection";
import { useStudioInteractions } from "./lib/useStudioInteractions";
import { useViewportSafety } from "./lib/useViewportSafety";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Trash2,
  BookOpen,
  LockKeyhole,
} from "lucide-react";
import Landing from "./components/landing/Landing";
import { Button } from "./components/ui/Button";
import { lazy, Suspense } from "react";
import Personal from "./features/personal/Personal";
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
const stepLabels = [
  "Identity",
  "Collect",
  "Chapters",
  "Style",
  "Read",
  "Export",
];
const stepHints = [
  "Make it yours",
  "Gather the moments",
  "Shape your story",
  "Find your feeling",
  "Watch it unfold",
  "Keep it forever",
];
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
  useEffect(() => {
    if (screen !== "home") heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [screen]);
  useStudioInteractions(shell, screen);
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
    <div
      ref={shell}
      className={`yearbook-app ${screen === "home" ? "home-world" : "studio-world"}`}
    >
      <ExperienceEffects screen={screen} notice={notice} />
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
        <nav
          aria-label="Main navigation"
          className={screen !== "home" ? "studio-home-nav" : undefined}
        >
          <a
            href="#explore"
            onClick={() => {
              if (screen !== "home") go("home");
            }}
          >
            Your eras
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
          <span className="edition">
            {screen === "home" ? "2026 EDITION" : "THE YEARBOOK STUDIO"}
          </span>
          <Button onClick={screen === "home" ? start : () => go("viewer")}>
            {screen === "home" ? "Build my year" : "Preview edition"}{" "}
            <ArrowUpRight size={19} />
          </Button>
        </div>
      </header>
      {screen === "home" ? (
        <Landing
          start={start}
          sample={sampleStart}
          draft={drafts[0]}
          resume={() => {
            setBook(drafts[0]);
            go("collect");
          }}
          collect={(i) => {
            start();
            setCollectionMode(i === 5 ? "memories" : "apps");
            changeScreen("collect");
            setInitialCategory(categories[i === 5 ? 6 : i]);
          }}
        />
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
            <div className="workspace-utilities">
              <MotionControl />
              <span
                className={`save-status ${saved === "Not saved" ? "save-error" : ""}`}
                data-saving={!sample && saved === "Saving…"}
                role="status"
              >
                <span className="status-dot" />
                {sample ? "Fictional sample · not saved" : saved}
              </span>
            </div>
          </div>
          <div className="studio-layout">
            <aside className="studio-sidebar">
              <div className="studio-edition-card">
                <span className="edition-card-top">
                  <BookOpen size={15} /> YOUR WORK IN PROGRESS
                </span>
                <strong>
                  {book.year}
                  <span>✳</span>
                </strong>
                <p>
                  {book.name ? `${book.name}’s edition` : "A very you edition"}
                </p>
                <div className="edition-card-stats">
                  <span>
                    <b>{book.memories.length}</b> memories
                  </span>
                  <span>
                    <b>{book.highlights.length}</b> recaps
                  </span>
                </div>
              </div>
              <MotionSelection
                className="step-nav"
                label="Yearbook creation steps"
                active={screen}
                navigation
              >
                {steps.map((s, i) => (
                  <button
                    aria-current={screen === s ? "step" : undefined}
                    aria-label={`${i + 1} ${stepLabels[i]}`}
                    key={s}
                    onClick={() => go(s)}
                  >
                    <span>{i + 1}</span>
                    <div className="step-copy">
                      <b>{stepLabels[i]}</b>
                      <small>{stepHints[i]}</small>
                    </div>
                    <i className="step-arrow" aria-hidden="true">
                      ↗
                    </i>
                  </button>
                ))}
              </MotionSelection>
              <div className="studio-sidebar-note">
                <LockKeyhole size={15} />
                <p>
                  A little space for your life.
                  <br />
                  Saved here. Kept private.
                </p>
              </div>
            </aside>
            <div className="studio-page">
              <Suspense
                fallback={
                  <div className="panel empty" role="status">
                    Opening your yearbook…
                  </div>
                }
              >
                <ScreenMotion screen={screen}>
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
                </ScreenMotion>
              </Suspense>
              <nav className="step-navigation" aria-label="Page navigation">
                {screen !== "personal" && <Button
                  className="step-back"
                  onClick={() =>
                    go(steps[Math.max(0, steps.indexOf(screen) - 1)])
                  }
                >
                  <ArrowLeft size={17} /> Back
                </Button>}
                {screen !== "export" && (
                  <Button className="blue step-next" onClick={next}>
                    {screen === "personal"
                      ? "Start collecting"
                      : screen === "collect"
                        ? "Shape my chapters"
                        : screen === "review"
                          ? "Choose your style"
                          : screen === "themes"
                            ? "Reveal my yearbook"
                            : "Save my yearbook"}{" "}
                    <ArrowRight size={18} />
                  </Button>
                )}
                {sample && <Button className="step-start" onClick={start}>Start my own</Button>}
              </nav>
            </div>
          </div>
        </main>
      )}
      <footer className="site-footer">
        <span className="wordmark small">✱ yearbook</span>
        <p className="footer-credit">
          Made with ❤️ by{" "}
          <a href="https://diviii.vercel.app/" target="_blank" rel="noopener noreferrer">
            Divi
          </a>
        </p>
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
            <Button onClick={() => downloadJSON(book)}>Download yearbook JSON</Button>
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
      <Analytics />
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
