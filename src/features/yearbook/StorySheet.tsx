import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import StoryPage from "./StoryPage";

export const SHEET_WIDTH = 540;

/** Scale the printed page, rather than reflowing its artwork at each breakpoint. */
export default function StorySheet(props: ComponentProps<typeof StoryPage>) {
  const frame = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 1, height: 960 });
  useLayoutEffect(() => {
    const update = () => {
      if (!frame.current || !paper.current) return;
      const scale = Math.min(1, frame.current.clientWidth / SHEET_WIDTH);
      const height = paper.current.offsetHeight;
      setSize((prev) => prev.scale === scale && prev.height === height ? prev : { scale, height });
    };
    const observer = new ResizeObserver(update);
    if (frame.current) observer.observe(frame.current);
    if (paper.current) observer.observe(paper.current);
    update();
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={frame} className="story-sheet-frame" style={{ height: size.height * size.scale }}>
      <div ref={paper} className="story-sheet" style={{ transform: `scale(${size.scale})` }}>
        <StoryPage {...props} />
      </div>
    </div>
  );
}
