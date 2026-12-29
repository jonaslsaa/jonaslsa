import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** Follows a media query. The server and the first paint say no. */
export const useMedia = (query: string) =>
  useSyncExternalStore(
    (changed) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", changed);
      return () => list.removeEventListener("change", changed);
    },
    () => window.matchMedia(query).matches,
    () => false
  );

export const useReducedMotion = () =>
  useMedia("(prefers-reduced-motion: reduce)");

/** `near` turns true once and stays, for loading. `visible` follows the screen, for running. */
export function useOnScreen<T extends Element>(margin = "600px") {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const loader = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        loader.disconnect();
      },
      { rootMargin: `${margin} 0px` }
    );
    const watcher = new IntersectionObserver(
      ([entry]) => setVisible(!!entry?.isIntersecting),
      { rootMargin: "-12% 0px" }
    );
    loader.observe(element);
    watcher.observe(element);
    return () => {
      loader.disconnect();
      watcher.disconnect();
    };
  }, [margin]);
  return { ref, near, visible };
}

/** Calls back once a frame while `on`, with the seconds since the last one. */
export function useFrames(
  on: boolean,
  step: (dt: number, now: number) => void
) {
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    if (!on) return;
    let last = performance.now();
    let id = requestAnimationFrame(function frame(now) {
      latest.current(Math.min((now - last) / 1000, 0.1), now / 1000);
      last = now;
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [on]);
}

/** How far a tall element has been scrolled through, 0 to 1, while it is on screen. */
export function scrolledThrough(element: Element) {
  const box = element.getBoundingClientRect();
  return Math.min(
    1,
    Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight))
  );
}
