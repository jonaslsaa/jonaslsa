import type { CSSProperties, FC } from "react";
import { useOnScreen } from "./hooks";
import s from "./sand.module.css";

// Measured on one core of an M1 Pro with the game's own benchmarks (bench_library, bench_jit, shelf_hash).
const PROCESSORS = [
  [
    "51 million",
    "clocks a second for an 8-bit processor, built out of 1,941 NAND gates.",
  ],
  ["28 million", "for a 32-bit one. That's 23,330 gates, and still one core."],
  [
    "271,184 gates",
    "is sixteen 32-bit processors in one design. They all run together, at 5 million clocks a second.",
  ],
] as const;

// Name, times faster than real time, and what one second of it takes.
const CIRCUITS = [
  ["Regulator", 590, "1.7 ms"],
  ["Doorbell", 230, "4.3 ms"],
  ["Night light", 200, "5 ms"],
  ["Step sequencer", 97, "10 ms"],
  ["Touch organ", 76, "13 ms"],
  ["Amplifier", 13, "77 ms"],
  ["Dice", 9, "0.11 s"],
  ["Processor", 3.8, "0.26 s"],
  ["Digital clock", 2.2, "0.46 s"],
  ["Siren", 1.3, "0.76 s"],
] as const;

const HOW = [
  [
    "real voltages, real currents",
    "Every wire has a voltage and every part follows its own law. Where something moves, the game follows it in steps down to a quarter of a millionth of a second. Where nothing does, it rests, and that's half the secret.",
  ],
  [
    "your gates, as machine code",
    "Every gate has its own delay. Once a clocked design is known to keep up, the game turns it into code for your Mac's processor. For the 8-bit one that takes 13 thousandths of a second.",
  ],
  [
    "the same every time",
    "Run a circuit twice and the results match to the last bit. That's why you can go back and find the exact moment it went wrong.",
  ],
  [
    "no shortcuts",
    "If you build something enormous, time on the table slows down and the picture stays smooth. Nothing is skipped and nothing is guessed.",
  ],
] as const;

const Speed: FC = () => {
  const { ref, visible, near } = useOnScreen<HTMLDivElement>("-20%");
  return (
    <section className={s.speed} aria-labelledby="speed">
      <header>
        <h3 id="speed">Real physics, faster than real time.</h3>
        <p>
          Nothing here is an animation of a circuit. It&apos;s the circuit,
          calculated while you build. Of the 34 finished ones that come with the
          game, 33 run faster than real time on a single core, half of them more
          than 90 times faster.
        </p>
      </header>
      <dl className={s.speedBig}>
        {PROCESSORS.map(([number, what]) => (
          <div key={number}>
            <dt>{number}</dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
      <div ref={ref} className={s.race} data-on={near || visible}>
        <table>
          <caption>How fast the engine gets through each circuit. 1× is real time.</caption>
          <thead>
            <tr>
              <th scope="col">Circuit</th>
              <th scope="col">
                <span className={s.raceScale} aria-hidden>
                  <i>1×</i>
                  <i>10×</i>
                  <i>100×</i>
                  <i>1000×</i>
                </span>
                <span className={s.raceHidden}>Times faster</span>
              </th>
              <th scope="col">One second takes</th>
            </tr>
          </thead>
          <tbody>
            {CIRCUITS.map(([name, times, takes]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>
                  <span
                    className={s.raceBar}
                    style={
                      { "--far": Math.log10(times) / 3 } as CSSProperties
                    }
                  >
                    <b>{times}×</b>
                  </span>
                </td>
                <td>{takes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={s.speedHow}>
        {HOW.map(([title, text]) => (
          <div key={title}>
            <h4>{title}</h4>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <p className={s.speedNote}>
        Measured on one core of an M1 Pro. The processors by themselves, the
        circuits complete with their supply, parts and heat.
      </p>
    </section>
  );
};

export default Speed;
