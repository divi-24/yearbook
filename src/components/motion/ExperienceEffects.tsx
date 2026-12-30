import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useMediaQuery } from "../../lib/motion";

/** Decorations live outside controls so they never affect layout or hit targets. */
export default function ExperienceEffects({ screen, notice }: { screen: string; notice: string }) {
  const progress = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? "calm" : "full";
    return () => { delete document.documentElement.dataset.motion; };
  }, [reduced]);
  useEffect(() => {
    const node = progress.current;
    if (!node) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const range = document.documentElement.scrollHeight - innerHeight;
      node.style.transform = `scaleX(${range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0})`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); };
  }, [screen]);
  useEffect(() => {
    if (reduced || !notice) return;
    const toast = document.querySelector(".toast");
    if (!toast) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(toast, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .35, ease: "power3.out", clearProps: "opacity,transform" });
      gsap.fromTo(toast.querySelector("svg"), { scale: .5, rotate: -18 }, { scale: 1, rotate: 0, duration: .5, ease: "back.out(2)", clearProps: "transform" });
    });
    return () => ctx.revert();
  }, [notice, reduced]);
  useEffect(() => {
    if (reduced) return;
    const effects = new Set<HTMLElement>();
    const activate = (event: MouseEvent) => {
      const target = (event.target as Element).closest<HTMLButtonElement>(".button,.theme-option,.tone-grid button,.prompt-grid button,.look-preview-controls button");
      if (!target || target.disabled || target.closest("dialog")) return;
      const rect = target.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const layer = document.createElement("div");
      layer.className = "interaction-bloom";
      layer.setAttribute("aria-hidden", "true");
      Object.assign(layer.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, borderRadius: getComputedStyle(target).borderRadius });
      const ring = document.createElement("span");
      const diameter = Math.min(240, Math.max(rect.width, rect.height) * 1.2);
      Object.assign(ring.style, { width: `${diameter}px`, height: `${diameter}px`, left: `${(event.detail ? event.clientX - rect.left : rect.width / 2) - diameter / 2}px`, top: `${(event.detail ? event.clientY - rect.top : rect.height / 2) - diameter / 2}px` });
      layer.append(ring);
      document.body.append(layer);
      effects.add(layer);
      // Bound concurrent effects during repeated taps.
      if (effects.size > 4) { const first = effects.values().next().value!; gsap.killTweensOf(first.firstChild); first.remove(); effects.delete(first); }
      gsap.fromTo(ring, { scale: .1, opacity: .42 }, { scale: 1.3, opacity: 0, duration: .48, ease: "power2.out", onComplete: () => { layer.remove(); effects.delete(layer); } });
    };
    const clear = () => { effects.forEach((layer) => { gsap.killTweensOf(layer.firstChild); layer.remove(); }); effects.clear(); };
    document.addEventListener("click", activate);
    window.addEventListener("scroll", clear, { passive: true });
    return () => { document.removeEventListener("click", activate); window.removeEventListener("scroll", clear); clear(); };
  }, [reduced, screen]);
  return <div className="experience-scroll-track" aria-hidden="true"><div ref={progress} /></div>;
}
