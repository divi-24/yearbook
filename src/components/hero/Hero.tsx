import {
  lazy,
  Suspense,
  Component,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { Headphones, Code2 } from "lucide-react";
import gsap from "gsap";
import { useMediaQuery } from "../../lib/motion";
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
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const small = useMediaQuery("(max-width: 1200px)");
  useEffect(() => {
    if (!active || reduced || small) return;
    const el = ref.current!;
    const context = gsap.context(() => {
      gsap.to(el, {
        y: -5,
        duration: 3,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, el);
    const move = (event: PointerEvent) => {
      const bounds = el.getBoundingClientRect();
      gsap.to(el, {
        rotationY: ((event.clientX - bounds.left) / bounds.width - 0.5) * 5,
        rotationX: ((event.clientY - bounds.top) / bounds.height - 0.5) * -3,
        duration: 0.5,
        transformPerspective: 1200,
      });
    };
    const leave = () =>
      gsap.to(el, { rotationX: 0, rotationY: 0, duration: 0.6 });
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      context.revert();
      gsap.killTweensOf(el);
    };
  }, [active, reduced, small]);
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
          <Suspense fallback={null}>
            {active && !small && <Scene reduced={reduced} />}
          </Suspense>
        </SceneBoundary>
      </div>
      <div className="recap-card food-card">
        <small>COMFORT ORDER</small>
        <strong>
          Pizza,
          <br />
          obviously.
        </strong>
        <svg className="pizza-object" viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="cheese" x2="1" y2="1">
              <stop stopColor="#ffdc70" />
              <stop offset="1" stopColor="#f3a426" />
            </linearGradient>
          </defs>
          <path
            d="M15 107 L43 16 Q89 18 110 67 Z"
            fill="url(#cheese)"
            stroke="#d38320"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M43 16 Q89 18 110 67"
            fill="none"
            stroke="#cc7c23"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M43 13 Q89 15 112 64"
            fill="none"
            stroke="#efa943"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {[
            [48, 42],
            [76, 45],
            [85, 67],
            [48, 69],
            [30, 89],
          ].map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r="8"
              fill="#d84513"
              stroke="#af3c13"
              strokeWidth="1.5"
            />
          ))}
          <path
            d="M57 29l4 3m-26 30 3 3m25 15 4-2m-29 22 4-1"
            stroke="#f9edba"
            strokeWidth="3"
          />
        </svg>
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
