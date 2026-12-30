import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMediaQuery } from "../../lib/motion";

export default function AnimatedPanel({ active, children }: { active: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useGSAP(() => {
    if (!initialized.current) { initialized.current = true; return; }
    if (reduced || !root.current) return;
    gsap.fromTo(root.current, { opacity: .3, y: 10 }, { opacity: 1, y: 0, duration: .28, ease: "power2.out", clearProps: "opacity,transform", onComplete: () => ScrollTrigger.refresh() });
  }, { scope: root, dependencies: [active, reduced], revertOnUpdate: true });
  return <div className="animated-panel" ref={root}>{children}</div>;
}
