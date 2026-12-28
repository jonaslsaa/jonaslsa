import type { CSSProperties, FC } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Caption, Picture } from "./figures";
import type { PictureName } from "./pictures";
import { useDemo } from "./demo";
import { useOnScreen } from "./hooks";
import s from "./sand.module.css";
import Town from "./Town";

// The cards in the game's own picture: where each hangs, in shares of it, and what the job is about.
const JOBS = [
  {
    at: [21.66, 17.39, 10.66, 26.67],
    title: "Blink one lamp",
    from: "Ruth",
    limit: "Budget $15",
    text: "Ruth needs a crossing light for a model railway. Two transistors and a handful of parts will do it, so it's a good job to start with. The parts can cost $15.",
  },
  {
    at: [35.19, 13.94, 12.44, 28.22],
    title: "Add two numbers",
    from: "Prof. Adeyemi",
    limit: "Budget $40",
    text: "The school has $40 for a calculator made of nothing but NAND gates. One bit takes nine of them. Get that right, turn it into a part, and use it four times.",
  },
  {
    at: [51.28, 18.0, 13.09, 28.89],
    title: "Pump keeps dying",
    from: "Marsh Farm",
    limit: "Budget $60",
    text: "Every time the pump switches off, its motor sends a jolt back and kills the transistor. One diode fixes it, if you put it in the right place.",
  },
  {
    at: [68.41, 17.72, 13.88, 30.06],
    title: "Rocket club",
    from: "Tomas",
    limit: "At most 60 grams",
    text: "The club wants to know how high its rocket gets. That takes a height sensor, a transmitter and a battery, and all of it together can weigh 60 grams. That's about as much as an egg.",
  },
  {
    at: [26.84, 47.33, 11.22, 25.06],
    title: "Darkroom timer",
    from: "Ines",
    limit: "No limit",
    text: "A clock for developing photos. The digits have to be red, because other light ruins the paper. And it's used in the dark, so make the buttons big. This job has no limit, so use any parts you like.",
  },
  {
    at: [43.91, 49.0, 12.62, 28.33],
    title: "A computer for a lathe",
    from: "Kowalski Tool",
    limit: "Budget $400",
    text: "A lathe is a machine that shapes metal, and this workshop wants a small computer to run theirs. There's $400 for it, and it has to keep going when the power dips.",
  },
] as const;
// The flat drawings of the cards are numbered in the order they were made.
const DRAWING = [0, 1, 2, 5, 3, 4];

