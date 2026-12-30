import { useState } from "react";
import { Plus, Check, PenLine, EyeOff } from "lucide-react";
import { useBook } from "../../lib/store";
import { prompts, type Memory } from "../../lib/validation/schema";
import { openMemoryPrompt } from "../../lib/memory-prompts";
import MemoryDialog from "./MemoryDialog";

export default function Memories() {
  const { book, patch, notify } = useBook();
  const [selected, setSelected] = useState<string | null>(null);
  const primary = new Map(Object.keys(prompts).map((prompt) => {
    const matches = book.memories.filter((m) => m.prompt === prompt);
    return [prompt, matches.find((m) => m.text.trim() || m.photo) || matches[0]];
  }));
  const extras = book.memories.filter((m) => primary.get(m.prompt)?.id !== m.id);
  const filled = [...primary.values()].filter((m) => m && (m.text.trim() || m.photo)).length;
  function open(prompt: Memory["prompt"]) {
    const current = useBook.getState().book.memories;
    if (current.length >= 40 && !current.some((m) => m.prompt === prompt)) {
      notify("Your yearbook is full. Edit an existing memory to keep it short."); return;
    }
    const result = openMemoryPrompt(current, prompt);
    if (result.created) patch({ memories: result.memories });
    setSelected(result.memory.id);
  }
  return (
    <section className="memories-workspace focused-memories">
      <div className="memory-intro">
        <div><span className="eyebrow">THE PART NO APP CAN RECAP</span><h2>What made it your year?</h2><p>Pick a prompt. Keep a moment. A few lines are all it takes.</p></div>
        <span className="memory-intro-mark" aria-hidden="true">✳</span>
      </div>
      <div className="memory-collection-status"><span><b>{filled}</b> / 8 moments kept</span><span>One memory per prompt. Tap again to edit.</span></div>
      <div className="prompt-grid">
        {Object.entries(prompts).map(([id, label], i) => {
          const memory = primary.get(id); const saved = !!(memory?.text.trim() || memory?.photo);
          return <button key={id} aria-label={label} aria-haspopup="dialog" className={saved ? "has-memory" : ""} onClick={() => open(id as Memory["prompt"])}>
            <span className="prompt-number">{String(i + 1).padStart(2, "0")}</span>
            <strong className="prompt-title">{label}</strong>
            {saved ? <Check className="prompt-state-icon" size={18} /> : <Plus className="prompt-state-icon" size={18} />}
            <span className="prompt-memory-snippet">{saved ? memory!.title || memory!.text || "A photo worth keeping" : "A little space for your story"}</span>
            <span className="prompt-action">{saved ? <><PenLine size={12} /> Edit your moment {memory?.visible === false && <EyeOff size={12} />}</> : "Write a moment ↗"}</span>
          </button>;
        })}
      </div>
      {filled === 0 && <div className="memory-empty"><span>“An ordinary Sunday. A walk that became an adventure.”</span><p>It can be that simple. You don’t have to fill every prompt.</p></div>}
      {extras.length > 0 && <details className="legacy-memories"><summary>{extras.length} other {extras.length === 1 ? "memory" : "memories"} from this edition</summary><p>Your earlier memories are still here.</p>{extras.map((m) => <button key={m.id} onClick={() => setSelected(m.id)}>{m.title || m.text.slice(0, 70) || prompts[m.prompt]} <PenLine size={15} /></button>)}</details>}
      {selected && <MemoryDialog key={selected} memoryId={selected} close={() => setSelected(null)} />}
    </section>
  );
}
