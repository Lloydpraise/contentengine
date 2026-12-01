import { useCallback, useEffect, useRef, useState } from "react";
import { usePersistentState } from "./store.js";

// Instagram's embed is a cross-origin iframe, so the app can't see the player.
// A video counts as watched when it is tapped, or stays mostly on screen this long.
const WATCH_MS = 5000;

/**
 * Which videos this browser has watched.
 * `before` is frozen when the app opens, so nothing jumps while someone is scrolling:
 * what they watch now only moves to the bottom the next time they come.
 */
export function useWatched() {
  const [all, setAll] = usePersistentState("ce-watched-v1", {});
  const [before] = useState(() => all);
  const mark = useCallback((id) => setAll((prev) => (prev[id] ? prev : { ...prev, [id]: Date.now() })), [setAll]);
  const watchedLast = useCallback(
    (list) => [...list.filter((i) => !before[i.id]), ...list.filter((i) => before[i.id])],
    [before]
  );
  return { mark, watchedLast, wasWatched: (id) => Boolean(before[id]) };
}

/** Calls onWatched once the video inside `ref` has been tapped or looked at long enough. */
export function useWatchSignal(ref, { active, ready, onWatched }) {
  const callback = useRef(onWatched);
  callback.current = onWatched;

  // tapping into the iframe moves focus there and blurs our window
  useEffect(() => {
    if (!active) return undefined;
    const blur = () =>
      window.setTimeout(() => {
        const el = document.activeElement;
        if (el?.tagName === "IFRAME" && ref.current?.contains(el)) callback.current?.();
      }, 0);
    window.addEventListener("blur", blur);
    return () => window.removeEventListener("blur", blur);
  }, [active, ref]);

  useEffect(() => {
    const el = ref.current;
    if (!active || !ready || !el || !("IntersectionObserver" in window)) return undefined;
    let timer = 0;
    const stop = () => {
      window.clearTimeout(timer);
      timer = 0;
    };
    let visible = false;
    const start = () => {
      stop();
      if (!visible || document.visibilityState !== "visible") return;
      timer = window.setTimeout(() => {
        // a feed post hidden behind the open idea isn't being watched
        const overlay = document.querySelector(".ce-overlay");
        if (overlay && !overlay.contains(el)) start();
        else callback.current?.();
      }, WATCH_MS);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        // "mostly on screen": 60% of the video, or the video filling half of a short screen
        const now =
          entry.intersectionRatio >= 0.6 || entry.intersectionRect.height >= window.innerHeight * 0.5;
        if (now !== visible) {
          visible = now;
          start();
        }
      },
      { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] }
    );
    io.observe(el);
    document.addEventListener("visibilitychange", start);
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", start);
    };
  }, [active, ready, ref]);
}