const Corkboard: FC = () => {
  const [picked, setPicked] = useState<number | null>(null);
  const [lifted, setLifted] = useState(false);
  const [used, setUsed] = useState(false);
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const hands = useDemo(visible, [
    [0, () => setLifted(true)],
    [900, () => setLifted(false)],
  ]);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const sheet = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const flight = useRef<Animation | null>(null);

  /** The big card's way from or to its place on the board. */
  const fly = (i: number, home: boolean) => {
    const from = cards.current[i]?.getBoundingClientRect();
    const to = sheet.current?.getBoundingClientRect();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!from || !to || calm) return null;
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    const small = {
      transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})`,
    };
    const large = { transform: "rotate(-1.6deg)" };
    return sheet.current?.animate(home ? [large, small] : [small, large], {
      duration: home ? 260 : 460,
      easing: home
        ? "cubic-bezier(0.5, 0, 0.8, 0.4)"
        : "cubic-bezier(0.16, 0.9, 0.24, 1)",
      fill: home ? "forwards" : "none",
    });
  };

  useLayoutEffect(() => {
    if (picked === null) return;
    flight.current?.cancel();
    flight.current = fly(picked, false) ?? null;
    back.current?.focus({ preventScroll: true });
  }, [picked]);

  const putBack = () => {
    if (picked === null) return;
    const card = cards.current[picked];
    const done = () => {
      setPicked(null);
      card?.focus({ preventScroll: true });
    };
    const way = fly(picked, true);
    if (!way) return done();
    flight.current = way;
    way.onfinish = done;
  };
  const leave = useRef(putBack);
  useEffect(() => {
    leave.current = putBack;
  });
  useEffect(() => {
    if (picked === null) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && leave.current();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [picked]);

  const job = picked === null ? null : JOBS[picked];
  return (
    <figure className={`${s.plate} ${s.bleed}`}>
      <div ref={ref} className={s.cork} data-picked={picked !== null}>
        <div className={s.corkRow}>
          <div className={s.corkScene}>
            <Picture
              name="cork"
              alt="A corkboard under a bench lamp, with a photo of the moon, a shopping list and six jobs on it"
            />
            {JOBS.map(({ at: [left, top, width, height], ...j }, i) => (
              <button
                key={j.title}
                ref={(e) => {
                  cards.current[i] = e;
                }}
                type="button"
                className={s.pinned}
                style={
                  {
                    left: `${left}%`,
                    top: `${top}%`,
                    width: `${width}%`,
                    height: `${height}%`,
                  } as CSSProperties
                }
                data-away={picked === i}
                data-lifted={lifted && i === 0}
                aria-pressed={picked === i}
                onPointerEnter={() => {
                  new Image().src = `/sand-to-orbit/pic/job-${DRAWING[i]}-512.avif`;
                }}
                onClick={() => {
                  hands();
                  setUsed(true);
                  if (picked === i) putBack();
                  else setPicked(i);
                }}
              >
                <Picture
                  name={`pin-${i}` as PictureName}
                  sizes="(min-width: 900px) 14vw, 30vw"
                  alt={`${j.title}. ${j.limit}.`}
                />
              </button>
            ))}
          </div>
        </div>
        {!used && (
          <span className={s.hint} aria-hidden>
            Pick a card up
          </span>
        )}
        {job && picked !== null && (
          <div className={s.job}>
            <div ref={sheet} className={s.jobCard}>
              <Picture
                key={picked}
                name={`job-${DRAWING[picked]}` as PictureName}
                sizes="(min-width: 900px) 27rem, 60vw"
                eager
                alt={`The card "${job.title}", written by hand and signed ${job.from}. ${job.limit}.`}
              />
            </div>
            <div className={s.jobText} aria-live="polite">
              <h4>{job.title}</h4>
              <p>{job.text}</p>
              <button ref={back} type="button" onClick={putBack}>
                Put it back
              </button>
            </div>
          </div>
        )}
      </div>
      <Caption n={33}>
        Six jobs to begin with. In red is what holds you back: some money, some
        weight, or nothing at all.
      </Caption>
    </figure>
  );
};

const YEARS: [number, PictureName, string, string][] = [
  [
    1976,
    "p-dip14_open",
    "A ceramic chip with its gold lid open",
    "Transistors, simple logic and very little memory. You build nearly everything yourself.",
  ],
  [
    1984,
    "p-dip28",
    "A black memory chip with 28 legs",
    "Faster logic, and memory big enough for a real program.",
  ],
  [
    1998,
    "p-qfp64",
    "A square controller chip with legs on all four sides",
    "A whole small computer in one chip. It has bugs, and it comes with a list of them.",
  ],
  [
    2012,
    "p-imu",
    "A small green board with a motion sensor",
    "Motion sensors, light batteries and tiny motors. A drone you build yourself can fly.",
  ],
];

const OWN = [
  ["a computer", "Your own processor, with memory and a program."],
  ["a console", "Add a screen and buttons, and write a game for it."],
  ["a robot", "Your board gets motors, and your program drives them."],
  [
    "a satellite",
    "At the end it passes over the town and talks to what you built down there.",
  ],
] as const;

const Campaign: FC = () => (
  <section id="campaign" className={s.plan} aria-labelledby="campaign-title">
    <header>
      <h3 id="campaign-title">A town that runs on what you build</h3>
      <p>
        The campaign. Your workshop is in a small town, and people come to you
        with jobs. They say what they need, and how you do it is up to you. What
        you build stays in the town, and people live with it.
      </p>
    </header>
    <Corkboard />
    <Town />
    <div className={s.ownThing}>
      <h4>And one big project of your own</h4>
      <ol>
        {OWN.map(([title, text]) => (
          <li key={title}>
            <strong>{title}</strong>
            <p>
              {text}
              {title === "a satellite" && (
                <>
                  {" "}
                  <a href="#orbit">See it up there</a>
                </>
              )}
            </p>
          </li>
        ))}
      </ol>
    </div>
    <figure className={`${s.plate} ${s.years}`}>
      <ol>
        {YEARS.map(([year, name, alt, text]) => (
          <li key={year}>
            <Picture
              name={name}
              sizes="(min-width: 900px) 24vw, 50vw"
              alt={alt}
            />
            <strong>{year}</strong>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <Caption n={35}>
        In the game you pick the year you start in, and it decides which parts
        there are. The rest you make yourself.
      </Caption>
    </figure>
    <div className={s.planNotes}>
      <div>
        <h4>make it or buy it</h4>
        <p>
          A ready-made module saves you a lot of work. It also takes more out of
          the budget, and it never fits the job exactly.
        </p>
      </div>
      <div>
        <h4>strange devices</h4>
        <p>
          Now and then somebody brings in a device without any papers. Work out
          its trick, and you can use it in your own designs.{" "}
          <a href="#mystery">Try one</a>
        </p>
      </div>
      <div>
        <h4>or just build</h4>
        <p>
          No jobs today? In the open workshop there&apos;s no year and no
          budget, and every part is in the cabinet.
        </p>
      </div>
    </div>
  </section>
);

export default Campaign;
