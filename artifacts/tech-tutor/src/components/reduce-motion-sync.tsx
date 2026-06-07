import { useEffect } from "react";
import { useSettingsStore } from "@/lib/settings-store";

/** Applies reduce-motion class on <html> from settings + system preference. */
export function ReduceMotionSync() {
  const { reduceMotion } = useSettingsStore();

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      document.documentElement.classList.toggle(
        "reduce-motion",
        reduceMotion || media.matches,
      );
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [reduceMotion]);

  return null;
}
