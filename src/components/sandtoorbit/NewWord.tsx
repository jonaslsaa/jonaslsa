import type { FC } from "react";
import { useEffect, useState } from "react";
import { Caption } from "./figures";
import { useOnScreen } from "./hooks";
import { useDemo } from "./demo";
import Silicon from "./Silicon";
import s from "./sand.module.css";

// A small processor with four registers. The program on the page is the one it really runs,
// so the steps and the results below are counted, not written down.
type Op = "jge" | "jle" | "copy" | "add" | "set" | "ret" | "smaller" | "keep";
type Line = {
  op: Op;
  args: (string | number)[];
  label?: string;
  says: string;
  from: number; // the line of C it comes from
};

const C = [
  "int needle(int a, int b) {",
  "  int level = a;",
  "  if (b < a) level = b;",
  "  level = level - 20;",
  "  if (level < 0) level = 0;",
  "  if (level > 100) level = 100;",
  "  return level;",
  "}",
];
/** The same thing as the C above, to check the processor against. */
const needle = (a: number, b: number) => {
  let level = a;
  if (b < a) level = b;
  level = level - 20;
  if (level < 0) level = 0;
  if (level > 100) level = 100;
  return level;
};

const line = (
  from: number,
  label: string | undefined,
  op: Op,
  args: (string | number)[],
  says: string
): Line => ({ from, label, op, args, says });

// a arrives in r1 and b in r2, and the answer leaves in r1.
const SMALLER = {
  plain: [
    line(
      2,
      undefined,
      "jge",
      ["r2", "r1", "one"],
      "b isn't smaller? Go to one"
    ),
    line(2, undefined, "copy", ["r1", "r2"], "otherwise take b"),
  ],
  own: [
    line(2, undefined, "smaller", ["r1", "r1", "r2"], "take the smaller one"),
  ],
};
const TAKE = line(3, "one", "add", ["r1", "r1", -20], "take 20 off");
const KEEP = {
  plain: [
    line(4, undefined, "jge", ["r1", 0, "two"], "not below 0? Go to two"),
    line(4, undefined, "set", ["r1", 0], "otherwise make it 0"),
    line(5, "two", "jle", ["r1", 100, "three"], "not over 100? Go to three"),
    line(5, undefined, "set", ["r1", 100], "otherwise make it 100"),
  ],
  own: [line(4, undefined, "keep", ["r1", "r1", 100], "keep it in 0 to 100")],
};
const BACK = line(6, "three", "ret", [], "done, r1 is the answer");

const compile = (smaller: boolean, keep: boolean) => {
  const all = [
    ...(smaller ? SMALLER.own : SMALLER.plain),
    TAKE,
    ...(keep ? KEEP.own : KEEP.plain),
    BACK,
  ];
  // Only places that something jumps to need a name.
  const goals = new Set(all.flatMap((l) => l.args));
  return all.map((l) =>
    l.label && !goals.has(l.label) ? { ...l, label: undefined } : l
  );
};

/** Runs the program and says which lines it went through. */
const run = (program: Line[], a: number, b: number) => {
  const r: Record<string, number> = { r1: a, r2: b };
  const value = (x: string | number | undefined) =>
    typeof x === "number" ? x : r[x ?? ""] ?? 0;
  const went: Line[] = [];
  for (let at = 0; at < program.length; ) {
    const now = program[at];
    if (!now) break;
    went.push(now);
    at++;
    const [x, y, z] = now.args;
    const jump = () => {
      at = program.findIndex((l) => l.label === z);
    };
    if (now.op === "ret") break;
    if (now.op === "jge" && value(x) >= value(y)) jump();
    if (now.op === "jle" && value(x) <= value(y)) jump();
    if (now.op === "copy" || now.op === "set") r[String(x)] = value(y);
    if (now.op === "add") r[String(x)] = value(y) + value(z);
    if (now.op === "smaller") r[String(x)] = Math.min(value(y), value(z));
    if (now.op === "keep")
      r[String(x)] = Math.min(Math.max(value(y), 0), value(z));
  }
  return { result: r.r1 ?? 0, went };
};

/** Every pair of readings there is. A sensor gives 0 to 255. */
const check = (program: Line[]) => {
  let same = 0;
  for (let a = 0; a < 256; a++)
    for (let b = 0; b < 256; b++)
      if (run(program, a, b).result === needle(a, b)) same++;
  return same;
};

