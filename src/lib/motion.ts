import { useEffect, useState, useSyncExternalStore } from "react";
const preferenceKey = "yearbook:calm-motion";
const eventName = "yearbook:motion-change";
let paused = false;
try { paused = localStorage.getItem(preferenceKey) === "true"; } catch { /* Private browsing can disable storage. */ }
function subscribe(listener: () => void) {
  const storage = (event: StorageEvent) => {
    if (event.key === preferenceKey || event.key === null) {
      paused = event.newValue === "true";
      listener();
    }
  };
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(eventName, listener); window.removeEventListener("storage", storage); };
}
const getPaused = () => paused;
export function setMotionPaused(value: boolean) {
  paused = value;
  try { localStorage.setItem(preferenceKey, String(value)); } catch { /* The setting still works for this visit. */ }
  window.dispatchEvent(new Event(eventName));
}
export function useMotionPreference() {
  const paused = useSyncExternalStore(subscribe, getPaused);
  return { paused, setPaused: setMotionPaused };
}
export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  const paused = useSyncExternalStore(subscribe, getPaused);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches || (query === "(prefers-reduced-motion: reduce)" && paused);
}
