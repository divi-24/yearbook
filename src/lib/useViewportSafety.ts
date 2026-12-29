import { useEffect } from "react";
/** Move sticky actions out of the keyboard’s way and keep focused fields visible. */
export function useViewportSafety() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let baseline = viewport.height,
      lastWidth = viewport.width;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const editable = () =>
      document.activeElement instanceof HTMLElement &&
      document.activeElement.matches(
        'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]),textarea,[contenteditable="true"]',
      )
        ? document.activeElement
        : null;
    const update = () => {
      const field = editable();
      if (Math.abs(viewport.width - lastWidth) > 80) {
        baseline = viewport.height;
        lastWidth = viewport.width;
      }
      if (!field) baseline = Math.max(viewport.height, window.innerHeight);
      const open =
        !!field &&
        baseline - viewport.height > 140 &&
        window.innerWidth <= 1200;
      document.documentElement.dataset.keyboardOpen = String(open);
      if (open && field) {
        const rect = field.getBoundingClientRect();
        if (
          rect.bottom > viewport.offsetTop + viewport.height - 28 ||
          rect.top < viewport.offsetTop + 16
        )
          field.scrollIntoView({ block: "center", behavior: "instant" });
      }
    };
    const focus = () => {
      update();
      clearTimeout(timer);
      timer = setTimeout(update, 300);
    };
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", focus);
    return () => {
      clearTimeout(timer);
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", focus);
      delete document.documentElement.dataset.keyboardOpen;
    };
  }, []);
}
