import type { FC, FormEvent, KeyboardEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { Caption, Picture } from "./figures";
import { useFrames, useOnScreen, useReducedMotion } from "./hooks";
import { free, take, useDemo } from "./demo";
import s from "./sand.module.css";

/* ---- radio ---- */

const MORSE = Object.fromEntries(
  ".- A|-... B|-.-. C|-.. D|. E|..-. F|--. G|.... H|.. I|.--- J|-.- K|.-.. L|-- M|-. N|--- O|.--. P|--.- Q|.-. R|... S|- T|..- U|...- V|.-- W|-..- X|-.-- Y|--.. Z"
    .split("|")
    .map((x) => x.split(" ") as [string, string])
);
MORSE["...---..."] = "SOS"; // the one call that is sent without gaps
const LONG = 0.19; // seconds; anything longer is a dash
const PAUSE = 0.55; // seconds of silence that end a letter
const SPEED = 62; // how fast the paper runs, steps a second
// Somebody else is on the air until you press the key: "CQ" means "hello, anyone?"
const CALL = "-.-. --.-  ".split("");
const CALLS = 2; // then they give up and listen

const Radio: FC = () => {
  const calm = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [down, setDown] = useState(false);
  const [heard, setHeard] = useState("");
  const [yours, setYours] = useState(false);
  const audio = useRef<{ ctx: AudioContext; level: GainNode } | null>(null);
  const key = useRef({
    now: 0,
    on: false,
    since: 0,
    signs: "",
    trace: [] as number[],
    level: 0,
    call: 0,
    next: 0.6,
  });
  useEffect(() => () => void audio.current?.ctx.close(), []);

  const turn = (on: boolean) => {
    const k = key.current;
    if (k.on === on) return;
    if (!on) k.signs += k.now - k.since < LONG ? "." : "-";
    k.on = on;
    k.since = k.now;
    setDown(on);
  };
  const press = (on: boolean) => {
    if (on && !yours) {
      setYours(true);
      setHeard("");
      Object.assign(key.current, { signs: "", on: false });
    }
    if (on && !audio.current) {
      const ctx = new AudioContext();
      const tone = ctx.createOscillator();
      const level = ctx.createGain();
      tone.frequency.value = 700;
      level.gain.value = 0;
      tone.connect(level).connect(ctx.destination);
      tone.start();
      audio.current = { ctx, level };
    }
    const a = audio.current;
    void a?.ctx.resume();
    a?.level.gain.setTargetAtTime(on ? 0.07 : 0, a.ctx.currentTime, 0.004);
    turn(on);
  };

  useFrames(visible && (!calm || yours), (dt) => {
    const k = key.current;
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    k.now += dt;
    // A new call waits until nothing else on the page is showing itself.
    const fresh = k.call % (CALL.length * 2) === 0;
    if (!yours && k.now > k.next && fresh && !free()) k.next = k.now + 1.5;
    if (!yours && k.now > k.next && k.call < CALL.length * 2 * CALLS) {
      if (fresh) take(4600);
      const sign = CALL[Math.floor(k.call / 2) % CALL.length] ?? " ";
      const start = k.call % 2 === 0;
      if (sign === " ") {
        k.call += 2;
        // After a whole call they listen for a while.
        k.next = k.now + (k.call % (CALL.length * 2) === 0 ? 5 : 0.45);
      } else {
        turn(start);
        k.next = k.now + (start ? (sign === "." ? 0.12 : 0.34) : 0.13);
        k.call++;
      }
    }
    if (!k.on && k.signs && k.now - k.since > PAUSE) {
      const letter = MORSE[k.signs] ?? "?";
      k.signs = "";
      setHeard((h) => (h + letter).slice(-14));
    }
    const wide = Math.round(c.clientWidth * Math.min(2, devicePixelRatio));
    const high = Math.round(c.clientHeight * Math.min(2, devicePixelRatio));
    if (c.width !== wide || c.height !== high) {
      c.width = wide;
      c.height = high;
    }
    const step = 2 * Math.min(2, devicePixelRatio);
    for (
      let i = Math.floor(k.now * SPEED) - Math.floor((k.now - dt) * SPEED);
      i > 0;
      i--
    ) {
      k.level += ((k.on ? 1 : 0) - k.level) * 0.55;
      k.trace.push(k.level);
    }
    const fits = Math.ceil(wide / step);
    if (k.trace.length > fits) k.trace.splice(0, k.trace.length - fits);
    g.clearRect(0, 0, wide, high);
    g.strokeStyle = "#63f597";
    g.lineWidth = step * 0.55;
    g.beginPath();
    const left = wide - k.trace.length * step;
    k.trace.forEach((v, i) => {
      const x = left + i * step;
      const h = Math.max(step * 0.3, v * high * 0.36);
      g.moveTo(x, high / 2 - h);
      g.lineTo(x, high / 2 + h);
    });
    g.stroke();
  });

  const byKey = (on: boolean) => (e: KeyboardEvent) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (!e.repeat) press(on);
  };
  return (
    <figure className={s.plate}>
      <div ref={ref} className={s.gadget} data-heard={down}>
        <Picture
          name="radio"
          sizes="(min-width: 900px) 30vw, 100vw"
          alt="A wooden radio on a shelf in the workshop, its dial lit"
        />
        <span className={s.dial} aria-hidden />
        <div className={s.strip}>
          <canvas ref={canvas} aria-hidden />
          <p>
            <span>{yours ? "You" : calm ? "" : "Someone"}</span>
            <output>{heard || " "}</output>
          </p>
        </div>
        <button
          type="button"
          className={s.key}
          aria-pressed={down && yours}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            press(true);
          }}
          onPointerUp={() => press(false)}
          onPointerCancel={() => press(false)}
          onKeyDown={byKey(true)}
          onKeyUp={byKey(false)}
          onBlur={() => yours && press(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          Hold to send
        </button>
      </div>
      <Caption n="36 a">
        Short is a dot, long is a dash. Three short, three long, three short
        spells SOS.
      </Caption>
      <h4>Radio</h4>
      <p>
        Build a transmitter from a coil, a capacitor and a transistor, and hear
        it on the radio across the room. First dots and dashes, then your voice.
      </p>
    </figure>
  );
};

