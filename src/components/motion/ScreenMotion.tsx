import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMediaQuery } from "../../lib/motion";
gsap.registerPlugin(useGSAP, ScrollTrigger);
/** Only animate content inside the screen; never transform a cinema/dialog ancestor. */
export default function ScreenMotion({
  screen,
  children,
}: {
  screen: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useGSAP(
    () => {
      if (reduced || !root.current) return;
      const node = root.current;
      const cleanups: Array<() => void> = [];
      const heading = node.querySelector(".workspace-heading");
      const title = node.querySelector(".workspace-heading h1");
      const details = node.querySelectorAll(
        ".workspace-heading > .eyebrow,.workspace-heading > p,.workspace-heading > button",
      );
      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      if (heading)
        timeline.fromTo(
          heading,
          { opacity: 0.2, y: 14, "--heading-turn": "-22deg" },
          {
            opacity: 1,
            y: 0,
            "--heading-turn": "0deg",
            duration: 0.65,
            clearProps: "opacity,transform",
          },
          0,
        );
      if (title)
        timeline.fromTo(
          title,
          { opacity: 0, y: 22, clipPath: "inset(100% 0% 0% 0%)" },
          {
            opacity: 1,
            y: 0,
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.7,
            clearProps: "opacity,transform,clipPath",
          },
          0.08,
        );
      if (details.length)
        timeline.fromTo(
          details,
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.055,
            clearProps: "opacity,transform",
          },
          0.15,
        );
      const cards = gsap.utils.toArray<HTMLElement>(
        ".editor-section,.memory-intro,.prompt-grid > button,.theme-option,.tone-grid > button,.export-options-panel,.export-save-panel",
        node,
      );
      cards.forEach((card, index) => {
        const rect = card.getBoundingClientRect();
        if (rect.top < innerHeight - 40) {
          timeline.fromTo(
            card,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.6,
              clearProps: "opacity,transform",
            },
            0.16 + Math.min(index, 6) * 0.045,
          );
        } else {
          const tween = gsap.fromTo(
            card,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              ease: "power3.out",
              paused: true,
              clearProps: "opacity,transform",
            },
          );
          const trigger = ScrollTrigger.create({
            trigger: card,
            start: "top 94%",
            once: true,
            onEnter: () => {
              tween.play();
            },
          });
          // Keyboard users should never arrive at an invisible focused control.
          const reveal = () => {
            tween.progress(1);
            trigger.kill();
          };
          card.addEventListener("focusin", reveal, { once: true });
          cleanups.push(() => card.removeEventListener("focusin", reveal));
        }
      });
      ScrollTrigger.refresh();
      return () => {
        cleanups.forEach((fn) => fn());
        cleanups.length = 0;
      };
    },
    { scope: root, dependencies: [screen, reduced], revertOnUpdate: true },
  );
  return (
    <div ref={root} className="screen-motion">
      {children}
    </div>
  );
}
