import {
  lazy,
  Suspense,
  Component,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { Headphones, Code2, Pizza } from "lucide-react";
import gsap from "gsap";
const Scene = lazy(() => import("./Scene"));
class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current!;
    const context = gsap.context(() => {
      gsap.to(el, { y: -5, duration: 3, repeat: -1, yoyo: true, ease: "sine.inOut" });
    }, el);
    const move = (event: PointerEvent) => {
      const bounds = el.getBoundingClientRect();
      gsap.to(el, { rotationY: ((event.clientX - bounds.left) / bounds.width - .5) * 5, rotationX: ((event.clientY - bounds.top) / bounds.height - .5) * -3, duration: .5, transformPerspective: 1200 });
    };
    const leave = () => gsap.to(el, { rotationX: 0, rotationY: 0, duration: .6 });
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); context.revert(); gsap.killTweensOf(el); };
  }, [active]);
  useEffect(() => {
    const observer = new IntersectionObserver(([e]) =>
      setActive(e.isIntersecting && !document.hidden),
    );
    if (ref.current) observer.observe(ref.current);
    const visibility = () =>
      setActive(
        !document.hidden &&
          !!ref.current &&
          ref.current.getBoundingClientRect().bottom > 0,
      );
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  return (
    <div
      className="hero-art"
      ref={ref}
      aria-label="Fictional sample yearbook: 42,860 minutes of music, 824 coding contributions and pizza as a comfort order."
    >
      <div className="recap-card music-card">
        <small>THE SOUNDTRACK</small>
        <strong>42,860</strong>
        <b>minutes</b>
        <Headphones className="headphones" strokeWidth={2.4} />
      </div>
      <div className="recap-card code-card">
        <small>THE BUILD ERA</small>
        <strong>824</strong>
        <b>contributions</b>
        <Code2 className="code-object" />
      </div>
      <div className="recap-card blue-card">
        <small>YOUR 2026</small>
        <strong>
          Quite
          <br />a year.
        </strong>
        <span className="chrome-star">✱</span>
      </div>
      <div className="scene-layer" aria-hidden="true">
        <SceneBoundary>
          <Suspense fallback={null}>{active && <Scene />}</Suspense>
        </SceneBoundary>
      </div>
      <div className="recap-card food-card">
        <small>COMFORT ORDER</small>
        <strong>
          Pizza,
          <br />
          obviously.
        </strong>
        <Pizza className="pizza-object" />
      </div>
      <div className="orange-sticker">
        main
        <br />
        character
        <br />
        energy<span>⌒</span>
      </div>
      <span className="sample-label">SAMPLE YEARBOOK</span>
    </div>
  );
}
