import type { FC } from "react";
import { useEffect, useRef, useState } from "react";
import { useDemo } from "./demo";
import { Caption, Picture } from "./figures";
import {
  scrolledThrough,
  useFrames,
  useOnScreen,
  useReducedMotion,
} from "./hooks";
import { NOTES, useOrgan } from "./organSound";
import type { PictureName } from "./pictures";
import s from "./sand.module.css";

/** One picture for every step from the bare board to the finished organ, all from the same camera. */
const FRAMES = 22;
const LAST = FRAMES - 1;
const STEPS = [
  {
    name: "Board",
    frame: 0,
    title: "The organ from figure 4",
    text: "It's on a circuit board by now, and it plays. But you wouldn't put it on a shelf like that.",
  },
  {
    name: "Case",
    frame: 8,
    title: "One block, and it's a case",
    text: "Put it over the board and it's hollow inside. Then pull the walls until it's as wide as you like.",
  },
  {
    name: "Parts",
    frame: 16,
    title: "The pads move into the wall",
    text: "So do knobs, lamps, screens and speakers. Their openings and wires come with them.",
  },
  {
    name: "Material",
    frame: 18,
    title: "Walnut at both ends",
    text: "There are 18 materials, from oak and brass to carbon fibre and clear acrylic.",
  },
  {
    name: "Finished",
    frame: LAST,
    title: "And it's yours",
    text: "It's still the same circuit, so the pads still play. The scale knows what you've used, too.",
  },
];
/** Which picture is on at this point of the way, 0 to 1. It rests where there's something to read. */
const WAY = [
  [0, 0],
  [0.09, 0],
  [0.32, 8],
  [0.38, 8],
  [0.58, 16],
  [0.62, 16],
  [0.68, 18],
  [0.73, 18],
  [0.82, LAST],
  [1, LAST],
] as const;
const frameAt = (at: number) => {
  for (let i = 1; i < WAY.length; i++) {
    const [a, from] = WAY[i - 1]!;
    const [b, to] = WAY[i]!;
    if (at <= b) return from + ((to - from) * (at - a)) / (b - a);
  }
  return LAST;
};
const stepAt = (frame: number) =>
  frame < 0.5 ? 0 : frame < 8.5 ? 1 : frame < 16.5 ? 2 : frame < 18.5 ? 3 : 4;

const FINISHES: { name: PictureName; word: string; chip: string }[] = [
  { name: "body-red", word: "Red and walnut", chip: s.chipRed! },
  { name: "body-green", word: "Green and oak", chip: s.chipGreen! },
  { name: "body-clear", word: "Purple acrylic", chip: s.chipClear! },
  { name: "body-carbon", word: "Carbon fibre", chip: s.chipCarbon! },
  { name: "body-bakelite", word: "Bakelite and brass", chip: s.chipBakelite! },
];
const SIZES = "(min-width: 900px) max(100vw, 170vh), 125vw";

// The four corners of each pad in the finished picture, in percent.
const PADS: [number, number][][] = [
  [
    [36.3, 44.8],
    [41.4, 42.3],
    [38.3, 37.5],
    [33.4, 39.7],
  ],
  [
    [41.9, 42.1],
    [46.6, 39.7],
    [43.3, 35.3],
    [38.7, 37.3],
  ],
  [
    [47.0, 39.5],
    [51.4, 37.3],
    [47.9, 33.1],
    [43.7, 35.1],
  ],
  [
    [51.8, 37.1],
    [55.8, 35.1],
    [52.2, 31.2],
    [48.3, 33.0],
  ],
  [
    [56.2, 34.9],
    [60.0, 33.0],
    [56.3, 29.3],
    [52.6, 31.0],
  ],
  [
    [60.3, 32.8],
    [63.9, 31.1],
    [60.1, 27.6],
    [56.6, 29.2],
  ],
  [
    [64.2, 30.9],
    [67.6, 29.2],
    [63.7, 26.0],
    [60.4, 27.5],
  ],
  [
    [67.9, 29.1],
    [71.0, 27.5],
    [67.1, 24.4],
    [64.0, 25.8],
  ],
];

