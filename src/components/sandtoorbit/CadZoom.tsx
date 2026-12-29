import type { FC, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { Picture } from "./figures";
import { useMedia, useOnScreen } from "./hooks";
import s from "./sand.module.css";

type Point = [x: number, y: number];

// To exchange the computer: another picture in `pictures`, and the four corners of its glass here,
// as parts of the picture's width and height: top left, top right, bottom right, bottom left.
const COMPUTER = {
  name: "computer",
  alt: "The workshop's computer on the bench at night, with the lamp beside it",
  shape: 1600 / 900,
  glass: [
    [0.2855, 0.1614],
    [0.6238, 0.1614],
    [0.6191, 0.6092],
    [0.2914, 0.6089],
  ] as [Point, Point, Point, Point],
} as const;
const TUBE = 1.32; // the glass is this much wider than high
const TALL = 1.2; // the program may stand this much higher on the small glass, to fill it
const FINE = 1.5; // the picture is laid out this much larger, so it stays sharp longer

/** The same in CSS: everything else gets the picture above and the program below it. */
const ZOOMS =
  "(min-width: 1000px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";

/** The transform that puts a box of w by h onto four corners. */
function onto(w: number, h: number, [a, b, c, d]: Point[]) {
  if (!a || !b || !c || !d) return "none";
  const [sx, sy] = [a[0] - b[0] + c[0] - d[0], a[1] - b[1] + c[1] - d[1]];
  const [x1, y1] = [b[0] - c[0], b[1] - c[1]];
  const [x2, y2] = [d[0] - c[0], d[1] - c[1]];
  const all = x1 * y2 - x2 * y1;
  const g = (sx * y2 - x2 * sy) / all;
  const k = (x1 * sy - sx * y1) / all;
  const across = [b[0] - a[0] + g * b[0], b[1] - a[1] + g * b[1], 0, g];
  const down = [d[0] - a[0] + k * d[0], d[1] - a[1] + k * d[1], 0, k];
  return `matrix3d(${[
    ...across.map((n) => n / w),
    ...down.map((n) => n / h),
    ...[0, 0, 1, 0],
    ...[a[0], a[1], 0, 1],
  ].join()})`;
}

/** The computer on the bench. Scrolling brings one closer, until its screen is the page. */
const CadZoom: FC<{ children: ReactNode }> = ({ children }) => {
  const { ref: track, near } = useOnScreen<HTMLDivElement>("300px");
  const zooms = useMedia(ZOOMS);
  const stage = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const tube = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const shine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const [t, st, r, p, n, g] = [
      track.current,
      stage.current,
      room.current,
      tube.current,
      inside.current,
      shine.current,
    ];
    if (!near || !zooms || !t || !st || !r || !p || !n || !g) return;
    let asked = 0;
    let rests: ReturnType<typeof setTimeout> | undefined;
    const draw = () => {
      asked = 0;
      const [W, H] = [st.clientWidth, st.clientHeight];
      const gone = -t.getBoundingClientRect().top;
      const way = Math.min(1, Math.max(0, gone / (t.offsetHeight - H)));
      // The tube at the end: as wide as the window, or wider if the window is high.
      const w = Math.max(W, H * TUBE);
      const h = w / TUBE;
      const end: Point[] = [
        [(W - w) / 2, (H - h) / 2],
        [(W + w) / 2, (H - h) / 2],
        [(W + w) / 2, (H + h) / 2],
        [(W - w) / 2, (H + h) / 2],
      ];
      // The picture fills the window at first, and at the end its glass is as wide as the tube.
      const { shape, glass } = COMPUTER;
      const pw = Math.max(W, H * shape);
      const [cx, cy] = [0, 1].map(
        (k) => glass.reduce((sum, q) => sum + (q[k] ?? 0), 0) / 4
      ) as Point;
      const last = w / (pw * (glass[1][0] - glass[0][0]));
      // Each step makes it larger by the same part, so it feels like walking up to it.
      const eased = way * way * (3 - 2 * way);
      const scale = last ** eased;
      const part = (scale - 1) / (last - 1);
      const from: Point = [(W - pw) / 2, (H - pw / shape) / 2];
      const to: Point = [
        W / 2 - cx * pw * last,
        H / 2 - (cy * pw * last) / shape,
      ];
      const at = (k: 0 | 1) => from[k] + (to[k] - from[k]) * part;
      const [x, y] = [at(0), at(1)];
      r.style.width = `${pw * FINE}px`;
      r.style.transform = `translate(${x}px, ${y}px) scale(${scale / FINE})`;
      // The corners of the glass in the picture; the last bit goes over into the plain rectangle.
      const corners = glass.map(([u, v], i) => {
        const e = end[i] ?? [0, 0];
        const now = [x + u * pw * scale, y + (v * pw * scale) / shape];
        const then = [to[0] + u * pw * last, to[1] + (v * pw * last) / shape];
        return [0, 1].map(
          (k) => (now[k] ?? 0) + part * ((e[k] ?? 0) - (then[k] ?? 0))
        ) as Point;
      });
      const open = way > 0.998;
      p.style.width = `${w}px`;
      p.style.height = `${h}px`;
      p.style.transform = open
        ? `translate(${(W - w) / 2}px, ${(H - h) / 2}px)`
        : onto(w, h, corners);
      const glassy = 1 - part;
      p.style.borderRadius = `${glassy * 6.5}% / ${glassy * 8.5}%`;
      g.style.opacity = `${glassy}`;
      n.style.transform = open
        ? ""
        : `scaleY(${1 + (Math.min(TALL, h / H) - 1) * glassy})`;
      // Thin lines are drawn stronger while they're small. In steps: each one draws it all anew.
      const far = open ? "0" : part < 0.2 ? "3" : part < 0.55 ? "2" : "1";
      if (st.dataset["far"] !== far) st.dataset["far"] = far;
      st.dataset["open"] = `${open}`;
      st.dataset["ready"] = "true";
    };
    // On the way it only gets moved as it is. As soon as it rests it's drawn sharply again.
    const ask = () => {
      if (!asked) asked = requestAnimationFrame(draw);
      st.dataset["moving"] = "true";
      clearTimeout(rests);
      rests = setTimeout(() => delete st.dataset["moving"], 160);
    };
    // Whoever comes by keyboard gets the program at its full size.
    const come = () => {
      if (st.dataset["open"] !== "true")
        window.scrollBy({
          top: t.getBoundingClientRect().bottom - window.innerHeight,
          behavior: "instant",
        });
    };
    draw();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    p.addEventListener("focusin", come);
    return () => {
      cancelAnimationFrame(asked);
      clearTimeout(rests);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      p.removeEventListener("focusin", come);
      for (const e of [r, p, n, g]) e.removeAttribute("style");
      for (const k of ["open", "ready", "far", "moving"]) delete st.dataset[k];
    };
  }, [near, zooms, track]);

  return (
    <div ref={track} className={s.cadTrack}>
      <div ref={stage} className={s.cadStage}>
        <div ref={room} className={s.cadRoom}>
          <Picture
            name={COMPUTER.name}
            alt={COMPUTER.alt}
            sizes="(min-width: 1000px) 166vw, 100vw"
          />
        </div>
        <div ref={tube} className={s.cadTube}>
          <div ref={inside}>{children}</div>
          <div ref={shine} className={s.cadShine} aria-hidden />
        </div>
      </div>
    </div>
  );
};

export default CadZoom;
