import { useState, useRef } from "react";
import {
  Plus,
  Camera,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useMediaQuery } from "../../lib/motion";
import { useBook } from "../../lib/store";
import { prompts, type Memory } from "../../lib/validation/schema";
import { preparePhoto } from "../../lib/images";
export default function Memories() {
  const { book, patch, notify, offerUndo } = useBook();
  const assembly = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useGSAP(
    () => {
      if (!reduced)
        gsap.fromTo(
          ".memory-editor:last-child",
          { y: 12, opacity: 0.5 },
          { y: 0, opacity: 1, duration: 0.3 },
        );
    },
    {
      scope: assembly,
      dependencies: [book.memories.length, reduced],
      revertOnUpdate: true,
    },
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  function edit(id: string, p: Partial<Memory>) {
    patch({
      memories: useBook
        .getState()
        .book.memories.map((m) => (m.id === id ? { ...m, ...p } : m)),
    });
  }
  function add(prompt: Memory["prompt"]) {
    if (book.memories.length >= 40) {
      notify("You can keep up to 40 memories in one yearbook.");
      return;
    }
    const m: Memory = {
      id: crypto.randomUUID(),
      prompt,
      title: "",
      text: "",
      caption: "",
      visible: true,
    };
    patch({ memories: [...book.memories, m] });
    setSelected(m.id);
  }
  function remove(m: Memory) {
    const index = book.memories.findIndex((v) => v.id === m.id);
    patch({ memories: book.memories.filter((v) => v.id !== m.id) });
    offerUndo("Memory removed.", () => {
      const current = useBook.getState().book.memories;
      if (current.length < 40) {
        const restored = [...current];
        restored.splice(Math.min(index, current.length), 0, m);
        useBook.getState().patch({ memories: restored });
      }
    });
  }
  return (
    <section className="memories-workspace">
      <div className="memory-intro">
        <div>
          <span className="eyebrow">THE PART NO APP CAN RECAP</span>
          <h2>What made it your year?</h2>
          <p>
            Start with one memory. No screenshot, big achievement, or perfect
            words needed.
          </p>
        </div>
        <span className="memory-intro-mark" aria-hidden="true">
          ✳
        </span>
      </div>
      <div className="prompt-grid">
        {Object.entries(prompts).map(([id, label], i) => (
          <button key={id} onClick={() => add(id as Memory["prompt"])}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <strong className="prompt-title">{label}</strong>
            <Plus size={17} />
          </button>
        ))}
      </div>
      {book.memories.length === 0 && (
        <div className="memory-empty">
          <span>“An ordinary Sunday. A walk that became an adventure.”</span>
          <p>It can be that simple. Pick a prompt above to begin.</p>
        </div>
      )}
      <div className="memory-editors" ref={assembly}>
        {book.memories.map((m) => (
          <article
            className={`memory-editor ${!m.visible ? "muted" : ""}`}
            key={m.id}
          >
            <button
              className="memory-summary"
              aria-expanded={selected === m.id}
              onClick={() => setSelected(selected === m.id ? null : m.id)}
            >
              <span className="memory-type">
                {m.prompt === "quest" ? "↗" : m.prompt === "proud" ? "⚑" : "✳"}
              </span>
              <span>
                <small>{prompts[m.prompt]}</small>
                <strong>
                  {m.title || m.text.slice(0, 60) || "An unwritten memory"}
                </strong>
              </span>
              <ArrowRight size={18} />
            </button>
            {selected === m.id && (
              <div className="memory-fields">
                <div className="row between">
                  <span className="source-chip">Your own words</span>
                  <div>
                    <button
                      className="icon-button"
                      aria-label={m.visible ? "Hide memory" : "Show memory"}
                      onClick={() => edit(m.id, { visible: !m.visible })}
                    >
                      {m.visible ? <Eye size={17} /> : <EyeOff size={17} />}
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Duplicate memory"
                      disabled={book.memories.length >= 40}
                      onClick={() => {
                        const copy = { ...m, id: crypto.randomUUID() };
                        patch({ memories: [...book.memories, copy] });
                        setSelected(copy.id);
                      }}
                    >
                      <Copy size={17} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Remove memory"
                      onClick={() => remove(m)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
                <label>
                  Memory title
                  <input
                    maxLength={100}
                    placeholder={prompts[m.prompt]}
                    value={m.title}
                    onChange={(e) => edit(m.id, { title: e.target.value })}
                  />
                </label>
                <label>
                  Your memory
                  <textarea
                    rows={5}
                    maxLength={1200}
                    placeholder={
                      m.prompt === "someone"
                        ? "A kindness, a conversation, a shared moment. Names are optional."
                        : "What happened? What do you want to remember?"
                    }
                    value={m.text}
                    onChange={(e) => edit(m.id, { text: e.target.value })}
                  />
                </label>
                <div className="memory-photo-row">
                  {m.photo && (
                    <img
                      className="memory-thumbnail"
                      src={m.photo}
                      alt={m.caption || "Memory photo preview"}
                    />
                  )}
                  <div>
                    <label className="photo-upload">
                      <Camera size={18} />
                      {busy === m.id
                        ? "Preparing…"
                        : m.photo
                          ? "Replace photo"
                          : "Add a photo"}
                      <input
                        aria-label="Upload memory photo"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={busy !== null}
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (!f) return;
                          setBusy(m.id);
                          const id = book.id;
                          try {
                            const photo = await preparePhoto(f);
                            if (useBook.getState().book.id === id)
                              edit(m.id, { photo });
                          } catch (e) {
                            notify(
                              e instanceof Error
                                ? e.message
                                : "Could not prepare photo.",
                            );
                          } finally {
                            setBusy(null);
                          }
                        }}
                      />
                    </label>
                    {m.photo && (
                      <button
                        className="text-link small-link"
                        onClick={() => edit(m.id, { photo: undefined })}
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>
                <label>
                  Caption (optional)
                  <input
                    value={m.caption}
                    maxLength={240}
                    placeholder="A little context for future you."
                    onChange={(e) => edit(m.id, { caption: e.target.value })}
                  />
                </label>
                <p className="fineprint">
                  Only memories with words or a photo become chapters. Personal
                  details about anyone else are always optional.
                </p>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
