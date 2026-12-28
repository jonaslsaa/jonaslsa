import type { CSSProperties, FC } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Caption, Picture } from "./figures";
import type { PictureName } from "./pictures";
import PriceSheet from "./PriceSheet";
import s from "./sand.module.css";

// The cards in the game's own picture: where each hangs, in shares of it, and what the job is about.
const JOBS = [
  {
    at: [21.66, 17.39, 10.66, 26.67],
    title: "Blink one lamp",
    from: "Ruth",
    pays: 15,
    text: "Ruth needs a crossing light for a model railway. Two transistors and a handful of parts will do it, so it's a good job to start with.",
  },
  {
    at: [35.19, 13.94, 12.44, 28.22],
    title: "Add two numbers",
    from: "Prof. Adeyemi",
    pays: 40,
    text: "A calculator made of nothing but NAND gates. One bit takes nine of them. Get that right, turn it into a part, and use it four times.",
  },
  {
    at: [51.28, 18.0, 13.09, 28.89],
    title: "Pump keeps dying",
    from: "Marsh Farm",
    pays: 60,
    text: "Every time the pump switches off, its motor sends a jolt back and kills the transistor. One diode fixes it, if you put it in the right place.",
  },
  {
    at: [68.41, 17.72, 13.88, 30.06],
    title: "Rocket club",
    from: "Tomas",
    pays: 220,
    text: "The club wants to know how high its rocket gets. That takes a height sensor, a transmitter and a battery, all together about as light as an egg.",
  },
  {
    at: [26.84, 47.33, 11.22, 25.06],
    title: "Darkroom timer",
    from: "Ines",
    pays: 75,
    text: "A clock for developing photos. The digits have to be red, because other light ruins the paper. And it's used in the dark, so make the buttons big.",
  },
  {
    at: [43.91, 49.0, 12.62, 28.33],
    title: "A computer for a lathe",
    written: "Brain for a lathe",
    from: "Kowalski Tool",
    pays: 400,
    text: "A lathe is a machine that shapes metal, and this workshop wants a small computer to run theirs. It has to keep going when the power dips. Other workshops will want one too, so this job can turn into a business.",
  },
] as const;
// The flat drawings of the cards are numbered in the order they were made.
const DRAWING = [0, 1, 2, 5, 3, 4];

const Corkboard: FC = () => {
  const [picked, setPicked] = useState<number | null>(null);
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
      <div className={s.cork} data-picked={picked !== null}>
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
                aria-pressed={picked === i}
                onPointerEnter={() => {
                  new Image().src = `/sand-to-orbit/pic/job-${DRAWING[i]}-512.avif`;
                }}
                onClick={() => (picked === i ? putBack() : setPicked(i))}
              >
                <Picture
                  name={`pin-${i}` as PictureName}
                  sizes="(min-width: 900px) 14vw, 30vw"
                  alt={`${"written" in j ? j.written : j.title}. Pays $${
                    j.pays
                  }.`}
                />
              </button>
            ))}
          </div>
        </div>
        {job && picked !== null && (
          <div className={s.job}>
            <div ref={sheet} className={s.jobCard}>
              <Picture
                key={picked}
                name={`job-${DRAWING[picked]}` as PictureName}
                sizes="(min-width: 900px) 27rem, 60vw"
                eager
                alt={`The card "${
                  "written" in job ? job.written : job.title
                }", written by hand and signed ${job.from}. It pays $${job.pays}.`}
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
      <Caption n={32}>
        Six jobs to begin with. Pick one up and read it.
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
    "Motion sensors, light batteries and tiny motors. Your first product could be a drone.",
  ],
];

const Campaign: FC = () => (
  <section id="campaign" className={s.plan} aria-labelledby="campaign-title">
    <header>
      <h3 id="campaign-title">Run your own electronics company</h3>
      <p>
        The campaign. You have a garage, a workbench and a corkboard full of
        jobs. Build what people ask for and get paid. Then take the best thing
        you&apos;ve made and sell a thousand of them.
      </p>
    </header>
    <Corkboard />
    <PriceSheet />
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
      <Caption n={34}>
        Pick the year you start in. It decides which parts you can buy. The rest
        you make yourself.
      </Caption>
    </figure>
    <div className={s.planNotes}>
      <div>
        <h4>make it or buy it</h4>
        <p>
          A ready-made module saves you a lot of work. It also costs more, and
          it never fits the job exactly.
        </p>
      </div>
      <div>
        <h4>test before you order</h4>
        <p>
          Having your own chip made costs a fee, and every new version costs it
          again. A mistake you find on the table is free.
        </p>
      </div>
      <div>
        <h4>or just build</h4>
        <p>
          Not in the mood for customers? The open workshop has every part in the
          cabinet, and nothing in it costs money.
        </p>
      </div>
    </div>
  </section>
);

export default Campaign;
