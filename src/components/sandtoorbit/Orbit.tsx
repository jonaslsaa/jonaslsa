import type { FC } from "react";
import { useRef, useState } from "react";
import { Caption } from "./figures";
import { useFrames, useOnScreen, useReducedMotion } from "./hooks";
import s from "./sand.module.css";

// A round orbit at 400 km. The drawing isn't to scale, the numbers are.
const PERIOD = 92.4; // minutes
const SPEED = 7.67; // km/s
const TURN = 48; // seconds on this page for one time round
const [CX, CY, RX, RY, TILT] = [520, 470, 440, 118, -0.2];
const EARTH = 300;

const place = (turn: number) => {
  const a = turn * Math.PI * 2;
  const x = Math.cos(a) * RX;
  const y = Math.sin(a) * RY;
  return {
    x: CX + x * Math.cos(TILT) - y * Math.sin(TILT),
    y: CY + x * Math.sin(TILT) + y * Math.cos(TILT),
    front: Math.sin(a) > 0,
  };
};
const arc = (from: number, to: number) =>
  "M" +
  Array.from({ length: 61 }, (_, i) => place(from + ((to - from) * i) / 60))
    .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join("L");
const BACK = arc(0.5, 1);
const FRONT = arc(0, 0.5);

const clockText = (minutes: number) =>
  `${String(Math.floor(minutes)).padStart(2, "0")}:${String(
    Math.floor((minutes % 1) * 60)
  ).padStart(2, "0")}`;

const Orbit: FC = () => {
  const calm = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const turn = useRef(0.11);
  const battery = useRef(94);
  const [now, setNow] = useState({ turn: 0.11, battery: 94 });

  useFrames(visible && !calm, (dt) => {
    turn.current = (turn.current + dt / TURN) % 1;
    const dark = turn.current > 0.56 && turn.current < 0.94;
    battery.current = Math.min(
      100,
      Math.max(40, battery.current + dt * (dark ? -1.5 : 1.2))
    );
    setNow({ turn: turn.current, battery: battery.current });
  });

  const at = place(now.turn);
  const dark = now.turn > 0.56 && now.turn < 0.94;
  const hidden = !at.front && Math.hypot(at.x - CX, at.y - CY) < EARTH - 6;
  const seen = now.turn > 0.17 && now.turn < 0.36;
  const small = at.front ? 1 : 0.72;

  return (
    <figure className={`${s.plate} ${s.orbit}`}>
      <div ref={ref} className={s.orbitSheet}>
        <svg
          viewBox="0 120 1040 700"
          role="img"
          aria-label="Drawing of a satellite going round the Earth at 400 kilometres"
        >
          <defs>
            <clipPath id="earth">
              <circle cx={CX} cy={CY} r={EARTH} />
            </clipPath>
            <pattern
              id="shade"
              width="9"
              height="9"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(38)"
            >
              <path d="M0 0V9" className={s.hatch} />
            </pattern>
          </defs>
          <path d={BACK} className={s.orbitBack} />
          <circle cx={CX} cy={CY} r={EARTH} className={s.earth} />
          <g clipPath="url(#earth)" className={s.globe}>
            {[-0.72, -0.42, -0.1, 0.22, 0.54, 0.82].map((k) => (
              <ellipse
                key={k}
                cx={CX}
                cy={CY + EARTH * k * 0.94}
                rx={EARTH * Math.sqrt(1 - k * k)}
                ry={EARTH * Math.sqrt(1 - k * k) * 0.3}
              />
            ))}
            {[0.18, 0.5, 0.78, 0.96].map((k) => (
              <ellipse key={k} cx={CX} cy={CY} rx={EARTH * k} ry={EARTH} />
            ))}
            <path
              d={`M${CX + 70} ${CY - EARTH}C${CX + 260} ${CY - 120} ${
                CX + 260
              } ${CY + 120} ${CX + 70} ${CY + EARTH}H${CX + EARTH}V${
                CY - EARTH
              }Z`}
              fill="url(#shade)"
              stroke="none"
            />
          </g>
          <circle cx={CX} cy={CY} r={EARTH + 11} className={s.air} />
          <g className={s.drawn}>
            <path
              d={`M${CX - 118} ${CY + 66}l-9 18h18zM${CX - 118} ${
                CY + 66
              }l-10 -9M${CX - 131} ${CY + 60}a13 13 0 0 1 12 -13`}
            />
            <text x={CX - 100} y={CY + 88}>
              Your town
            </text>
            <path d="M84 700V566M84 700H214" className={s.dimension} />
            <text x="92" y="690">
              Not to scale
            </text>
          </g>
          {seen && (
            <path
              d={`M${CX - 124} ${CY + 52}L${at.x} ${at.y}`}
              className={s.link}
            />
          )}
          <path d={FRONT} className={s.orbitFront} />
          {!hidden && (
            <g
              transform={`translate(${at.x.toFixed(1)} ${at.y.toFixed(
                1
              )}) rotate(-24) scale(${small * 1.2})`}
              className={s.satellite}
            >
              <path d="M-62 -12h40v24h-40zM22 -12h40v24h-40zM-22 0h8M14 0h8M-52 -12v24M-42 -12v24M-32 -12v24M32 -12v24M42 -12v24M52 -12v24M-62 0h40M22 0h40" />
              <path
                d="M-14 -16h28v32h-28zM0 16v9M-9 32a9 7 0 0 1 18 0zM-8 -9h16v10h-16z"
                className={s.satelliteBody}
              />
            </g>
          )}
          <g className={s.drawn}>
            <path d="M938 352L880 236H1030" className={s.dimension} />
            <text x="1030" y="224" textAnchor="end">
              400 km up
            </text>
            <path d="M126 508L70 440H18" className={s.dimension} />
            <text x="18" y="428">
              once round
            </text>
            <text x="18" y="396" className={s.big}>
              92 min
            </text>
          </g>
        </svg>
        <dl className={s.telemetry}>
          <div>
            <dt>Time in this orbit</dt>
            <dd>{clockText(now.turn * PERIOD)}</dd>
          </div>
          <div>
            <dt>Speed</dt>
            <dd>{SPEED} km/s</dd>
          </div>
          <div>
            <dt>Sun</dt>
            <dd>{dark ? "In the shade" : "On the panels"}</dd>
          </div>
          <div data-low={now.battery < 55}>
            <dt>Battery</dt>
            <dd>{now.battery.toFixed(0)} %</dd>
          </div>
          <div>
            <dt>Radio</dt>
            <dd>{seen ? "Receiving" : "Below the horizon"}</dd>
          </div>
          <div>
            <dt>Tank at Marsh Farm</dt>
            <dd>{seen ? "62 %" : "No contact"}</dd>
          </div>
          <div>
            <dt>Processor</dt>
            <dd>Yours, running</dd>
          </div>
        </dl>
      </div>
      <Caption n={37}>
        Your board, 400 km up. The battery fills in the sun and has to last
        through the shade.
      </Caption>
    </figure>
  );
};

export default Orbit;
