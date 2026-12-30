import type { Memory } from "./validation/schema";

/** Prefer the existing written memory; never append a second blank for a prompt. */
export function openMemoryPrompt(memories: Memory[], prompt: Memory["prompt"]) {
  const matches = memories.filter((memory) => memory.prompt === prompt);
  const existing = matches.find((memory) => memory.text.trim() || memory.photo) || matches[0];
  if (existing) return { memory: existing, memories, created: false };
  const memory: Memory = { id: crypto.randomUUID(), prompt, title: "", text: "", caption: "", visible: true };
  return { memory, memories: [...memories, memory], created: true };
}
