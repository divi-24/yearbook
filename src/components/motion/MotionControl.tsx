import { Pause, Play } from "lucide-react";
import { useMediaQuery, useMotionPreference } from "../../lib/motion";
export default function MotionControl() {
  const { paused, setPaused } = useMotionPreference();
  const systemReduced = useMediaQuery("(prefers-reduced-motion)");
  return <button className="experience-motion-control" aria-label={systemReduced ? "Reduced motion follows your device setting" : paused ? "Enable animations" : "Pause animations"} aria-pressed={paused || systemReduced} disabled={systemReduced} onClick={() => setPaused(!paused)} title={systemReduced ? "Following your device’s reduced-motion setting" : paused ? "Turn animations on" : "Pause animations across Yearbook"}>
    {paused || systemReduced ? <Play size={14} /> : <Pause size={14} />}<span>{systemReduced ? "Reduced motion" : paused ? "Motion off" : "Motion on"}</span>
  </button>;
}
