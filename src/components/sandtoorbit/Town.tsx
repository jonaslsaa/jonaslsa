import type { FC } from "react";
import { useRef, useState } from "react";
import { Caption } from "./figures";
import { useFrames, useOnScreen, useReducedMotion } from "./hooks";
import TownView from "./TownView";
import s from "./sand.module.css";

const STEPS = [
  {
    title: "The pump keeps dying",
    text: "Each time it switches off, the motor sends a jolt back and kills the transistor. You put a diode across the motor, and the jolt runs round in a circle until it's gone. Somebody still has to switch the pump off by hand.",
  },
  {
    title: "It should stop when the tank is full",
    text: "You get your old drawing out and cut one wire. A float switch goes in there. It hangs in the tank, opens when the water lifts it, and closes again when the water has gone down.",
  },
  {
    title: "How full is it right now?",
    text: "Nobody wants to walk out there and look. So a second float turns a variable resistor, the part that's behind most volume knobs. A small radio board reads it and sends the level, and a dial in your workshop shows it.",
  },
];

const FILL = 1 / 11; // how much of the tank the pump fills in a second
const USE = 1 / 40; // and how much the farm uses
const [FULL, LOW] = [0.9, 0.55]; // where the float switch opens, and closes again
const CALL = 2.6; // seconds from one radio message to the next
const TRAVEL = 1.1; // seconds a message takes across the picture
const JOLT = 1.1; // seconds the jolt glows. In the real circuit it's thousandths.

const Town: FC = () => {
  const calm = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const [step, setStep] = useState(0);
  const [on, setOn] = useState(true); // the switch on the wall
  const [lifted, setLifted] = useState(false); // the float switch, held open by the water
  const [jolt, setJolt] = useState(false);
  const scene = useRef<SVGSVGElement>(null);
  const sim = useRef({ level: 0.62, heard: 0.62, call: 0, turn: 0, jolt: 0 });
  const running = on && !(step > 0 && lifted);

  const stopped = () => {
    sim.current.jolt = JOLT;
    setJolt(!calm);
  };
  const press = () => {
    if (running) stopped();
    setOn(!on);
  };
  const choose = (next: number) => {
    if (next === step) return;
    // The new float switch does what the water tells it from its first moment.
    if (running && next > 0 && lifted) stopped();
    setStep(next);
    setOn(true);
    sim.current.call = 0;
  };

  useFrames(visible && !calm, (dt, now) => {
    const v = sim.current;
    const svg = scene.current;
    if (!svg) return;
    v.level += dt * ((running ? FILL : 0) - USE);
    const over = v.level >= 1;
    v.level = Math.min(1, Math.max(0, v.level));
    if (!lifted && v.level >= FULL) {
      setLifted(true);
      if (step > 0 && on) stopped();
    } else if (lifted && v.level <= LOW) setLifted(false);
    if (v.jolt > 0) {
      v.jolt -= dt;
      if (v.jolt <= 0) setJolt(false);
    }
    const before = v.call;
    v.call = (v.call + dt) % CALL;
    if (before < TRAVEL && v.call >= TRAVEL) v.heard = v.level;
    if (running) v.turn += dt * 420;

    const part = (name: string) =>
      svg.querySelector<SVGElement>(`[data-part="${name}"]`);
    const top = 344 - v.level * 124;
    let wave = `M215 346V${top}`;
    for (let x = 215; x <= 385; x += 10)
      wave += `L${x} ${(
        top +
        Math.sin(x / 17 + now * 2.6) * (running ? 2.6 : 1.1)
      ).toFixed(1)}`;
    part("water")?.setAttribute("d", `${wave}V346Z`);
    part("spill")?.setAttribute("opacity", over && running ? "1" : "0");
    part("wheel")?.setAttribute("transform", `rotate(${v.turn % 360})`);
    // Both floats lie on the water, as far as their arms let them.
    const lean = (from: number, long: number, most: number) =>
      (Math.asin(Math.min(most, Math.max(-most, (top - from) / long))) * 180) /
      Math.PI;
    part("bob")?.setAttribute("transform", `rotate(${lean(240, 38, 0.9)})`);
    part("arm")?.setAttribute("transform", `rotate(${-lean(282, 68, 0.95)})`);
    part("needle")?.setAttribute("transform", `rotate(${-52 + v.heard * 104})`);
    for (const i of [0, 1, 2]) {
      const far = Math.max(0, (v.call - i * 0.13) / TRAVEL);
      const ring = part(`ring${i}`);
      ring?.setAttribute("r", String(Math.min(1, far) * 1080));
      ring?.setAttribute(
        "opacity",
        far > 0 && far < 1 ? String(0.75 * (1 - far * 0.7)) : "0"
      );
    }
  });

  return (
    <figure ref={ref} className={`${s.plate} ${s.bleed} ${s.town}`}>
      <div className={s.townScene}>
        <TownView ref={scene} step={step} running={running} />
        <button
          type="button"
          className={s.townKey}
          aria-pressed={on}
          onClick={press}
        >
          {on ? "Turn the switch off" : "Turn the switch on"}
        </button>
      </div>
      <div className={s.townWork}>
        <PumpDrawing step={step} on={on} lifted={lifted} jolt={jolt} />
        <ol className={s.townSteps}>
          {STEPS.map(({ title, text }, i) => (
            <li key={title} data-open={i === step}>
              <button
                type="button"
                aria-expanded={i === step}
                onClick={() => choose(i)}
              >
                <span aria-hidden>{i + 1}</span>
                {title}
              </button>
              {i === step && <p>{text}</p>}
            </li>
          ))}
        </ol>
      </div>
      <Caption n={33}>
        A job at Marsh Farm that grows. What you&apos;ve built stays in, and the
        new parts are drawn in yellow.
      </Caption>
    </figure>
  );
};

