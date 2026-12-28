import type { FC } from "react";
import { useRef, useState } from "react";
import { Picture } from "./figures";
import {
  scrolledThrough,
  useFrames,
  useOnScreen,
  useReducedMotion,
} from "./hooks";
import type { PictureName } from "./pictures";
import s from "./sand.module.css";

// `metres` is how wide the thing in the picture is; `into` is the point the next picture lies behind.
const DEPTHS: {
  name: PictureName;
  title: string;
  text: string;
  size: string;
  metres: number;
  into: [number, number];
  alt: string;
}[] = [
  {
    name: "die-1",
    title: "The chip",
    text: "24 gold-plated legs and a lid you can take off.",
    size: "30 mm",
    metres: 3e-2,
    into: [50, 40],
    alt: "A purple ceramic chip with an open lid on a breadboard",
  },
  {
    name: "die-2",
    title: "Under the lid",
    text: "Gold wires lead from the legs to the silicon.",
    size: "9 mm",
    metres: 9e-3,
    into: [50, 50],
    alt: "Gold wires fan out from a small coloured square of silicon",
  },
  {
    name: "die-3",
    title: "The silicon",
    text: "Every field is a block you placed.",
    size: "2.6 mm",
    metres: 2.6e-3,
    into: [52, 44],
    alt: "The silicon chip from close up, with fields in green, orange and blue",
  },
  {
    name: "die-4",
    title: "A corner between blocks",
    text: "Orange is what's switching right now.",
    size: "0.9 mm",
    metres: 9e-4,
    into: [40, 52],
    alt: "Dense rows of wiring, with orange lights running through them",
  },
  {
    name: "die-5",
    title: "Single wires",
    text: "Long ones are slow. You can see it from here.",
    size: "0.15 mm",
    metres: 1.5e-4,
    into: [44, 48],
    alt: "Layers of metal wires crossing over each other",
  },
  {
    name: "die-6",
    title: "One gate",
    text: "This is the bottom. Everything above is made of these.",
    size: "0.04 mm",
    metres: 4e-5,
    into: [50, 50],
    alt: "Metal bars over a green and purple field of silicon: one gate",
  },
];
const LAST = DEPTHS.length - 1;
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** From a chip on the table down to one of its gates, by scrolling. */
const ChipDive: FC = () => {
  const calm = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const mark = useRef<HTMLSpanElement>(null);
  const eased = useRef(0);
  const [depth, setDepth] = useState(0);

  useFrames(visible && !calm, (dt) => {
    if (!ref.current) return;
    eased.current +=
      (scrolledThrough(ref.current) - eased.current) * Math.min(1, dt * 9);
    const at = Math.min(LAST, eased.current * (LAST + 0.35));
    layers.current.forEach((layer, i) => {
      if (!layer) return;
      const d = at - i;
      const shown = i === 0 ? 1 : smooth((d + 0.62) / 0.4);
      const hidden = d > 0.85;
      layer.style.visibility = shown === 0 || hidden ? "hidden" : "visible";
      layer.style.opacity = `${shown}`;
      const scale = d < 0 ? 1 + 0.08 * (1 + d / 0.62) : 1.08 * Math.pow(2.3, d);
      layer.style.transform = `scale(${scale.toFixed(4)})`;
    });
    const now = Math.min(LAST, Math.round(at));
    if (now !== depth) setDepth(now);
    if (mark.current) mark.current.style.top = `${(at / LAST) * 100}%`;
  });

  return (
    <div ref={ref} className={s.dive} data-calm={calm}>
      <div className={s.diveStage}>
        <i className={s.diveShade} aria-hidden />
        {DEPTHS.map((d, i) => (
          <figure key={d.name} aria-hidden={!calm && i !== depth}>
            <div
              ref={(e) => {
                layers.current[i] = e;
              }}
              className={s.diveLayer}
              style={{ transformOrigin: `${d.into[0]}% ${d.into[1]}%` }}
            >
              <Picture name={d.name} alt={d.alt} />
            </div>
            <figcaption data-on={calm || i === depth}>
              <strong>{d.title}</strong>
              <span>{d.text}</span>
              <span className={s.diveSize}>{d.size} across</span>
            </figcaption>
          </figure>
        ))}
        {!calm && depth === 0 && (
          <span className={s.hint} data-scroll aria-hidden>
            Keep scrolling, it goes deeper
          </span>
        )}
        <div className={s.depth} aria-hidden>
          {DEPTHS.map((d, i) => (
            <span
              key={d.name}
              style={{ top: `${(i / LAST) * 100}%` }}
              data-on={i === depth}
            >
              {d.size}
            </span>
          ))}
          <span ref={mark} className={s.depthMark} />
        </div>
      </div>
    </div>
  );
};

export default ChipDive;