/* ---- your own operating system ---- */

const ANSWERS: Record<string, string[]> = {
  help: ["Try files, read notes,", "run ball or time."],
  files: [
    "ball      412 bytes",
    "hello      58 bytes",
    "notes     131 bytes",
    "shell   3,904 bytes",
  ],
  "read notes": [
    "Keyboard works.",
    "Disk works, mostly.",
    "Next: two programs",
    "at the same time.",
  ],
  "run ball": ["Two programs at once?", "Not yet. See notes."],
  "run hello": ["Hello!"],
  time: ["No clock on this board", "yet. Solder one on."],
};
const CHOICES = ["files", "read notes", "run ball"];

const System: FC = () => {
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const [lines, setLines] = useState<string[]>([
    "64 KB memory, all fine",
    "1 disk, 4 files",
    "Ready.",
  ]);
  const [typed, setTyped] = useState("");

  const run = (text: string) => {
    const word = text.trim().toLowerCase();
    const answer = word
      ? ANSWERS[word] ?? [`I don't know "${word.slice(0, 14)}".`, "Try help."]
      : [];
    setLines((l) => [...l, `> ${text.slice(0, 22)}`, ...answer].slice(-9));
    setTyped("");
  };
  // The first command types itself.
  const hands = useDemo(visible, [
    ...Array.from("files", (_, n): [number, () => void] => [
      n * 150,
      () => setTyped("files".slice(0, n + 1)),
    ]),
    [1050, () => run("files")],
  ]);

  return (
    <figure className={s.plate}>
      <div ref={ref} className={`${s.gadget} ${s.system}`}>
        <div className={s.systemLines} role="log">
          {lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              hands();
              run(typed);
            }}
          >
            <label>
              <span aria-hidden>&gt;</span>
              <span className={s.unseen}>Type a command</span>
              <input
                value={typed}
                onChange={(e) => {
                  hands();
                  setTyped(e.target.value);
                }}
                maxLength={22}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
              />
            </label>
          </form>
        </div>
        <div className={s.systemKeys}>
          {CHOICES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                hands();
                run(c);
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <Caption n="36 b">
        How it could look. Type something, it answers a few words.
      </Caption>
      <h4>Your own operating system</h4>
      <p>
        Your processor gets a keyboard, a text screen and a disk. You start by
        setting bytes with switches, and end up writing its programs on the
        machine itself.
      </p>
    </figure>
  );
};

