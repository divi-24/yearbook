import { useMediaQuery } from "./motion";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import type { RefObject } from "react";
/** Reuse three tweens per control instead of allocating a tween on every pointer move. */
export function useStudioInteractions(
  ref: RefObject<HTMLElement | null>,
  screen: string,
) {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useGSAP(
    () => {
      const root = ref.current;
      if (!root || reduced) return;
      const media = gsap.matchMedia();
      media.add(
        "(prefers-reduced-motion: no-preference) and (pointer: fine)",
        (context) => {
          const cards =
            ".studio-world .prompt-grid button,.studio-world .theme-option,.studio-world .tone-grid button";
          const magnetic = ".studio-world .step-navigation .button.blue";
          const selector = `${cards},${magnetic}`;
          const motions = new Map<
            HTMLElement,
            {
              x: ReturnType<typeof gsap.quickTo>;
              y: ReturnType<typeof gsap.quickTo>;
              scale: ReturnType<typeof gsap.quickTo>;
            }
          >();
          let pressed: HTMLElement | null = null;
          const motion = (target: HTMLElement) => {
            if (!motions.has(target))
              context.add(() => {
                motions.set(target, {
                  x: gsap.quickTo(target, "x", {
                    duration: 0.35,
                    ease: "power3.out",
                  }),
                  y: gsap.quickTo(target, "y", {
                    duration: 0.35,
                    ease: "power3.out",
                  }),
                  scale: gsap.quickTo(target, "scale", {
                    duration: 0.3,
                    ease: "power2.out",
                  }),
                });
              });
            return motions.get(target)!;
          };
          const find = (event: PointerEvent) => {
            const el = (event.target as Element).closest<HTMLButtonElement>(
              selector,
            );
            return el &&
              !el.disabled &&
              Number(getComputedStyle(el).opacity) > 0.99
              ? el
              : null;
          };
          const over = (event: PointerEvent) => {
            const el = find(event);
            if (
              el?.matches(cards) &&
              !el.contains(event.relatedTarget as Node | null)
            )
              motion(el).y(-5);
          };
          const move = (event: PointerEvent) => {
            const el = find(event);
            if (!el) return;
            const box = el.getBoundingClientRect();
            el.style.setProperty(
              "--pointer-x",
              `${event.clientX - box.left}px`,
            );
            el.style.setProperty("--pointer-y", `${event.clientY - box.top}px`);
            if (el.matches(magnetic)) {
              const m = motion(el);
              m.x((event.clientX - box.left - box.width / 2) * 0.045);
              m.y((event.clientY - box.top - box.height / 2) * 0.08);
            }
          };
          const out = (event: PointerEvent) => {
            const el = (event.target as Element).closest<HTMLElement>(selector);
            if (!el || el.contains(event.relatedTarget as Node | null)) return;
            const m = motions.get(el);
            m?.x(0);
            m?.y(0);
            m?.scale(1);
          };
          const down = (event: PointerEvent) => {
            const el = find(event);
            if (el) {
              pressed = el;
              motion(el).scale(0.975);
            }
          };
          const up = () => {
            if (pressed) {
              motions.get(pressed)?.scale(1);
              pressed = null;
            }
          };
          root.addEventListener("pointerover", over);
          root.addEventListener("pointermove", move);
          root.addEventListener("pointerout", out);
          root.addEventListener("pointerdown", down);
          window.addEventListener("pointerup", up);
          window.addEventListener("pointercancel", up);
          return () => {
            root.removeEventListener("pointerover", over);
            root.removeEventListener("pointermove", move);
            root.removeEventListener("pointerout", out);
            root.removeEventListener("pointerdown", down);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", up);
            motions.forEach((_, el) => {
              el.style.removeProperty("--pointer-x");
              el.style.removeProperty("--pointer-y");
              el.style.removeProperty("transform");
            });
            motions.clear();
          };
        },
      );
      return () => media.revert();
    },
    { scope: ref, dependencies: [screen, reduced], revertOnUpdate: true },
  );
}
