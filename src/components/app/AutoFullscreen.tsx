import { useEffect } from "react";

/** Browsers only allow fullscreen after a user gesture, so enter it on the first tap. */
export function AutoFullscreen() {
  useEffect(() => {
    const enter = () => {
      if (document.fullscreenElement || !document.fullscreenEnabled) return;
      document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    };
    enter();
    window.addEventListener("pointerup", enter, { once: true });
    return () => window.removeEventListener("pointerup", enter);
  }, []);
  return null;
}
