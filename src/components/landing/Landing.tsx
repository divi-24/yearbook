import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowRight,
  Music2,
  Code2,
  Sandwich,
  Dumbbell,
  Gamepad2,
  Plus,
  Pause,
  Play,
  LockKeyhole,
} from "lucide-react";
import { useMediaQuery, useMotionPreference } from "../../lib/motion";
import type { Book } from "../../lib/validation/schema";
import Sample from "../hero/Sample";
const moods = [
  {
    label: "Soft life",
    color: "#c3adff",
    title: "little things.\nbig feelings.",
    word: "Presence",
    note: "took the long way home",
    shape: "✳",
  },
  {
    label: "Main character",
    color: "#ff865c",
    title: "what a time\nto be me.",
    word: "Becoming",
    note: "said yes to the adventure",
    shape: "✴",
  },
  {
    label: "Plot twist",
    color: "#dbff73",
    title: "didn’t see\nthat coming.",
    word: "Curiosity",
    note: "made a little room for magic",
    shape: "✷",
  },
];
const collections = [
  {
    name: "Music",
    eyebrow: "THE ON-REPEAT ERA",
    title: "You had a\nsoundtrack.",
    icon: Music2,
    className: "sound",
  },
  {
    name: "Coding",
    eyebrow: "THE “IT WORKS!” ERA",
    title: "Little commits.\nBig energy.",
    icon: Code2,
    className: "build",
  },
  {
    name: "Food",
    eyebrow: "THE COMFORT ERA",
    title: "Same order.\nZero regrets.",
    icon: Sandwich,
    className: "comfort",
  },
  {
    name: "Fitness",
    eyebrow: "THE SHOWING-UP ERA",
    title: "One more\nsmall win.",
    icon: Dumbbell,
    className: "move",
  },
  {
    name: "Gaming",
    eyebrow: "THE SIDE-QUEST ERA",
    title: "Life beyond\nthe main story.",
    icon: Gamepad2,
    className: "play",
  },
  {
    name: "Add anything",
    eyebrow: "THE VERY-YOU ERA",
    title: "The stuff no\napp can count.",
    icon: Plus,
    className: "anything",
  },
];
export default function Landing({
  start,
  sample,
  collect,
  draft,
  resume,
}: {
  start: () => void;
  sample: () => void;
  collect: (i: number) => void;
  draft?: Book;
  resume: () => void;
}) {
  const [mood, setMood] = useState(0);
  const [opened, setOpened] = useState(false);
  const { paused, setPaused } = useMotionPreference();
  const reduced = useMediaQuery("(prefers-reduced-motion)");
  const [away, setAway] = useState(document.hidden);
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const current = moods[mood];
  useEffect(() => {
    const update = () => setAway(document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (reduced || paused) return;
    const elements =
      root.current?.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.12 },
    );
    elements?.forEach((el) => {
      el.classList.add("will-reveal");
      observer.observe(el);
    });
    return () => {
      observer.disconnect();
      elements?.forEach((el) => el.classList.remove("will-reveal"));
    };
  }, [reduced, paused]);
  useEffect(() => {
    if (reduced || paused || !matchMedia("(pointer: fine)").matches) return;
    const el = stage.current!;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = el.getBoundingClientRect();
        el.style.setProperty(
          "--tilt-x",
          `${((e.clientY - box.top) / box.height - 0.5) * -8}deg`,
        );
        el.style.setProperty(
          "--tilt-y",
          `${((e.clientX - box.left) / box.width - 0.5) * 10}deg`,
        );
      });
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      el.style.setProperty("--tilt-x", "0deg");
      el.style.setProperty("--tilt-y", "0deg");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", reset);
    return () => {
      reset();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
    };
  }, [paused, reduced]);
  return (
    <main
      id="main"
      className="new-landing"
      ref={root}
      data-motion={paused || reduced || away ? "paused" : "playing"}
      style={{ "--mood": current.color } as CSSProperties}
    >
      <section className="album-hero">
        <div className="album-copy">
          <div className="album-kicker">
            <span /> YOUR LIFE. THE LIMITED EDITION.
          </div>
          <h1>
            You lived it.
            <br />
            Make it
            <br />
            <em>iconic.</em>
            <span className="hero-spark" aria-hidden="true">
              ✳
            </span>
          </h1>
          <p>
            The songs. The side quests. The little things.
            <br className="desktop-break" /> Turn a year of being you into
            something worth keeping.
          </p>
          <div className="album-actions">
            <button className="album-cta" onClick={start}>
              Build my year <ArrowUpRight size={22} />
            </button>
            <button className="album-demo" onClick={sample}>
              <span>
                <Play size={15} fill="currentColor" />
              </span>{" "}
              Try a sample
            </button>
          </div>
          <div className="album-reassurance">
            <LockKeyhole size={13} /> No signup. All yours. Always private.
          </div>
          {draft && (
            <button className="album-resume" onClick={resume}>
              ↳ Resume {draft.name || "your"} {draft.year} edition{" "}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
        <div className="album-playground">
          <div className="album-stage" ref={stage}>
            <div className="stage-orbit" aria-hidden="true" />
            <span className="stage-coordinate">
              YB—026 / A LIFE IN CHAPTERS
            </span>
            <div className="floating-record" aria-hidden="true">
              <div className="vinyl-disc">
                <span>
                  on
                  <br />
                  repeat.
                </span>
              </div>
              <span className="record-caption">
                SOME FEELINGS HAVE A SOUNDTRACK
              </span>
            </div>
            <div className="memory-scrap" aria-hidden="true">
              <div className="scrap-landscape">
                <span className="scrap-sun" />
                <i />
                <b />
              </div>
              <span>{current.note} ↗</span>
            </div>
            <button
              className={`hero-album ${opened ? "album-open" : ""}`}
              onClick={() => setOpened(!opened)}
              aria-label={opened ? "Close sample cover" : "Open sample cover"}
              aria-pressed={opened}
            >
              <div className="album-inside">
                <span>DEAR FUTURE ME,</span>
                <strong>
                  Remember
                  <br />
                  how this
                  <br />
                  felt?
                </strong>
                <p>There was magic in the ordinary, too.</p>
                <span className="inside-star">✳</span>
                <small>YOUR STORY GOES HERE.</small>
              </div>
              <div className="album-front">
                <div className="album-cover-top">
                  <span>✱ yearbook</span>
                  <span>VOL. 2026</span>
                </div>
                <span className="album-edition">
                  ONE OF ONE. JUST LIKE YOU.
                </span>
                <strong key={mood}>{current.title}</strong>
                <span
                  className="album-emblem"
                  key={`${mood}-shape`}
                  aria-hidden="true"
                >
                  {current.shape}
                </span>
                <div className="album-cover-bottom">
                  <span>THE {current.word.toUpperCase()} EDITION</span>
                  <span>↗</span>
                </div>
                <div className="album-spine" />
              </div>
            </button>
            <span className="year-ticket" aria-hidden="true">
              <span>ADMIT ONE</span>
              <b>2026</b>
              <small>WHAT A TIME TO BE ALIVE</small>
            </span>
            <span className="handwritten album-instruction">
              {opened ? "a little time capsule." : "go on, open it."}
              <span>⤴</span>
            </span>
          </div>
          <div className="mood-switcher">
            <span>SET THE FEELING</span>
            <div role="group" aria-label="Sample cover mood">
              {moods.map((m, i) => (
                <button
                  key={m.label}
                  onClick={() => {
                    setMood(i);
                    setOpened(false);
                  }}
                  aria-pressed={mood === i}
                >
                  <i style={{ background: m.color }} />
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <p className="demo-disclaimer">
            An imaginary edition. Yours starts with your own memories.
          </p>
        </div>
        <div className="hero-bottom">
          <a href="#explore">
            <ArrowDown size={15} /> THERE’S A WHOLE YEAR IN HERE
          </a>
          <button
            className="motion-control"
            onClick={() => setPaused(!paused)}
            disabled={reduced}
            aria-label={
              paused ? "Play page animations" : "Pause page animations"
            }
          >
            {paused || reduced ? <Play size={13} /> : <Pause size={13} />}{" "}
            {reduced
              ? "Reduced motion"
              : paused
                ? "Motion paused"
                : "Pause motion"}
          </button>
        </div>
      </section>
      <div className="memory-ticker" aria-hidden="true">
        <div>
          {[0, 1].map((n) => (
            <span key={n}>
              THE PLOT TWISTS <i>✳</i> THE REPEAT PLAYS <i>✳</i> THE SMALL WINS{" "}
              <i>✳</i> THE “YOU HAD TO BE THERE”S <i>✳</i>{" "}
            </span>
          ))}
        </div>
      </div>
      <section className="eras-section" id="explore">
        <div className="section-overline" data-reveal>
          <span>01 / THE INGREDIENTS</span>
          <span>EVERY ERA BELONGS.</span>
        </div>
        <div className="eras-heading" data-reveal>
          <h2>
            You contain
            <br />
            <em>multitudes.</em>
          </h2>
          <p>
            One app could never tell the whole story.
            <br />
            Bring your recaps. Add your memories.
            <br />
            Make room for all of you.
          </p>
        </div>
        <div className="era-grid">
          {collections.map((c, i) => (
            <button
              key={c.name}
              className={`era-card era-${c.className}`}
              onClick={() => collect(i)}
              data-reveal
              style={{ "--reveal-delay": `${(i % 3) * 65}ms` } as CSSProperties}
            >
              <span className="era-meta">
                {c.eyebrow}
                <ArrowUpRight size={20} />
              </span>
              <strong>{c.title}</strong>
              <div className="era-art" aria-hidden="true">
                {i === 0 ? (
                  <>
                    <div className="mini-vinyl" />
                    <div className="equalizer">
                      {Array.from({ length: 9 }, (_, j) => (
                        <i key={j} style={{ "--bar": j } as CSSProperties} />
                      ))}
                    </div>
                  </>
                ) : i === 1 ? (
                  <div className="commit-art">
                    {Array.from({ length: 40 }, (_, j) => (
                      <i key={j} data-shade={(j * 7 + (j % 3)) % 4} />
                    ))}
                  </div>
                ) : i === 2 ? (
                  <span className="comfort-flower">✿</span>
                ) : i === 3 ? (
                  <span className="move-arrows">↗↗</span>
                ) : i === 4 ? (
                  <div className="game-orbit">
                    <span>✦</span>
                    <i>+1 memory</i>
                  </div>
                ) : (
                  <div className="anything-note">
                    remember
                    <br />
                    <em>this?</em>
                    <span>♡</span>
                  </div>
                )}
              </div>
              <span className="era-bottom">
                <c.icon size={17} />
                {c.name}
                <span>ADD YOURS ↗</span>
              </span>
            </button>
          ))}
        </div>
        <p className="era-footnote">
          Screenshots, typed highlights, or a memory. No account connections
          needed.
        </p>
      </section>
      <section className="moments-manifesto" data-reveal>
        <span className="manifesto-star" aria-hidden="true">
          ✳
        </span>
        <span className="section-overline">02 / THE THINGS THAT COUNT</span>
        <h2>
          Not everything that
          <br />
          <em>mattered</em> came
          <br />
          with a number.
        </h2>
        <p>
          The brave first step. The unplanned detour.
          <br />
          That Tuesday you wish you could bottle.
        </p>
        <button onClick={start}>
          Make a little room for it <ArrowUpRight size={20} />
        </button>
        <span className="manifesto-note handwritten">
          the small stuff
          <br />
          was the big stuff.
        </span>
      </section>
      <div className="sample-world">
        <Sample open={sample} start={start} />
      </div>
      <section className="album-how" id="how-it-works">
        <div className="section-overline" data-reveal>
          <span>03 / FROM LIFE TO KEEPSAKE</span>
          <span>NO COMPLICATED PLOT TWISTS.</span>
        </div>
        <h2 data-reveal>
          A little collecting.
          <br />A lot of <em>you.</em>
        </h2>
        <div className="album-how-grid">
          {[
            [
              "01",
              "Gather the good stuff.",
              "A screenshot, a favourite moment, a tiny victory. Start anywhere.",
            ],
            [
              "02",
              "Find your feeling.",
              "Shape your chapters. Pick a look. Give the year your own voice.",
            ],
            [
              "03",
              "Keep a piece of it.",
              "Save a page or a whole collection. Come back whenever you need to.",
            ],
          ].map(([n, title, body]) => (
            <article key={n} data-reveal>
              <span>{n}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="album-finale" data-reveal>
        <span className="finale-orbit" aria-hidden="true">
          ✳
        </span>
        <span>ONE YEAR. ONE YOU. ONE OF ONE.</span>
        <h2>
          This one’s
          <br />
          <em>for you.</em>
        </h2>
        <button className="album-cta" onClick={start}>
          Let’s make a year of it <ArrowUpRight size={23} />
        </button>
        <p>Free to make. Yours to keep.</p>
      </section>
    </main>
  );
}
