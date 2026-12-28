import type { FC } from "react";
import { useRef, useState } from "react";
import { Caption } from "./figures";
import { useFrames, useOnScreen, useReducedMotion } from "./hooks";
import { useDemo } from "./demo";
import s from "./sand.module.css";

const LIMIT = 0.03;
const KEPT = 12; // seconds of the curve
const STEPS = [
  10, 15, 22, 33, 47, 68, 100, 150, 180, 220, 270, 330, 470, 680, 1000, 1500,
  2200, 3300, 4700, 10000,
];
const SUPPLIES = [3, 5, 9, 12];

/** Volts across a red LED at a current: the diode law plus the ohms of its own legs. */
const ledVolts = (amps: number) =>
  2 * 0.02585 * Math.log(amps / 1.4e-17 + 1) + 6 * amps;

/** The one current at which resistor and LED share the supply. */
export function solve(volts: number, ohms: number) {
  let low = 0;
  let high = volts / ohms;
  for (let i = 0; i < 48; i++) {
    const amps = (low + high) / 2;
    if (amps * ohms + ledVolts(amps) > volts) high = amps;
    else low = amps;
  }
  return low;
}

const amount = (amps: number) =>
  amps >= 1
    ? `${amps.toFixed(2)} A`
    : amps >= 0.1
    ? `${(amps * 1000).toFixed(0)} mA`
    : `${(amps * 1000).toFixed(1)} mA`;
const resistance = (ohms: number) =>
  ohms >= 1000 ? `${ohms / 1000} kΩ` : `${ohms} Ω`;

type Sample = { amps: number; step: number; supply: number };
const WIRE = "M110 150 V60 H640 V300 H110 V214";

