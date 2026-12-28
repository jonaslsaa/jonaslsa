import type { FC, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Caption, Picture } from "./figures";
import { useFrames, useOnScreen, useReducedMotion } from "./hooks";
import s from "./sand.module.css";

const K: FC<{ children: ReactNode }> = ({ children }) => (
  <i className={s.amber}>{children}</i>
);
const LETTERS = 153; // of the program, for the typing

const read = (text: string) =>
  /^\d{1,5}$/.test(text.trim()) && Number(text) > 0 ? Number(text) : null;

/** The game's editor with a small program in it, and the LED it blinks. */
const Blink: FC = () => {
  const calm = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const [on, setOn] = useState("500");
  const [off, setOff] = useState("500");
  const [typed, setTyped] = useState(0);
  const [high, setHigh] = useState(true);
  const running = useRef({ on: 500, off: 500 });
  const passed = useRef(0);

  const a = read(on);
  const b = read(off);
  const wrong = a === null || b === null;
  const done = typed >= LETTERS || calm;

  useEffect(() => {
    if (a !== null && b !== null) running.current = { on: a, off: b };
  }, [a, b]);

  useFrames(visible, (dt) => {
    if (!done) {
      setTyped((n) => Math.min(LETTERS, n + Math.ceil(dt * 95)));
      return;
    }
    const { on: up, off: down } = running.current;
    const period = up + down;
    passed.current = (passed.current + dt * 1000) % period;
    // Faster than the eye: the lamp is simply dimmer, as it would be on the table.
    setHigh(period < 50 ? true : passed.current < up);
  });

  const fast = !wrong && a + b < 50;
  const lit = done ? (high ? (fast ? a / (a + b) : 1) : 0) : 0;

  const field = (value: string, change: (v: string) => void, name: string) => (
    <input
      className={s.number}
      value={value}
      inputMode="numeric"
      maxLength={5}
      size={Math.max(1, value.length)}
      style={{ width: `${Math.max(1, value.length) + 1}ch` }}
      aria-label={name}
      aria-invalid={read(value) === null}
      onFocus={(e) => e.target.select()}
      onChange={(e) => change(e.target.value)}
      onKeyDown={(e) => {
        const by = e.key === "ArrowUp" ? 50 : e.key === "ArrowDown" ? -50 : 0;
        const now = read(value);
        if (!by || now === null) return;
        e.preventDefault();
        change(String(Math.min(9999, Math.max(1, now + by))));
      }}
    />
  );

  // `from` is how many letters come before the line, for the typing.
  const rows: {
    length: number;
    from: number;
    content: ReactNode;
    mark?: boolean;
  }[] = [
    {
      length: 21,
      from: 0,
      content: (
        <>
          const int lamp = <K>pb2</K>;
        </>
      ),
    },
    { length: 0, from: 21, content: <>&nbsp;</> },
    { length: 14, from: 21, content: <>void setup() {"{"}</> },
    {
      length: 24,
      from: 35,
      content: (
        <>
          {"  "}pinMode(lamp, <K>OUTPUT</K>);
        </>
      ),
    },
    { length: 1, from: 59, content: <>{"}"}</> },
    { length: 0, from: 60, content: <>&nbsp;</> },
    { length: 13, from: 60, content: <>void loop() {"{"}</> },
    {
      length: 27,
      from: 73,
      content: (
        <>
          {"  "}digitalWrite(lamp, <K>HIGH</K>);
        </>
      ),
    },
    {
      length: 13,
      from: 100,
      content: (
        <>
          {"  "}delay({field(on, setOn, "Milliseconds the lamp is on")});
        </>
      ),
      mark: a === null,
    },
    {
      length: 26,
      from: 113,
      content: (
        <>
          {"  "}digitalWrite(lamp, <K>LOW</K>);
        </>
      ),
    },
    {
      length: 13,
      from: 139,
      content: (
        <>
          {"  "}delay({field(off, setOff, "Milliseconds the lamp is off")});
        </>
      ),
      mark: b === null,
    },
    { length: 1, from: 152, content: <>{"}"}</> },
  ];

  return (
    <figure className={`${s.plate} ${s.blink}`}>
      <div ref={ref} className={s.tube}>
        <div className={s.tabs} aria-hidden>
          <span>1 Search</span>
          <span>2 MCU-RV32-D</span>
          <span data-on>3 U1 Moth M8</span>
        </div>
        <ol className={s.code}>
          {rows.map(({ length, from, content, mark }, i) => {
            const share = done
              ? 1
              : Math.min(1, Math.max(0, (typed - from) / Math.max(1, length)));
            return (
              <li key={i} data-wrong={mark}>
                <span
                  style={
                    share < 1
                      ? { clipPath: `inset(0 ${(1 - share) * 100}% 0 0)` }
                      : undefined
                  }
                >
                  {content}
                </span>
                {!done && share > 0 && share < 1 && <b className={s.cursor} />}
              </li>
            );
          })}
        </ol>
        <div className={s.side}>
          <p>
            <strong>U1 Moth M8</strong>
            <br />
            {wrong
              ? "Still runs your last version."
              : done
              ? "Runs this program."
              : "It has no program yet."}
            <br />
            632 of 8192 bytes
          </p>
          <p>
            <K>pb2</K> lamp{" "}
            <span className={s.right}>
              {high && done ? "high 4.91 V" : "low  0.00 V"}
            </span>
          </p>
          <div className={s.lamp}>
            <Picture
              name="led-off"
              sizes="270px"
              alt="A red LED on the table, wired to the chip"
            />
            <span style={{ opacity: lit }}>
              <Picture name="led-on" sizes="270px" alt="" />
            </span>
          </div>
        </div>
        <p className={s.status} data-wrong={wrong} aria-live="polite">
          {wrong
            ? "There's a mistake in it: delay needs a number. The chip keeps its last program."
            : "Change a number in delay( ). It's in the chip at once."}
        </p>
      </div>
      <Caption n={23}>
        The editor on the bench computer, with a program you can change.
      </Caption>
    </figure>
  );
};

export default Blink;