const [A, B] = [151, 148]; // the readings in the example
const PLAIN = run(compile(false, false), A, B).went.length;
const WORDS = [
  {
    name: "smaller",
    title: "The smaller of two",
    text: "Looks at two numbers and keeps the smaller one.",
  },
  {
    name: "keep",
    title: "Between 0 and a limit",
    text: "Below 0 it gives 0, above the limit it gives the limit.",
  },
];

const NewWord: FC = () => {
  const [words, setWords] = useState([false, false]);
  const [same, setSame] = useState<number | null>(null);
  const { ref: keys, visible } = useOnScreen<HTMLDivElement>();
  const hands = useDemo(visible, [[600, () => setWords([true, false])]]);
  const [smaller = false, keep = false] = words;
  const program = compile(smaller, keep);
  const { result, went } = run(program, A, B);
  const own = (l: Line) => l.op === "smaller" || l.op === "keep";
  const covered = (i: number) =>
    (smaller && i === 2) || (keep && (i === 4 || i === 5));
  const turn = (i: number) => {
    hands();
    setWords(words.map((w, k) => (k === i ? !w : w)));
    setSame(null);
  };
  const changed = smaller || keep;
  // Tried out once the new line has come to rest.
  useEffect(() => {
    if (!changed) return;
    const id = setTimeout(() => setSame(check(compile(smaller, keep))), 500);
    return () => clearTimeout(id);
  }, [changed, smaller, keep]);

  return (
    <section
      id="words"
      className={`${s.plan} ${s.word}`}
      aria-labelledby="words-title"
    >
      <header>
        <h3 id="words-title">Make up your own instructions</h3>
        <p>
          Add one you came up with to your processor, and your old programs
          already use it. The C compiler finds the places where the new one does
          the same job, checks that the result is the same, and puts it in by
          itself.
        </p>
      </header>
      <figure className={`${s.plate} ${s.words}`}>
        <Silicon lit={words} />
        <div ref={keys} className={s.wordKeys}>
          {WORDS.map(({ name, title, text }, i) => (
            <button
              key={name}
              type="button"
              role="switch"
              aria-checked={!!words[i]}
              onClick={() => turn(i)}
            >
              <i aria-hidden />
              <strong>{title}</strong>
              <span>{text}</span>
            </button>
          ))}
        </div>
        <div className={s.wordSheets}>
          <div className={s.wordC}>
            <h4>
              Your program in C <small>steps</small>
            </h4>
            <ol>
              {C.map((text, i) => {
                const steps = went.filter((l) => l.from === i).length;
                return (
                  <li key={i} data-own={covered(i)}>
                    <code>{text}</code>
                    {steps > 0 && (
                      <span>
                        <span className={s.unseen}>{steps} steps</span>
                        {Array.from({ length: steps }, (_, k) => (
                          <i key={k} aria-hidden />
                        ))}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className={s.wordCode}>
            <h4>What your processor gets</h4>
            <ol>
              {program.map((l) => (
                <li
                  key={`${l.from}${l.op}${l.args.join()}`}
                  data-own={own(l)}
                  data-skipped={!went.includes(l)}
                >
                  <code>
                    <b>{l.label ? `${l.label}:` : ""}</b>
                    {`${l.op.padEnd(8)}${l.args.join(", ")}`}
                  </code>
                  <span>{l.says}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className={s.wordSums} aria-live="polite">
          <p>
            <strong>{went.length} steps</strong>
            {went.length < PLAIN
              ? `It took ${PLAIN} without your ${
                  smaller && keep ? "instructions" : "instruction"
                }.`
              : "Switch on an instruction above and look again."}
          </p>
          <p>
            <strong>Needle at {result}</strong>
            {!changed
              ? `That's for sensors reading ${A} and ${B}.`
              : same === null
              ? "Trying every pair of readings there is."
              : same === 65536
              ? `Same as before. All ${same.toLocaleString(
                  "en-US"
                )} pairs of readings agree.`
              : `Only ${same.toLocaleString("en-US")} of 65,536 pairs agree.`}
          </p>
        </div>
        <Caption n={26}>
          At the top is the processor without its lid. An instruction of your
          own gets a place of its own on it. In this example, two sensors
          measure the water in a tank, and the program works out where the
          needle goes. A dim line was skipped this time. The red blocks show
          where the program spends its time, so you can see which instruction is
          worth inventing next.
        </Caption>
      </figure>
    </section>
  );
};

export default NewWord;
