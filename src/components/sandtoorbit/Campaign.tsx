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
    text: "A crossing light for a model railway. Two transistors and a handful of parts will do, and it's a good first evening.",
  },
  {
    at: [35.19, 13.94, 12.44, 28.22],
    title: "Add two numbers",
    from: "Prof. Adeyemi",
    pays: 40,
    text: "One bit takes nine NAND gates. Get that right once, make it a part, and use it four times.",
  },
  {
    at: [51.28, 18.0, 13.09, 28.89],
    title: "Pump keeps dying",
    from: "Marsh Farm",
    pays: 60,
    text: "The motor's coil kicks back when you switch it off, and that kills the transistor. One diode fixes it, if you know where it goes.",
  },
  {
    at: [68.41, 17.72, 13.88, 30.06],
    title: "Rocket club",
    from: "Tomas",
    pays: 220,
    text: "A height sensor, a transmitter and a battery, and all of it together about as light as an egg.",
  },
  {
    at: [26.84, 47.33, 11.22, 25.06],
    title: "Darkroom timer",
    from: "Ines",
    pays: 75,
    text: "The digits have to be red, because any other light ruins the photo paper. And you set it in the dark, so make the buttons big.",
  },
  {
    at: [43.91, 49.0, 12.62, 28.33],
    title: "Brain for a lathe",
    from: "Kowalski Tool",
    pays: 400,
    text: "An 8-bit processor that keeps going when the voltage drops. Once it works, other workshops will want one too. The sheet below shows what that costs.",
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
                  alt={`${j.title}. Pays $${j.pays}.`}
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
                alt={`The card "${job.title}", written by hand and signed ${job.from}. It pays $${job.pays}.`}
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
        Six jobs on the corkboard. Pick one up. None of them expires.
      </Caption>
    </figure>
  );
};

const YEARS: [number, PictureName, string, string][] = [
  [
    1976,
    "p-dip14_open",
    "A ceramic chip with its gold lid open",
    "Transistors, simple logic and very little memory. Nearly everything is up to you.",
  ],
  [
    1984,
    "p-dip28",
    "A black memory chip with 28 legs",
    "Faster logic, and memories that hold a real program.",
  ],
  [
    1998,
    "p-qfp64",
    "A square controller chip with legs on all four sides",
    "A whole controller in one chip, with a printed list of its mistakes.",
  ],
  [
    2012,
    "p-imu",
    "A small green board with a motion sensor",
    "Motion sensors, light batteries and tiny motors. You can start with a drone.",
  ],
];

const Campaign: FC = () => (
  <section id="campaign" className={s.plan} aria-labelledby="campaign-title">
    <header>
      <h3 id="campaign-title">Run your own electronics company</h3>
      <p>
        The campaign. You start in the garage, in the late seventies, with a
        corkboard full of jobs. Take one, build something that does it, and sell
        it. Then find out how to make a thousand.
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
        You choose the year you start in. It decides what you can buy, and what
        you have to make yourself.
      </Caption>
    </figure>
    <div className={s.planNotes}>
      <div>
        <h4>make it or buy it</h4>
        <p>
          A finished module saves you days. It also costs more, because somebody
          else wants to live on it, and it never fits your job exactly.
        </p>
      </div>
      <div>
        <h4>pay for a mistake once</h4>
        <p>
          Your own chips are ready straight away, there&apos;s no waiting. But
          every new version costs its fee again. So test it before you order.
        </p>
      </div>
      <div>
        <h4>no office work</h4>
        <p>
          Nobody to hire and no broken units coming back in the post. How well
          it goes depends on what you design.
        </p>
      </div>
    </div>
  </section>
);

export default Campaign;
