import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Trash2, Eye, EyeOff, X, Check, ArrowDown } from "lucide-react";
import gsap from "gsap";
import { useBook } from "../../lib/store";
import { prompts, type Memory } from "../../lib/validation/schema";
import { preparePhoto } from "../../lib/images";
import { useMediaQuery } from "../../lib/motion";

export default function MemoryDialog({ memoryId, close }: { memoryId: string; close: () => void }) {
  const { book, patch, notify, offerUndo } = useBook();
  const memory = book.memories.find((m) => m.id === memoryId);
  const dialog = useRef<HTMLDialogElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const closing = useRef(false);
  const gesture = useRef<number | null>(null);
  const mounted = useRef(true);
  const [busy, setBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  function edit(update: Partial<Memory>) {
    patch({ memories: useBook.getState().book.memories.map((m) => m.id === memoryId ? { ...m, ...update } : m) });
  }
  function finish() {
    if (closing.current || busy) return;
    closing.current = true;
    const done = () => {
      const current = useBook.getState().book.memories;
      const item = current.find((m) => m.id === memoryId);
      if (item && !item.text.trim() && !item.photo && !item.title.trim() && !item.caption.trim())
        patch({ memories: current.filter((m) => m.id !== memoryId) });
      dialog.current?.close();
      close();
    };
    if (reduced || !dialog.current) done();
    else gsap.to(dialog.current, { y: 30, opacity: 0, duration: .18, onComplete: done });
  }
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    mounted.current = true;
    const opener = document.activeElement as HTMLElement | null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    textarea.current?.focus({ preventScroll: true });
    return () => {
      mounted.current = false;
      gsap.killTweensOf(node);
      node.close();
      document.body.style.overflow = previous;
      opener?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (!dialog.current) return;
    if (reduced) { gsap.set(dialog.current, { clearProps: "transform,opacity" }); return; }
    const animation = gsap.fromTo(dialog.current, { y: 45, opacity: 0, scale: .97 }, { y: 0, opacity: 1, scale: 1, duration: .38, ease: "power3.out", clearProps: "transform,opacity" });
    return () => { animation.kill(); };
  }, [reduced]);
  if (!memory) return null;
  return createPortal(
    <dialog ref={dialog} className="memory-dialog" aria-labelledby="memory-dialog-title"
      onCancel={(event) => { event.preventDefault(); finish(); }}
      onClick={(event) => { if (event.target === event.currentTarget) { const r = event.currentTarget.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) finish(); } }}>
      <div className="memory-sheet-grip" aria-hidden="true"
        onPointerDown={(event) => { gesture.current = event.clientY; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerUp={(event) => { if (gesture.current !== null && event.clientY - gesture.current > 65) finish(); gesture.current = null; }}
        onPointerCancel={() => { gesture.current = null; }}><span /></div>
      <header className="memory-dialog-header">
        <div><span className="eyebrow">ONE MOMENT. YOUR OWN WORDS.</span><h2 id="memory-dialog-title">{prompts[memory.prompt]}</h2></div>
        <button className="icon-button" aria-label="Close memory" disabled={busy} onClick={finish}><X size={20} /></button>
      </header>
      <div className="memory-dialog-body">
        <div className="memory-writing-field"><label htmlFor="memory-text">Your memory</label>
          <textarea id="memory-text" ref={textarea} rows={5} maxLength={1200} placeholder={memory.prompt === "someone" ? "A kindness, a conversation, a shared moment. Names are optional." : "A few lines are enough. What do you want to remember?"}
            value={memory.text} onChange={(event) => edit({ text: event.target.value })} />
        </div>
        <div className="memory-writing-meta"><span>Short is lovely. Make it yours.</span><span>{memory.text.length} / 1200</span></div>
        <div className="memory-photo-row">
          {memory.photo && <img className="memory-thumbnail" src={memory.photo} alt={memory.caption || "Memory photo preview"} />}
          <div><label className="photo-upload"><Camera size={18} /> {busy ? "Preparing…" : memory.photo ? "Replace photo" : "Add a photo"}
            <input type="file" aria-label="Upload memory photo" accept="image/png,image/jpeg,image/webp" disabled={busy}
              onChange={async (event) => {
                const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
                setBusy(true); setPhotoError(""); const bookId = book.id;
                try { const photo = await preparePhoto(file); if (mounted.current && useBook.getState().book.id === bookId) edit({ photo }); }
                catch (error) { if (mounted.current) setPhotoError(error instanceof Error ? error.message : "Could not prepare the photo. Try another image."); }
                finally { if (mounted.current) setBusy(false); }
              }} />
          </label>{memory.photo && <button className="text-link small-link" onClick={() => edit({ photo: undefined })}>Remove photo</button>}</div>
        </div>
        {photoError && <p className="memory-photo-error" role="alert">{photoError}</p>}
        <details className="memory-extra"><summary>A title or a little context <span>Optional <ArrowDown size={14} /></span></summary>
          <label>Memory title<input maxLength={100} placeholder="Let your chosen voice name it, or write your own." value={memory.title} onChange={(event) => edit({ title: event.target.value })} /></label>
          <label>Caption (optional)<input maxLength={240} placeholder="A little context for future you." value={memory.caption} onChange={(event) => edit({ caption: event.target.value })} /></label>
        </details>
      </div>
      <footer className="memory-dialog-footer">
        <div className="memory-dialog-tools">
          <button className="icon-button" aria-label={memory.visible ? "Hide memory" : "Show memory"} aria-pressed={!memory.visible} onClick={() => edit({ visible: !memory.visible })}>{memory.visible ? <Eye size={18} /> : <EyeOff size={18} />}</button>
          <button className="icon-button" aria-label="Remove memory" disabled={busy} onClick={() => {
            const items = useBook.getState().book.memories; const index = items.findIndex((m) => m.id === memoryId);
            dialog.current?.close(); close(); patch({ memories: items.filter((m) => m.id !== memoryId) });
            offerUndo("Memory removed.", () => { const current = useBook.getState().book.memories; if (current.length < 40 && !current.some((m) => m.id === memory.id)) { const restored = [...current]; restored.splice(Math.min(index, current.length), 0, memory); useBook.getState().patch({ memories: restored }); } });
          }}><Trash2 size={18} /></button>
        </div>
        <span className="memory-save-note">{memory.visible ? "Kept in this browser" : "Hidden from your yearbook"}</span>
        <button className="button blue" disabled={busy} onClick={() => { finish(); if (memory.text.trim() || memory.photo) notify("Memory kept. A little more you."); }}><Check size={17} /> Done, keep it</button>
      </footer>
    </dialog>, document.body,
  );
}
