import type { FC } from "react";
import { useEffect, useRef, useState } from "react";
import { Caption, Picture } from "./figures";
import { useOnScreen, useReducedMotion } from "./hooks";
import type { PartScene } from "./partScene";
import type { PictureName } from "./pictures";
import s from "./sand.module.css";

const PARTS: {
  file: string;
  label: string;
  name: string;
  text: string;
  act?: [string, string];
}[] = [
  {
    file: "relay",
    label: "Relay",
    name: "Relay, 5 V",
    text: "70 mA through the coil pulls the arm over, and the contacts switch something bigger.",
    act: ["Pull it in", "Let go"],
  },
  {
    file: "motor",
    label: "Motor",
    name: "Hobby motor",
    text: "Hold the propeller and it draws many times its normal current. The battery feels it, too.",
    act: ["Switch it on", "Switch it off"],
  },
  {
    file: "bldc",
    label: "Brushless",
    name: "Brushless motor",
    text: "Three coils that you switch in turn. Get the timing wrong and it only twitches.",
    act: ["Switch it on", "Switch it off"],
  },
  {
    file: "toroid_24",
    label: "Coil",
    name: "Ring coil",
    text: "Stores energy in its core. Ask for too much and the core is full, and the current runs away.",
  },
  {
    file: "dip14_open",
    label: "Open chip",
    name: "Chip with its lid up",
    text: "Gold wires as thin as a hair lead to the silicon. You can go all the way in.",
  },
  {
    file: "electrolytic_18_vented",
    label: "Burst",
    name: "Capacitor, burst",
    text: "Somebody put it in the wrong way round. The top is scored so that it opens there.",
  },
];

const PartsBench: FC = () => {
  const calm = useReducedMotion();
  const { ref, near, visible } = useOnScreen<HTMLDivElement>("200px");
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PartScene | null>(null);
  const [index, setIndex] = useState(0);
  const [on, setOn] = useState(false);
  const [turned, setTurned] = useState(false);
  const [ready, setReady] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const part = PARTS[index] ?? PARTS[0]!;

  useEffect(() => {
    if (!near || !canvas.current) return;
    let gone = false;
    const target = canvas.current;
    void import("./partScene")
      .then(({ createPartScene }) => {
        if (gone) return;
        scene.current = createPartScene(target);
        setReady("");
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [near]);

  const started = ready !== null;
  useEffect(() => {
    if (!started) return;
    let stale = false;
    scene.current
      ?.show(part.file)
      .then(() => !stale && setReady(part.file))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [part.file, started]);

  useEffect(() => scene.current?.run(visible, !calm), [visible, calm, started]);
  useEffect(() => scene.current?.power(on), [on, part.file, ready]);

  const live = ready === part.file && !failed;
  return (
    <figure className={`${s.plate} ${s.bench}`}>
      <div ref={ref} className={s.benchView} data-live={live}>
        <Picture
          name={`p-${part.file}` as PictureName}
          sizes="(min-width: 1000px) 60vw, 100vw"
          alt={part.name}
        />
        <canvas
          ref={canvas}
          tabIndex={live ? 0 : -1}
          role="img"
          aria-label={`${part.name}, in 3D. Drag it or use the arrow keys to turn it.`}
          onPointerDown={() => setTurned(true)}
          onKeyDown={(e) => {
            const by = {
              ArrowLeft: [-1, 0],
              ArrowRight: [1, 0],
              ArrowUp: [0, -1],
              ArrowDown: [0, 1],
            }[e.key];
            if (!by) return;
            e.preventDefault();
            scene.current?.turn((by[0] ?? 0) * 0.2, (by[1] ?? 0) * 0.15);
          }}
        />
        {live && !turned && (
          <span className={s.hint} data-turn aria-hidden>
            Drag to turn it
          </span>
        )}
        {part.act && live && (
          <button
            type="button"
            className={s.key}
            aria-pressed={on}
            onClick={() => setOn(!on)}
          >
            {part.act[on ? 1 : 0]}
          </button>
        )}
      </div>
      <fieldset className={s.drawers}>
        <legend className={s.unseen}>Take a part out of the cabinet</legend>
        {PARTS.map((p, i) => (
          <label key={p.file}>
            <input
              type="radio"
              name="part"
              checked={i === index}
              onChange={() => {
                setIndex(i);
                setOn(false);
              }}
            />
            <span>{p.label}</span>
          </label>
        ))}
      </fieldset>
      <Caption n={5}>
        <strong>{part.name}.</strong> {part.text}
      </Caption>
    </figure>
  );
};

export default PartsBench;
