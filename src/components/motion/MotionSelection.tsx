import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useMediaQuery } from "../../lib/motion";
/** A shared selection surface that follows the real selected button at every breakpoint. */
export default function MotionSelection({
  active,
  children,
  className,
  label,
  navigation = false,
}: {
  active: string | number;
  children: ReactNode;
  className: string;
  label: string;
  navigation?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLSpanElement>(null);
  const initialized = useRef(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const place = (animate: boolean) => {
    const root = ref.current,
      marker = surface.current;
    const selected = root?.querySelector<HTMLElement>(
      'button[aria-selected="true"],button[aria-current="step"]',
    );
    if (!root || !marker || !selected) return;
    const vars = {
      x: selected.offsetLeft,
      y: selected.offsetTop,
      width: selected.offsetWidth,
      height: selected.offsetHeight,
      opacity: 1,
    };
    gsap.killTweensOf(marker);
    if (animate && !reduced && initialized.current)
      gsap.to(marker, { ...vars, duration: 0.42, ease: "power3.inOut" });
    else gsap.set(marker, vars);
    initialized.current = true;
  };
  useLayoutEffect(() => {
    place(true);
  }, [active, reduced]);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    let width = 0,
      height = 0;
    const observer = new ResizeObserver(() => {
      if (root.clientWidth === width && root.clientHeight === height) return;
      width = root.clientWidth;
      height = root.clientHeight;
      place(false);
    });
    observer.observe(root);
    const marker = surface.current;
    return () => {
      observer.disconnect();
      if (marker) gsap.killTweensOf(marker);
    };
  }, [reduced]);
  return (
    <div
      ref={ref}
      className={`${className} motion-selection`}
      role={navigation ? "navigation" : "tablist"}
      aria-label={label}
    >
      <span ref={surface} className="selection-surface" aria-hidden="true" />
      {children}
    </div>
  );
}
