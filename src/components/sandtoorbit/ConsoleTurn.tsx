import type { FC } from "react";
import { useEffect, useRef, useState } from "react";
import { Caption, Picture } from "./figures";
import {
  scrolledThrough,
  useFrames,
  useOnScreen,
  useReducedMotion,
} from "./hooks";
import s from "./sand.module.css";

const FRAMES = 80;
const NOTES = [
  {
    until: 0.36,
    title: "Your processor",
    text: "Your own gates and your own instructions, in one chip.",
  },
  {
    until: 0.68,
    title: "Your picture and sound chips",
    text: "One draws the lines of the screen, the other drives the speaker.",
  },
  {
    until: 1.01,
    title: "Your console",
    text: "Your game on the cartridge, and four batteries that last as long as your design lets them.",
  },
];

/** The camera goes round the console as the page is scrolled. */
const ConsoleTurn: FC = () => {
  const calm = useReducedMotion();
  const { ref, near, visible } = useOnScreen<HTMLDivElement>("1200px");
  const canvas = useRef<HTMLCanvasElement>(null);
  const frames = useRef<HTMLImageElement[]>([]);
  const drawn = useRef("");
  const eased = useRef(0);
  const [note, setNote] = useState(0);

  useEffect(() => {
    if (!near || calm || frames.current.length) return;
    // Every eighth picture first, so that there is something to turn at once.
    const order = [...Array(FRAMES).keys()].sort(
      (a, b) => Number(a % 8 !== 0) - Number(b % 8 !== 0) || a - b
    );
    const small = window.innerWidth < 700;
    for (const i of order) {
      if (small && i % 2 && i !== FRAMES - 1) continue;
      const image = new Image();
      image.decoding = "async";
      image.src = `/sand-to-orbit/turn/${String(i).padStart(2, "0")}.webp`;
      frames.current[i] = image;
    }
  }, [near, calm]);

  useFrames(visible && !calm, (dt) => {
    const c = canvas.current;
    if (!ref.current || !c) return;
    const goal = scrolledThrough(ref.current);
    eased.current += (goal - eased.current) * Math.min(1, dt * 10);
    const at = Math.min(1, eased.current / 0.86);
    const n = NOTES.findIndex((x) => at < x.until);
    if (n >= 0 && n !== note) setNote(n);
    const want = Math.round(at * (FRAMES - 1));
    let best = -1;
    for (let i = 0; i < FRAMES; i++) {
      const image = frames.current[i];
      if (
        image?.complete &&
        image.naturalWidth &&
        (best < 0 || Math.abs(i - want) < Math.abs(best - want))
      )
        best = i;
    }
    const image = frames.current[best];
    if (!image) return;
    const ratio = Math.min(window.devicePixelRatio, 2);
    const w = Math.round(c.clientWidth * ratio);
    const h = Math.round(c.clientHeight * ratio);
    const key = `${best} ${w} ${h}`;
    if (key === drawn.current) return;
    drawn.current = key;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const iw = image.naturalWidth * scale;
    const ih = image.naturalHeight * scale;
    c.getContext("2d")?.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih);
    c.dataset.drawn = "";
  });

  return (
    <div ref={ref} className={s.turn} data-calm={calm}>
      <figure className={s.turnStage}>
        <Picture
          name="console"
          alt="A game console on one circuit board: cartridge, colour screen, speaker, four chips, a steering cross and two big buttons"
        />
        {!calm && <canvas ref={canvas} aria-hidden />}
        {!calm && note === 0 && (
          <span className={s.hint} data-scroll aria-hidden>
            Keep scrolling, it turns
          </span>
        )}
        <ol className={s.turnNotes}>
          {NOTES.map((x, i) => (
            <li key={x.title} data-on={calm || i === note}>
              <strong>{x.title}</strong>
              <span>{x.text}</span>
            </li>
          ))}
        </ol>
        <Caption n={27}>
          A console on one board, drawn with the game&apos;s own models.
        </Caption>
      </figure>
    </div>
  );
};

export default ConsoleTurn;
