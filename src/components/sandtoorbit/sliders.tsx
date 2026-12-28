import type { CSSProperties, FC } from "react";
import { useState } from "react";
import { Caption, Picture } from "./figures";
import type { PictureName } from "./pictures";
import { useDemo } from "./demo";
import { useOnScreen } from "./hooks";
import s from "./sand.module.css";

/** The same board twice, once in colours of heat. The line between them can be dragged. */
export const HeatWipe: FC = () => {
  const [at, setAt] = useState(52);
  return (
    <figure className={s.plate}>
      <div
        className={`${s.frame} ${s.wipe}`}
        style={{ "--at": `${at}%` } as CSSProperties}
      >
        <Picture
          name="board-plain"
          sizes="(min-width: 1000px) 66vw, 100vw"
          alt="A circuit board called Running Light, seen from close up"
        />
        <div className={s.wipeTop}>
          <Picture
            name="board-heat"
            sizes="(min-width: 1000px) 66vw, 100vw"
            alt="The same board through the thermal camera. One copper track glows pink."
          />
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={at}
          aria-label="How much of the board the thermal camera shows"
          onChange={(e) => setAt(Number(e.target.value))}
        />
        <span className={s.wipeLine} aria-hidden />
      </div>
      <Caption n={10}>
        Drag the line. On the right the board as it looks, on the left through
        the thermal camera. One track is far too thin for what goes through it.
      </Caption>
    </figure>
  );
};

const STAGES: { name: PictureName; word: string; text: string; alt: string }[] =
  [
    {
      name: "board-plain",
      word: "Fine",
      text: "The track carries what it was made for.",
      alt: "The copper track looks like new",
    },
    {
      name: "board-brown",
      word: "Too warm",
      text: "The board around it turns brown. That stays.",
      alt: "The board has gone brown along the track",
    },
    {
      name: "board-glow",
      word: "Glowing",
      text: "Now it's a heater. You have a second or so.",
      alt: "The track glows orange",
    },
    {
      name: "board-burnt",
      word: "Gone",
      text: "Burnt through, and the circuit is open.",
      alt: "The track is charred and has a gap",
    },
  ];

/** One copper track with more and more current. */
export const Overload: FC = () => {
  const [stage, setStage] = useState(2);
  return (
    <figure className={s.plate}>
      <div className={`${s.frame} ${s.stages}`}>
        {STAGES.map((g, i) => (
          <div key={g.name} data-on={i <= stage} aria-hidden={i !== stage}>
            <Picture
              name={g.name}
              sizes="(min-width: 1000px) 50vw, 100vw"
              alt={g.alt}
            />
          </div>
        ))}
      </div>
      <fieldset className={s.steps}>
        <legend>Current through the track</legend>
        {STAGES.map((g, i) => (
          <label key={g.name}>
            <input
              type="radio"
              name="overload"
              checked={i === stage}
              onChange={() => setStage(i)}
            />
            <span>{g.word}</span>
          </label>
        ))}
      </fieldset>
      <Caption n={12}>
        <span aria-live="polite">{STAGES[stage]?.text}</span>
      </Caption>
    </figure>
  );
};

/** Two pictures from the same camera: the button up, and held down. */
export const LightButton: FC = () => {
  const [down, setDown] = useState(false);
  const { ref, visible } = useOnScreen<HTMLButtonElement>();
  const hands = useDemo(visible, [
    [0, () => setDown(true)],
    [900, () => setDown(false)],
  ]);
  const hold = (on: boolean) => () => {
    if (on) hands();
    setDown(on);
  };
  return (
    <figure className={s.plate}>
      <button
        ref={ref}
        type="button"
        className={`${s.frame} ${s.press}`}
        data-down={down}
        aria-label="The LIGHT button. Hold it down and the LED lights up."
        onPointerDown={hold(true)}
        onPointerUp={hold(false)}
        onPointerLeave={hold(false)}
        onPointerCancel={hold(false)}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && setDown(true)}
        onKeyUp={hold(false)}
        onBlur={hold(false)}
      >
        <Picture
          name="light-off"
          sizes="(min-width: 1000px) 34vw, 100vw"
          alt=""
        />
        <span>
          <Picture
            name="light-on"
            sizes="(min-width: 1000px) 34vw, 100vw"
            alt=""
          />
        </span>
      </button>
      <Caption n={19}>
        A button somebody made, wired to a battery and an LED. Press it.
      </Caption>
    </figure>
  );
};
