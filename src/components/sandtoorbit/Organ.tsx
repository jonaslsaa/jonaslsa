import type { FC } from "react";
import { useEffect, useRef, useState } from "react";
import { useOnScreen } from "./hooks";
import { Caption, Picture } from "./figures";
import { useDemo } from "./demo";
import s from "./sand.module.css";

// The eight resistors in the picture, and where their gold pads lie in it, in shares of its width.
const PADS = [
  { ohms: "47.5 kΩ", at: 15.7, note: 207.7 },
  { ohms: "38.5 kΩ", at: 23.9, note: 233.1 },
  { ohms: "31.4 kΩ", at: 32.1, note: 261.6 },
  { ohms: "28.4 kΩ", at: 40.4, note: 277.2 },
  { ohms: "18.7 kΩ", at: 48.7, note: 311.1 },
  { ohms: "11.7 kΩ", at: 57.0, note: 349.2 },
  { ohms: "5.78 kΩ", at: 65.3, note: 392.0 },
  { ohms: "3.25 kΩ", at: 73.5, note: 415.3 },
];

/** Two transistors taking turns make a square wave with rounded shoulders, and a small speaker keeps the lows out. */
const Organ: FC = () => {
  const audio = useRef<AudioContext | null>(null);
  const [pressed, setPressed] = useState<number | null>(null);
  const [drawing, setDrawing] = useState(false);
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const hands = useDemo(visible, [
    ...PADS.map((_, i): [number, () => void] => [i * 170, () => setPressed(i)]),
    [PADS.length * 170, () => setPressed(null)],
  ]);
  useEffect(() => () => void audio.current?.close(), []);

  const play = (i: number) => {
    hands();
    const pad = PADS[i];
    if (!pad) return;
    const ctx = (audio.current ??= new AudioContext());
    void ctx.resume();
    const now = ctx.currentTime;
    const tone = ctx.createOscillator();
    const cone = ctx.createBiquadFilter();
    const paper = ctx.createBiquadFilter();
    const level = ctx.createGain();
    tone.type = "square";
    tone.frequency.value = pad.note;
    cone.type = "highpass";
    cone.frequency.value = 260;
    paper.type = "lowpass";
    paper.frequency.value = 2600;
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(0.09, now + 0.006);
    level.gain.setValueAtTime(0.09, now + 0.34);
    level.gain.linearRampToValueAtTime(0, now + 0.38);
    tone.connect(cone).connect(paper).connect(level).connect(ctx.destination);
    tone.start(now);
    tone.stop(now + 0.4);
    setPressed(i);
    setTimeout(() => setPressed((p) => (p === i ? null : p)), 380);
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
          {PADS.map((pad, i) => (
            <button
              key={pad.ohms}
              type="button"
              className={s.pad}
              style={{
                left: `${pad.at}%`,
                transform: `translateX(-50%) skewX(${(
                  (pad.at - 53) *
                  0.2
                ).toFixed(1)}deg)`,
              }}
              data-pressed={pressed === i}
              onPointerDown={() => play(i)}
              onClick={(e) => e.detail === 0 && play(i)}
            >
              <span className={s.unseen}>Play the pad behind {pad.ohms}</span>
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