const BodyShop: FC = () => {
  const calm = useReducedMotion();
  const { ref, near, visible } = useOnScreen<HTMLDivElement>("1400px");
  const canvas = useRef<HTMLCanvasElement>(null);
  const frames = useRef<HTMLImageElement[]>([]);
  const drawn = useRef("");
  const eased = useRef(-1);
  const [step, setStep] = useState(STEPS.length - 1);
  const [finish, setFinish] = useState(0);
  const [seen, setSeen] = useState([0]);
  const { pressed, setPressed, play } = useOrgan();
  const finished = step === STEPS.length - 1;
  const hands = useDemo(visible && finished, [
    ...PADS.map((_, i): [number, () => void] => [
      500 + i * 170,
      () => setPressed(i),
    ]),
    [500 + PADS.length * 170, () => setPressed(null)],
  ]);

  useEffect(() => {
    if (!near || calm || frames.current.length) return;
    const small = window.innerWidth < 900;
    // The ones it rests on come first.
    const rests = STEPS.map((x) => x.frame);
    const order = [...Array(FRAMES).keys()].sort(
      (a, b) => Number(!rests.includes(a)) - Number(!rests.includes(b)) || a - b
    );
    for (const i of order) {
      const image = new Image();
      image.decoding = "async";
      image.src = `/sand-to-orbit/body/${small ? "s" : "l"}${String(i).padStart(
        2,
        "0"
      )}.webp`;
      frames.current[i] = image;
    }
  }, [near, calm]);

  useFrames(visible && !calm, (dt) => {
    const c = canvas.current;
    if (!ref.current || !c) return;
    const goal = scrolledThrough(ref.current);
    eased.current =
      eased.current < 0
        ? goal
        : eased.current + (goal - eased.current) * Math.min(1, dt * 10);
    const at = frameAt(eased.current);
    const now = stepAt(at);
    if (now !== step) setStep(now);
    const ready = (i: number) => {
      const image = frames.current[i];
      return image?.complete && image.naturalWidth ? image : undefined;
    };
    let from = Math.floor(at);
    while (from > 0 && !ready(from)) from--;
    const under = ready(from);
    if (!under) return;
    // One picture turns into the next in the middle of the way between them.
    const over = from < LAST ? ready(from + 1) : undefined;
    const mix = Math.min(1, Math.max(0, (at - from - 0.25) * 2));
    const key = `${from} ${over ? mix.toFixed(2) : 0}`;
    if (key === drawn.current) return;
    drawn.current = key;
    if (c.width !== under.naturalWidth) {
      c.width = under.naturalWidth;
      c.height = under.naturalHeight;
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.globalAlpha = 1;
    g.drawImage(under, 0, 0);
    if (over && mix > 0) {
      g.globalAlpha = mix;
      g.drawImage(over, 0, 0);
    }
    // At the end the sharper picture below takes over, in the chosen materials.
    c.dataset.drawn = String(from < LAST);
  });

  const choose = (i: number) => {
    setFinish(i);
    setSeen((v) => (v.includes(i) ? v : [...v, i]));
  };
  const shown = STEPS[step]!;

  return (
    <div ref={ref} className={s.body} data-calm={calm}>
      <figure className={s.bodyStage}>
        <div className={s.bodyView}>
          <div className={s.bodyPlane}>
            {FINISHES.map(
              (f, i) =>
                seen.includes(i) && (
                  <div
                    key={f.name}
                    className={s.bodyFinish}
                    data-on={i === finish || i === 0}
                    aria-hidden={i !== finish}
                  >
                    <Picture
                      name={f.name}
                      sizes={SIZES}
                      alt={`An organ with eight brass pads in its own case, ${f.word.toLowerCase()}, on the turntable of the body workshop`}
                    />
                  </div>
                )
            )}
            {calm && !finished && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className={s.bodyFinish}
                src={`/sand-to-orbit/body/l${String(shown.frame).padStart(
                  2,
                  "0"
                )}.webp`}
                alt={shown.title}
              />
            )}
            {!calm && <canvas ref={canvas} aria-hidden />}
            {PADS.map((corners, i) => (
              <button
                key={i}
                type="button"
                className={s.brass}
                disabled={!finished}
                data-pressed={pressed === i}
                style={{
                  clipPath: `polygon(${corners
                    .map(([x, y]) => `${x}% ${y}%`)
                    .join(", ")})`,
                }}
                onPointerDown={() => {
                  hands();
                  play(i);
                }}
                onClick={(e) => e.detail === 0 && play(i)}
              >
                <span className={s.unseen}>
                  Play the pad behind {NOTES[i]?.ohms}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className={s.bodyWords}>
          <ol className={s.bodyNotes}>
            {STEPS.map((x, i) => (
              <li key={x.name} data-on={i === step}>
                <strong>{x.title}</strong>
                <span>{x.text}</span>
              </li>
            ))}
          </ol>
          <fieldset className={s.chips} data-on={finished} disabled={!finished}>
            <legend className={s.unseen}>Materials of the case</legend>
            {FINISHES.map((f, i) => (
              <label key={f.name}>
                <input
                  type="radio"
                  name="body-finish"
                  checked={i === finish}
                  onChange={() => choose(i)}
                />
                <i className={f.chip} aria-hidden />
                <span>{f.word}</span>
              </label>
            ))}
          </fieldset>
          {calm && (
            <fieldset className={s.steps}>
              <legend className={s.unseen}>From the board to the device</legend>
              {STEPS.map((x, i) => (
                <label key={x.name}>
                  <input
                    type="radio"
                    name="body-step"
                    checked={i === step}
                    onChange={() => setStep(i)}
                  />
                  <span>{x.name}</span>
                </label>
              ))}
            </fieldset>
          )}
        </div>
        <Caption n={22}>Straight from the game, one step at a time.</Caption>
      </figure>
    </div>
  );
};

export default BodyShop;