/* ---- mystery devices ---- */

const POSTS = [
  [70, 78],
  [230, 78],
  [70, 178],
  [230, 178],
] as const;
/** What the meter shows with red on `a` and black on `b`. */
const measure = (a: number, b: number) => {
  const pair = [a, b].sort().join("");
  if (pair === "01") return "1.00 kΩ";
  if (a === 2 && b === 3) return "0.62 V";
  return "Open";
};

const Mystery: FC = () => {
  const [tips, setTips] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const hands = useDemo(visible, [
    [0, () => setTips([0])],
    [900, () => setTips([0, 1])],
    [3600, () => setTips([])],
  ]);
  const [red, black] = tips;
  const both = red !== undefined && black !== undefined;
  const touch = (i: number) => {
    hands();
    setTips((t) => (t.length === 1 && t[0] !== i ? [...t, i] : [i]));
  };
  const lead = (i: number | undefined, x: number) => {
    const post = i === undefined ? undefined : POSTS[i];
    if (!post) return "";
    return `M${post[0]} ${post[1]}C${post[0]} ${
      post[1] + 70
    } ${x} 200 ${x} 262`;
  };
  return (
    <figure id="mystery" className={s.plate}>
      <div ref={ref} className={`${s.gadget} ${s.mystery}`}>
        <svg viewBox="0 0 300 300" aria-hidden>
          <rect
            x="30"
            y="38"
            width="240"
            height="180"
            className={s.boxInside}
          />
          <g className={s.boxParts} data-open={open}>
            <path d="M70 78H108l5 -9 9 18 9 -18 9 18 9 -18 9 18 9 -18 5 9H230" />
            <path d="M70 178H136M166 178H230M136 163V193L166 178ZM166 163V193" />
            <text x="150" y="112" textAnchor="middle">
              1 kΩ
            </text>
            <text x="150" y="152" textAnchor="middle">
              Diode
            </text>
          </g>
          <g className={s.boxLid} data-open={open}>
            <rect x="30" y="38" width="240" height="180" />
            <text x="150" y="146" textAnchor="middle">
              ?
            </text>
          </g>
          {[
            [40, 48],
            [260, 48],
            [40, 208],
            [260, 208],
          ].map(([x = 0, y = 0]) => (
            <g key={`${x}${y}`} className={s.screw}>
              <circle cx={x} cy={y} r="4.5" />
              <path d={`M${x - 3} ${y - 2}l6 4`} />
            </g>
          ))}
          <path d={lead(black, 172)} className={s.leadBlack} />
          <path d={lead(red, 128)} className={s.leadRed} />
        </svg>
        {POSTS.map(([x, y], i) => (
          <button
            key={i}
            type="button"
            className={s.post}
            style={{ left: `${x / 3}%`, top: `${y / 3}%` }}
            data-tip={red === i ? "red" : black === i ? "black" : undefined}
            onClick={() => touch(i)}
          >
            <span className={s.unseen}>Post </span>
            {i + 1}
          </button>
        ))}
        <p className={s.reading} aria-live="polite">
          {both
            ? measure(red, black)
            : red === undefined
            ? "Touch two posts"
            : "And another one"}
        </p>
        <button
          type="button"
          className={s.lidKey}
          aria-pressed={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Close it" : "Open it"}
        </button>
      </div>
      <Caption n="36 c">
        There are two parts inside. Try each pair both ways round before you
        look.
      </Caption>
      <h4>Mystery devices</h4>
      <p>
        Somebody leaves a box on your bench, without a name and without a
        drawing. Measure it, open it, and find out what it does.
      </p>
    </figure>
  );
};

const SoonThree: FC = () => (
  <div className={s.three}>
    <Radio />
    <System />
    <Mystery />
  </div>
);

export default SoonThree;
