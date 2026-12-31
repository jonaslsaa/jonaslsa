import type { FC } from "react";
import { useEffect, useRef, useState } from "react";
import { Caption } from "./figures";
import { useFrames, useOnScreen, useReducedMotion } from "./hooks";
import PumpBoard from "./PumpBoard";
import TownScene, { type TownState } from "./TownScene";
import { take } from "./demo";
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

// What happens by itself: how long each step stays, and when the switch is used.
const STAYS = [13, 17, 17];
const HANDS: [number, boolean][] = [
  [4.5, false],
  [7.5, true],
  [9.5, false],
  [12, true],
];
// The tank is still full when it goes round again, so it's given time to empty.
const HANDS_AGAIN: [number, boolean][] = [
  [0.6, false],
  [8, true],
  [10.5, false],
  [12.4, true],
];
const ROUNDS = 2;
const PATIENCE = 1200; // milliseconds in view before anything starts
type Auto = "waiting" | "playing" | "paused" | "over";

const Town: FC = () => {
  const calm = useReducedMotion();
  const { ref, near, visible } = useOnScreen<HTMLDivElement>();
  const scene = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [on, setOn] = useState(true); // the pump's switch on the front board
  const [lights, setLights] = useState(true); // and the one for the town
  const [power, setPower] = useState(false); // its lights are on, and the pump runs
  const [lifted, setLifted] = useState(false); // the float switch, held open by the water
  const [jolt, setJolt] = useState(false);
  const [auto, setAuto] = useState<Auto>("waiting");
  const sim = useRef<TownState & { jolt: number }>({
    level: 0.3,
    heard: 0.3,
    call: 0,
    turn: 0,
    over: false,
    jolt: 0,
  });
  const clock = useRef({ t: 0, hand: 0, round: 0 });
  const bar = useRef<HTMLElement>(null);
  const running = on && (power || calm) && !(step > 0 && lifted);

  const stopped = () => {
    sim.current.jolt = JOLT;
    setJolt(!calm);
  };
  const turn = (next: boolean) => {
    if (!next && running) stopped();
    setOn(next);
  };
  const choose = (next: number) => {
    if (next === step) return;
    // The new float switch does what the water tells it from its first moment.
    if (running && next > 0 && lifted) stopped();
    setStep(next);
    setOn(true);
    sim.current.call = 0;
    clock.current = { ...clock.current, t: 0, hand: 0 };
  };
  const playAgain = () => {
    if (auto === "over") {
      choose(0);
      clock.current = { t: 0, hand: 0, round: 0 };
    }
    setAuto("playing");
  };

  // It starts once most of the picture has been in view for a moment.
  useEffect(() => {
    const element = scene.current;
    if (!element || calm || !power || auto !== "waiting") return;
    let id: ReturnType<typeof setTimeout> | undefined;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(id);
        if (!entry) return;
        const seen = entry.intersectionRect.height;
        const well =
          entry.intersectionRatio >= 0.6 || seen >= window.innerHeight * 0.6;
        if (well) id = setTimeout(() => setAuto("playing"), PATIENCE);
      },
      { threshold: [0, 0.2, 0.4, 0.6, 0.8] }
    );
    watcher.observe(element);
    return () => {
      clearTimeout(id);
      watcher.disconnect();
    };
  }, [calm, auto, power]);

  /** Moves the story on by itself. */
  const play = (dt: number) => {
    const c = clock.current;
    c.t += dt;
    const stays = STAYS[step] ?? 0;
    if (bar.current)
      bar.current.style.transform = `scaleX(${Math.min(1, c.t / stays)})`;
    const hand = (c.round > 0 ? HANDS_AGAIN : HANDS)[c.hand];
    if (step === 0 && hand && c.t >= hand[0]) {
      c.hand++;
      turn(hand[1]);
    }
    if (c.t < stays) return;
    if (step < STEPS.length - 1) choose(step + 1);
    else if (++c.round < ROUNDS) choose(0);
    else setAuto("over");
  };

  useFrames(visible && !calm, (dt) => {
    const v = sim.current;
    if (!power) return;
    if (auto === "playing") {
      take(400);
      play(dt);
    }
    v.level += dt * ((running ? FILL : 0) - USE);
    v.over = v.level >= 1 && running;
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
  });

  const showsTime = !calm && (auto === "playing" || auto === "paused");
  return (
    <figure
      ref={ref}
      className={`${s.plate} ${s.bleed} ${s.town}`}
      // Whoever clicks in here is in charge from then on.
      onClickCapture={(e) => {
        if (!(e.target as Element).closest("[data-auto]")) setAuto("over");
      }}
    >
      <div ref={scene} className={s.townScene}>
        <TownScene
          state={sim}
          step={step}
          on={on}
          running={running}
          power={power}
          near={near}
          calm={calm}
          lights={lights}
          press={() => turn(!on)}
          pressLights={() => setLights(!lights)}
          onPower={setPower}
          // What a visitor did with the switches holds until the town has left the page.
          onGone={() => {
            setOn(true);
            setLights(true);
          }}
        />
        <div className={s.townKeys}>
          <button type="button" onClick={() => turn(!on)}>
            {on ? "Turn the pump off" : "Turn the pump on"}
          </button>
          <button type="button" onClick={() => setLights(!lights)}>
            {lights ? "Turn the lights off" : "Turn the lights on"}
          </button>
        </div>
      </div>
      <PumpBoard>
        <PumpDrawing step={step} on={on} lifted={lifted} jolt={jolt} />
        <div>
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
                {i === step && showsTime && (
                  <i ref={bar} className={s.townTime} aria-hidden />
                )}
              </li>
            ))}
          </ol>
          {!calm && (
            <button
              type="button"
              data-auto
              className={s.townAuto}
              data-playing={auto === "playing" || auto === "waiting"}
              onClick={() =>
                auto === "playing" || auto === "waiting"
                  ? setAuto("paused")
                  : playAgain()
              }
            >
              <i aria-hidden />
              {auto === "playing" || auto === "waiting"
                ? "Pause the steps"
                : auto === "paused"
                ? "Go on"
                : "Play the steps"}
            </button>
          )}
        </div>
      </PumpBoard>
      <Caption n={36}>
        The town as a model on the bench, and a job at Marsh Farm that grows.
        What you&apos;ve built stays in, and the new parts are drawn in yellow.
        Both switches on the front board work.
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
      {/* what was on the farm already */}
      <g className={s.oldPart}>
        <path
          className={s.track}
          d="M60 188V46H302V120M302 180V262M302 334V394H60V212M180 46V84M180 126V244M180 286V300H268"
        />
        <path d="M38 188H82M48 212H72" />
        <text x="84" y="208">
          12 V
        </text>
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
        <path d="M170 244H190V286H170ZM268 300H272" />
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
          <circle key={x} cx={x} cy={y} r="7" className={s.joint} />
        ))}
      </g>

      {/* 1: the diode */}
      <g className={age(0)}>
        <path className={s.track} d="M302 80H394V132M394 166V220H302" />
        <path d="M376 166H412L394 134ZM374 133H414" />
        <text x="424" y="158">
          Diode
        </text>
        <circle cx="302" cy="80" r="7" className={s.joint} />
        <circle cx="302" cy="220" r="7" className={s.joint} />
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
          <path
            className={s.track}
            d="M302 46H630V120M302 394H630V320M572 160H516V184M516 253V280H572M572 214H532"
          />
          <path d="M572 120H690V320H572Z" />
          <text x="631" y="214" textAnchor="middle">
            Radio
          </text>
          <text x="631" y="242" textAnchor="middle">
            board
          </text>
          <path d="M516 184l9 4 -18 8 18 8 -18 8 18 8 -18 8 18 8 -9 4V256" />
          <path d="M544 207L530 214L544 221" />
          <text x="488" y="336" textAnchor="middle">
            Second float
          </text>
          <path d="M500 310V262" className={s.dashed} />
          <path d="M670 120V34M652 22L670 46L688 22" />
          <circle cx="302" cy="394" r="7" className={s.joint} />
        </g>
      )}

      {/* where current flows */}
      <g className={s.current} data-on={flowing}>
        <path d="M60 188V46H302V120M302 180V262M302 334V394H60V212M180 46V84M180 126V244M180 286V300H268" />
      </g>
      <g className={s.current} data-on={jolt} data-jolt>
        <path d="M302 80V220H394V80Z" />
      </g>
    </svg>
  );
};

export default Town;
