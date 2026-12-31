import type { FC } from "react";
import { useState } from "react";
import { useOnScreen } from "./hooks";
import { Caption, Picture } from "./figures";
import { useDemo } from "./demo";
import { NOTES, useOrgan } from "./organSound";
import s from "./sand.module.css";

// Where the gold pads lie in the picture, in shares of its width.
const PADS = [15.7, 23.9, 32.1, 40.4, 48.7, 57.0, 65.3, 73.5];

const Organ: FC = () => {
  const { pressed, setPressed, play: sound } = useOrgan();
  const [drawing, setDrawing] = useState(false);
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const hands = useDemo(visible, [
    ...PADS.map((_, i): [number, () => void] => [i * 170, () => setPressed(i)]),
    [PADS.length * 170, () => setPressed(null)],
  ]);
  const play = (i: number) => {
    hands();
    sound(i);
  };

  return (
    <figure className={`${s.plate} ${s.bleed}`}>
      <div ref={ref} className={s.organStage}>
        <div className={s.frame}>
          <Picture
            name="organ-parts"
            sizes="100vw"
            alt="A small organ on the table: two transistors, two LEDs, a speaker and eight gold pads"
          />
          <div className={s.asDrawing} data-on={drawing} aria-hidden={!drawing}>
            <Picture
              name="organ-drawing"
              sizes="100vw"
              alt="The same organ as a circuit diagram, in the same place on the table"
            />
          </div>
          {PADS.map((at, i) => (
            <button
              key={at}
              type="button"
              className={s.pad}
              style={{
                left: `${at}%`,
                transform: `translateX(-50%) skewX(${((at - 53) * 0.2).toFixed(
                  1
                )}deg)`,
              }}
              data-pressed={pressed === i}
              onPointerDown={() => play(i)}
              onClick={(e) => e.detail === 0 && play(i)}
            >
              <span className={s.unseen}>
                Play the pad behind {NOTES[i]?.ohms}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className={s.viewKey}
          aria-pressed={drawing}
          onClick={() => setDrawing(!drawing)}
        >
          {drawing ? "Show the parts" : "Show the drawing"}
        </button>
      </div>
      <Caption n={4}>
        An organ out of two transistors. Press the gold pads, and they play. In
        the game the note comes from the circuit itself: change a resistor and
        it&apos;s out of tune.
      </Caption>
    </figure>
  );
};

export default Organ;