const LiveCircuit: FC = () => {
  const calm = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const [step, setStep] = useState(11);
  const [supply, setSupply] = useState(9);
  const [burnt, setBurnt] = useState<{
    amps: number;
    ohms: number;
    volts: number;
  } | null>(null);
  const [curve, setCurve] = useState<number[]>([]);
  const past = useRef<Sample[]>([]);
  const harm = useRef(0);
  const clock = useRef(0);
  const dots = useRef<SVGPathElement>(null);
  const drift = useRef(0);

  const hands = useDemo(
    visible,
    [10, 9, 8, 9, 10, 11].map((to, i) => [
      i * 260 + (i > 2 ? 500 : 0),
      () => setStep(to),
    ])
  );
  const ohms = STEPS[step] ?? 330;
  const amps = burnt ? 0 : solve(supply, ohms);
  const share = amps / LIMIT;

  useFrames(visible, (dt) => {
    if (dots.current && !calm && amps > 0) {
      drift.current =
        (drift.current + dt * (14 + 46 * Math.log10(1 + amps * 1000))) % 26;
      dots.current.style.strokeDashoffset = `${-drift.current}`;
    }
    if (burnt) return;
    harm.current = Math.max(
      0,
      harm.current + dt * (share > 1 ? share * share - 0.9 : -1)
    );
    clock.current += dt;
    if (clock.current > 0.1) {
      clock.current = 0;
      past.current = [...past.current, { amps, step, supply }].slice(
        -KEPT * 10
      );
      setCurve(past.current.map((p) => p.amps));
    }
    if (harm.current > 1.1) {
      past.current = [...past.current, { amps, step, supply }];
      setCurve(past.current.map((p) => p.amps));
      setBurnt({ amps, ohms, volts: supply });
    }
  });

  const renew = () => {
    harm.current = 0;
    past.current = [];
    setCurve([]);
    setBurnt(null);
    if (solve(supply, ohms) > LIMIT) setStep(11);
  };
  const goBack = () => {
    let i = past.current.length - 1;
    while (i > 0 && (past.current[i]?.amps ?? 0) > LIMIT) i--;
    const then = past.current[i];
    harm.current = 0;
    past.current = past.current.slice(0, i);
    setCurve(past.current.map((p) => p.amps));
    if (then && then.amps <= LIMIT) {
      setStep(then.step);
      setSupply(then.supply);
    } else setStep(11);
    setBurnt(null);
  };

  const glow = burnt ? 0 : Math.min(1, Math.pow(share, 0.55));
  const top = Math.max(LIMIT * 1.6, ...curve) * 1.1;
  const x = (i: number) => (i / (KEPT * 10)) * 300;
  const y = (a: number) => 96 - (a / top) * 88;
  const enough = burnt
    ? STEPS.find((r) => solve(burnt.volts, r) <= LIMIT) ?? 330
    : 330;

  return (
    <figure className={s.plate}>
      <div
        ref={ref}
        onPointerDownCapture={hands}
        onKeyDownCapture={hands}
        className={s.circuit}
      >
        <svg
          viewBox="0 0 760 360"
          role="img"
          aria-label="A battery, a resistor and a red LED in a loop"
        >
          <defs>
            <pattern
              id="mat"
              width="38"
              height="36"
              patternUnits="userSpaceOnUse"
            >
              <path d="M38 0H0V36" className={s.matLine} />
            </pattern>
            <radialGradient id="shine">
              <stop offset="0" stopColor="#ff5a3c" stopOpacity=".85" />
              <stop offset=".25" stopColor="#ff3a22" stopOpacity=".38" />
              <stop offset="1" stopColor="#ff2a14" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="760" height="360" fill="url(#mat)" />
          <path d={WIRE} className={s.wire} />
          <path ref={dots} d={WIRE} className={s.charge} data-on={amps > 0} />
          <g className={s.part}>
            <rect x="60" y="146" width="100" height="72" className={s.cover} />
            <path d="M78 150h64M92 170h36M78 190h64M92 210h36" />
            <text x="172" y="188">
              {supply} V
            </text>
          </g>
          <g className={s.part}>
            <rect x="290" y="36" width="140" height="48" className={s.cover} />
            <path d="M290 60h12l8-18 16 36 16-36 16 36 16-36 16 36 16-36 8 18h16" />
            <text x="360" y="112" textAnchor="middle">
              {resistance(ohms)}
            </text>
          </g>
          <g className={s.part}>
            <rect x="616" y="142" width="48" height="76" className={s.cover} />
            <circle
              cx="640"
              cy="180"
              r={150}
              fill="url(#shine)"
              stroke="none"
              style={{ opacity: glow }}
            />
            <path
              d="M640 140v80M614 156h52l-26 44zM614 200h52"
              style={{
                fill: burnt
                  ? "#0b0b0a"
                  : `rgba(255,${90 + 130 * glow},${70 + 110 * glow},${
                      0.12 + 0.88 * glow
                    })`,
              }}
            />
            {!burnt && (
              <path d="M678 158l22-14m-9-1l10 0-4 9M680 178l22-14m-9-1l10 0-4 9" />
            )}
            {burnt && <path d="M622 150l14 22-8 8 20 28" className={s.crack} />}
            <text x="600" y="186" textAnchor="end">
              LED1
            </text>
          </g>
          {burnt && (
            <g className={s.smoke} aria-hidden>
              <circle cx="640" cy="150" r="12" />
              <circle cx="646" cy="146" r="16" />
              <circle cx="636" cy="148" r="20" />
            </g>
          )}
        </svg>

        <div className={s.controls}>
          <label className={s.slider}>
            <span>
              Resistor <output>{resistance(ohms)}</output>
            </span>
            <input
              type="range"
              min={0}
              max={STEPS.length - 1}
              value={step}
              aria-valuetext={resistance(ohms)}
              onChange={(e) => setStep(Number(e.target.value))}
            />
          </label>
          <fieldset className={s.choice}>
            <legend>Supply</legend>
            {SUPPLIES.map((v) => (
              <label key={v}>
                <input
                  type="radio"
                  name="supply"
                  checked={supply === v}
                  onChange={() => setSupply(v)}
                />
                <span>{v} V</span>
              </label>
            ))}
          </fieldset>
          <dl className={s.meter} data-hot={share > 1}>
            <div>
              <dt>Current</dt>
              <dd>{amount(amps)}</dd>
            </div>
            <div>
              <dt>Across the LED</dt>
              <dd>
                {burnt
                  ? `${supply.toFixed(2)} V`
                  : `${ledVolts(amps).toFixed(2)} V`}
              </dd>
            </div>
            <div>
              <dt>Of what it can take</dt>
              <dd>{burnt ? "Burnt out" : `${Math.round(share * 100)} %`}</dd>
            </div>
          </dl>
        </div>

        <div className={s.whyPlace} aria-live="polite">
          {burnt && (
            <div className={s.why}>
              <p className={s.whyTitle}>
                LED1 burnt out: {amount(burnt.amps)} went through it. It can
                take 30 mA.
              </p>
              <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden>
                <path
                  d="M0 24H300M0 48H300M0 72H300M60 0V100M120 0V100M180 0V100M240 0V100"
                  className={s.whyGrid}
                />
                <path d={`M0 ${y(LIMIT)}H300`} className={s.whyLimit} />
                <path
                  d={`M${curve
                    .map((a, i) => `${x(i).toFixed(1)} ${y(a).toFixed(1)}`)
                    .join("L")}`}
                  className={s.whyCurve}
                />
              </svg>
              <p>
                {resistance(burnt.ohms)} is too little at {burnt.volts} V. From{" "}
                {resistance(enough)} up, this LED is fine.
              </p>
              <div className={s.whyKeys}>
                <button type="button" onClick={goBack}>
                  Go back
                </button>
                <button type="button" onClick={renew}>
                  Put in a new one
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <Caption n={2}>
        This one works. Turn the resistor down and see how much the LED can
        take. The current is worked out here, with the same diode law the game
        uses.
      </Caption>
    </figure>
  );
};

export default LiveCircuit;