/** The drawing of the pump's circuit. Every step only adds to it. */
const PumpDrawing: FC<{
  step: number;
  on: boolean;
  lifted: boolean;
  jolt: boolean;
}> = ({ step, on, lifted, jolt }) => {
  const flowing = on && !(step > 0 && lifted);
  const age = (from: number) => (step === from ? s.newPart : s.oldPart);
  return (
    <svg
      viewBox="0 0 720 440"
      className={s.pumpDrawing}
      role="img"
      aria-label={`The pump's circuit: a 12 volt battery, a switch, a transistor, and a motor with a diode across it${
        step > 0 ? ", now with a float switch behind the first switch" : ""
      }${
        step > 1
          ? ", and a radio board that reads a second float in the tank"
          : ""
      }.`}
    >
      {/* where current flows */}
      <g className={s.current} data-on={flowing}>
        <path d="M60 188V46H302V262M302 334V394H60V212M180 46V300H268" />
      </g>
      <g className={s.current} data-on={jolt} data-jolt>
        <path d="M302 80V220H394V80Z" />
      </g>

      {/* what was on the farm already */}
      <g className={s.oldPart}>
        <path d="M60 188V46H302V120M302 180V262M302 334V394H60V212" />
        <path d="M38 188H82M48 212H72" />
        <text x="84" y="208">
          12 V
        </text>
        <path d="M180 46V84M180 126V244" />
        <circle cx="180" cy="87" r="4" />
        <circle cx="180" cy="123" r="4" />
        <path
          d="M180 123L180 87"
          className={s.lever}
          style={{
            transform: `rotate(${on ? 0 : -28}deg)`,
            transformOrigin: "180px 123px",
          }}
        />
        <text x="196" y="112">
          Switch
        </text>
        <path d="M170 244H190V286H170ZM180 286V300H272" />
        <circle cx="302" cy="150" r="30" />
        <text x="302" y="159" textAnchor="middle">
          M
        </text>
        <circle cx="290" cy="299" r="37" />
        <path d="M272 278V320M272 290L302 268V262M272 310L302 331V334" />
        <path d="M298 328.5L285.5 326L292.5 316.5Z" className={s.solid} />
        <text x="338" y="306">
          Transistor
        </text>
        {[
          [180, 46],
          [302, 46],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="4.5" className={s.solid} />
        ))}
      </g>

      {/* 1: the diode */}
      <g className={age(0)}>
        <path d="M302 80H394V132M394 166V220H302" />
        <path d="M376 166H412L394 134ZM374 133H414" />
        <text x="424" y="158">
          Diode
        </text>
        <circle cx="302" cy="80" r="4.5" className={s.solid} />
        <circle cx="302" cy="220" r="4.5" className={s.solid} />
      </g>

      {/* 2: the float switch, in the wire below the first switch */}
      {step > 0 && (
        <g className={`${age(1)} ${s.arriving}`}>
          <path d="M180 158V200" className={s.cut} />
          <circle cx="180" cy="161" r="4" />
          <circle cx="180" cy="197" r="4" />
          <path
            d="M180 197L180 161"
            className={s.lever}
            style={{
              transform: `rotate(${lifted ? -28 : 0}deg)`,
              transformOrigin: "180px 197px",
            }}
          />
          <text x="196" y="174">
            Float
          </text>
          <text x="196" y="200">
            switch
          </text>
        </g>
      )}

      {/* 3: a second float turns a variable resistor, and the radio board reads it */}
      {step > 1 && (
        <g className={`${age(2)} ${s.arriving}`}>
          <path d="M302 46H630V120M302 394H630V320" />
          <path d="M572 120H690V320H572Z" />
          <text x="631" y="214" textAnchor="middle">
            Radio
          </text>
          <text x="631" y="242" textAnchor="middle">
            board
          </text>
          <path d="M572 160H516V184l9 4 -18 8 18 8 -18 8 18 8 -18 8 18 8 -9 4V280H572" />
          <path d="M572 214H532M544 207L530 214L544 221" />
          <text x="488" y="336" textAnchor="middle">
            Second float
          </text>
          <path d="M500 310V262" className={s.dashed} />
          <path d="M670 120V34M652 22L670 46L688 22" />
          <circle cx="302" cy="394" r="4.5" className={s.solid} />
        </g>
      )}
    </svg>
  );
};

export default Town;
