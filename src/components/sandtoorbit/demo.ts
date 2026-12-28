import { useCallback, useEffect, useRef } from "react";
import { useReducedMotion } from "./hooks";

/** Only one thing on the page shows itself at a time. This says until when it's taken. */
const stage = { until: 0 };
export const free = () => performance.now() > stage.until;
export const take = (ms: number) => {
  stage.until = performance.now() + ms;
};

/**
 * Lets something do its trick once, a moment after it has come into view: `acts` are
 * [milliseconds, what happens]. Never with reduced motion, and never after a hand was on it:
 * call what comes back as soon as somebody uses it.
 */
export function useDemo(visible: boolean, acts: [number, () => void][]) {
  const calm = useReducedMotion();
  const over = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const latest = useRef(acts);
  useEffect(() => {
    latest.current = acts;
  });
  const stop = useCallback(() => {
    over.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => {
    if (!visible || calm || over.current) return;
    let seen = 0;
    const id = setInterval(() => {
      if (over.current) return clearInterval(id);
      seen = free() ? seen + 1 : 0;
      if (seen < 4) return;
      clearInterval(id);
      over.current = true;
      const times = latest.current.map(([ms]) => ms);
      take(Math.max(...times) + 400);
      timers.current = times.map((ms, i) =>
        setTimeout(() => latest.current[i]?.[1](), ms)
      );
    }, 300);
    return () => clearInterval(id);
  }, [visible, calm]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return stop;
}
