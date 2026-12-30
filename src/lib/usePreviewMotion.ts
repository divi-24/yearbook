import type { DependencyList, RefObject } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useMediaQuery } from "./motion";
/** Deliberate visual changes reveal the cover; text entry never restarts this animation. */
export function usePreviewMotion(
  ref: RefObject<HTMLElement | null>,
  changes: DependencyList,
) {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useGSAP(
    () => {
      if (reduced || !ref.current) return;
      const page = ref.current.querySelector(".composed-page");
      const badge = ref.current.querySelector(".live-badge");
      if (page)
        gsap.fromTo(
          page,
          { opacity: 0.45, y: 15, rotation: -1.2, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            rotation: 1,
            scale: 1,
            duration: 0.6,
            ease: "power3.out",
            clearProps: "opacity,transform",
          },
        );
      if (badge)
        gsap.fromTo(
          badge,
          { scale: 0.8 },
          {
            scale: 1,
            duration: 0.5,
            ease: "back.out(2)",
            clearProps: "transform",
          },
        );
    },
    { scope: ref, dependencies: [...changes, reduced], revertOnUpdate: true },
  );
}
