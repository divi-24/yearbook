import { usePreviewMotion } from "../../lib/usePreviewMotion";
import { useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { useMediaQuery } from "../../lib/motion";
import { useBook } from "../../lib/store";
import StorySheet from "../yearbook/StorySheet";
import { chapters } from "../../lib/story-templates";
import { voiceCopy } from "../../lib/story-templates/voices";
import { looks, voices } from "../../lib/edition-presets";
import type { Book } from "../../lib/validation/schema";

export default function Themes() {
  const { book, patch } = useBook();
  const ref = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const voiceRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [preview, setPreview] = useState<"cover" | "inside">("cover");
  const pages = chapters(book, true);
  const cover = pages.find((c) => c.id === "cover")!;
  const inside = pages.find((c) => !c.hidden && ["memory", "quest", "achievement", "reflection", "recap"].includes(c.kind)) || pages.find((c) => c.id === "closing")!;
  const page = preview === "cover" ? cover : inside;
  const look = looks.find((look) => look.id === book.theme)!;
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  usePreviewMotion(previewRef, [book.theme, book.gameMode, book.tone, preview]);
  const visiblePages = pages.filter((p) => !p.hidden);
  const pageIndex = visiblePages.findIndex((p) => p.id === page.id);
  const copy = voiceCopy[book.tone];
  const voiceExample = inside.highlights.length
    ? copy.fact(inside.highlights[0])
    : inside.memories.length
      ? copy.memory[inside.memories[0].prompt][1]
      : copy.farewell;
  useEffect(() => {
    previewRef.current?.querySelector(".style-preview-paper")?.scrollTo({ top: 0, behavior: "instant" });
  }, [preview, book.theme, book.tone]);
  useGSAP(() => {
    if (reduced) return;
    gsap.fromTo(".theme-option.selected .theme-swatch", { scale: .94, rotation: -2 }, { scale: 1, rotation: 0, duration: .5, ease: "back.out(1.7)", clearProps: "transform" });
  }, { scope: ref, dependencies: [book.theme, reduced], revertOnUpdate: true });
  useGSAP(() => {
    if (reduced || !voiceRef.current) return;
    gsap.fromTo(voiceRef.current.querySelectorAll(".voice-example-copy"), { opacity: 0, y: 9, filter: "blur(3px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .35, stagger: .05, clearProps: "transform,opacity,filter" });
  }, { scope: voiceRef, dependencies: [book.tone, reduced], revertOnUpdate: true });
  function chooseTone(tone: Book["tone"]) { patch({ tone }); setPreview("inside"); }
  function nextLook(direction: number) {
    const current = looks.findIndex((item) => item.id === book.theme);
    patch({ theme: looks[(current + direction + looks.length) % looks.length].id });
  }
  return (
    <>
      <div className="workspace-heading"><span className="eyebrow">04 / SET THE MOOD</span><h1>Same year. <em>More you.</em></h1><p>Find the look. Pick the narrator. Watch your story change.</p></div>
      <a className="mobile-preview-link" href="#style-preview" onClick={() => setPreview("cover")}>See this look on your cover ↘</a>
      <div className="style-studio edition-style-studio">
        <section className="style-controls">
          <div className="studio-section-label"><span>01 / THE LOOK</span><span>SEVEN WAYS TO BE YOU</span></div>
          <div className="theme-grid edition-look-grid" ref={ref} aria-label="Yearbook looks">
            {looks.map(({ id, name, detail }, index) => (
              <button key={id} aria-pressed={book.theme === id} className={`theme-option ${book.theme === id ? "selected" : ""}`} onClick={() => patch({ theme: id })}
                onKeyDown={(event) => { if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return; event.preventDefault(); const next = (index + (event.key === "ArrowRight" ? 1 : -1) + looks.length) % looks.length; patch({ theme: looks[next].id }); const target = ref.current?.querySelectorAll<HTMLButtonElement>("button")[next]; target?.focus({ preventScroll: true }); target?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "instant" : "smooth" }); }}>
                <span className="theme-check" aria-hidden="true"><Check size={13} /></span>
                <div className={`theme-swatch theme-${id}`}><span>YOUR {book.year}</span><strong>Quite<br />a year<span className="accent">.</span></strong><span className="swatch-star">✱</span><span className="swatch-edition">ED. {String(index + 1).padStart(2, "0")}</span></div>
                <div className="row between"><b>{name}</b><small className="theme-personality">{detail}</small><span>{book.theme === id ? "● Selected" : "○ Select"}</span></div>
              </button>
            ))}
          </div>
          <div className="voice-section-heading"><div><span className="eyebrow">02 / THE NARRATOR</span><h2>Give it a voice.</h2></div><span className="voice-count">7 personalities. Your story.</span></div>
          <div className="tone-grid edition-voice-grid">
            {voices.map(({ id, mark, detail }) => (
              <button key={id} aria-pressed={book.tone === id} className={`panel ${book.tone === id ? "selected" : ""}`} onClick={() => chooseTone(id)}>
                <span className="voice-mark" aria-hidden="true">{mark}</span><div><b>{id}</b><p>{detail}</p></div><Check className="voice-selected-check" size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="voice-live-example" ref={voiceRef} aria-live="polite" aria-atomic="true">
            <span className="eyebrow"><Sparkles size={13} /> YOUR YEAR, IN {book.tone.toUpperCase()}</span>
            <p className="voice-example-copy">“{voiceExample || copy.cover}”</p>
            <span className="voice-example-copy voice-example-context">Voice sample for this chapter</span>
          </div>
          <p className="fineprint">Your voice shapes the generated titles, captions, and closing page. Your own words and edits always stay yours.</p>
          <div className="game-mode-option"><div><span className="eyebrow">03 / THE LITTLE EXTRAS</span><h2>A little sense of adventure.</h2><p>Chapter symbols, collection numbers, and side-quest details.</p></div><label className="toggle-label"><input type="checkbox" checked={book.gameMode} onChange={(event) => patch({ gameMode: event.target.checked })} /><span>Game-inspired details</span></label></div>
        </section>
        <aside ref={previewRef} className="live-preview style-live-preview edition-live-preview" id="style-preview">
          <div className="preview-label"><span className="status-dot" /> THE LIVE EDITION <span className="live-badge">LIVE</span></div>
          <div className="style-preview-switch" role="group" aria-label="Style preview page"><button aria-pressed={preview === "cover"} onClick={() => setPreview("cover")}>The cover</button><button aria-pressed={preview === "inside"} onClick={() => setPreview("inside")}>Inside the story</button></div>
          <div className="style-preview-paper"
            onPointerDown={(event) => { if (event.pointerType === "touch") touch.current = { x: event.clientX, y: event.clientY }; }}
            onPointerUp={(event) => { if (!touch.current) return; const dx = event.clientX - touch.current.x, dy = event.clientY - touch.current.y; touch.current = null; if (Math.abs(dx) > 65 && Math.abs(dy) < 40) nextLook(dx < 0 ? 1 : -1); }}
            onPointerCancel={() => { touch.current = null; }}>
            <StorySheet book={book} chapter={page} index={Math.max(0, pageIndex)} total={Math.max(1, visiblePages.length)} />
          </div>
          <div className="look-preview-controls"><button aria-label="Previous look" onClick={() => nextLook(-1)}><ArrowLeft size={17} /></button><div aria-live="polite"><strong>{look.name}</strong><span>{book.tone} voice</span></div><button aria-label="Next look" onClick={() => nextLook(1)}><ArrowRight size={17} /></button></div>
          <p className="fineprint">{look.note} <span className="style-swipe-hint">Swipe the page to try another look.</span></p>
        </aside>
      </div>
    </>
  );
}
