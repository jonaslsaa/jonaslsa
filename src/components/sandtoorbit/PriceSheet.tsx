import type { CSSProperties, FC } from "react";
import { useState } from "react";
import { COSTS, MADE, type Build } from "./costs";
import { Caption } from "./figures";
import s from "./sand.module.css";

// The planned rule for a sale: half the price finds four times the buyers. The first one is worth what the card pays.
const WORTH = 400;
const asked = (made: number) => WORTH / Math.sqrt(made);

const BUILDS: { id: Build; name: string; text: string }[] = [
  { id: "loose", name: "750 ordinary chips", text: "No fee, but a huge board" },
  { id: "coarse", name: "One chip you design", text: "Old process, 3 µm" },
  { id: "fine", name: "The same chip, smaller", text: "Newer, 0.8 µm" },
];
const DIE = { coarse: 2.1, fine: 1.1 }; // mm along one side

const bill = (build: Build, at: number, versions: number) => {
  const [chip = 0, board = 0, chips = 0, copper = 0, work = 0] =
    COSTS[build][at] ?? [];
  const n = MADE[at] ?? 1;
  const once = build === "loose" ? board * versions : chip * versions + board;
  return { once, chips, copper, work, each: once / n + chips + copper + work };
};

const dollars = (v: number) => {
  const size = Math.abs(v);
  return `$${size.toLocaleString("en-US", {
    minimumFractionDigits: size < 100 ? 2 : 0,
    maximumFractionDigits: size < 100 ? 2 : 0,
  })}`;
};

// The graph: one step to the right or up is ten times as much.
const X = (made: number) => (Math.log10(made) / 5) * 100;
const Y = (each: number) => 100 - (Math.log10(each) / 4) * 100;
const path = (value: (at: number) => number) =>
  "M" +
  MADE.map((n, i) => `${X(n).toFixed(2)} ${Y(value(i)).toFixed(2)}`).join("L");

const Graph: FC<{ build: Build; at: number; versions: number }> = ({
  build,
  at,
  versions,
}) => {
  const cost = (i: number) => bill(build, i, versions).each;
  const price = (i: number) => asked(MADE[i] ?? 1);
  const made = MADE[at] ?? 1;
  const [c, p] = [cost(at), price(at)];
  const gain =
    MADE.map((n, i) => `${X(n).toFixed(2)} ${Y(price(i)).toFixed(2)}`).join(
      "L"
    ) +
    "L" +
    MADE.map(
      (n, i) =>
        `${X(n).toFixed(2)} ${Y(Math.min(cost(i), price(i))).toFixed(2)}`
    )
      .reverse()
      .join("L");
  return (
    <div className={s.graph}>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Graph of dollars for each one against the number made. At ${made.toLocaleString(
          "en-US"
        )}, each costs ${dollars(c)} to make and people pay ${dollars(p)}.`}
      >
        <path
          className={s.graphGrid}
          d={
            [1, 2, 3].map((v) => `M0 ${25 * v}H100`).join("") +
            [1, 2, 3, 4].map((v) => `M${20 * v} 0V100`).join("")
          }
        />
        <path className={s.graphAxis} d="M0 0V100H100" />
        <path className={s.graphGain} d={`M${gain}Z`} />
        {BUILDS.map((b) => (
          <path
            key={b.id}
            className={s.graphOther}
            d={path((i) => bill(b.id, i, versions).each)}
          />
        ))}
        <path className={s.graphHere} d={`M${X(made)} 0V100`} />
        <path className={s.graphPrice} d={path(price)} />
        <path className={s.graphCost} d={path(cost)} />
      </svg>
      {["$10,000", "$1,000", "$100", "$10", "$1"].map((t, i) => (
        <span key={t} className={s.graphLeft} style={{ top: `${i * 25}%` }}>
          {t}
        </span>
      ))}
      <i
        className={s.graphDot}
        style={{ left: `${X(made)}%`, top: `${Y(p)}%` }}
        data-price
      />
      <i
        className={s.graphDot}
        style={{ left: `${X(made)}%`, top: `${Y(c)}%` }}
      />
      <b className={s.graphName} data-price data-low={build !== "loose"}>
        What people pay
      </b>
      <b className={s.graphName} data-low={build !== "loose"}>
        What it costs you
      </b>
    </div>
  );
};

// 750 packages on a board of 24.5 cm, or one on a board of 3.2 cm. One centimetre is ten steps.
const PLACES = Array.from({ length: 750 }, (_, i) => [
  8.8 + (i % 25) * 9.3,
  9 + Math.floor(i / 25) * 7.7,
]);
const FIELD = PLACES.map(
  ([x = 0, y = 0]) => `M${x.toFixed(1)} ${y.toFixed(1)}h6.2v3.2h-6.2z`
).join("");
const LEGS = PLACES.map(
  ([x = 0, y = 0]) =>
    `M${x.toFixed(1)} ${(y - 0.5).toFixed(1)}h6.2m-6.2 4.2h6.2`
).join("");

const Drawing: FC<{ build: Build }> = ({ build }) => {
  const die = build === "loose" ? null : DIE[build];
  const side = (die ?? 0) * 44;
  return (
    <svg
      viewBox="-6 -34 262 286"
      className={s.boardDrawing}
      data-build={build}
      role="img"
      aria-label={
        die
          ? `A board of 3.2 centimetres with a single chip on it. The silicon inside is ${die} millimetres wide`
          : "A board of 24.5 centimetres, full of 750 chips"
      }
    >
      <rect width="245" height="245" className={s.boardGhost} />
      <g className={s.boardLarge}>
        <rect width="245" height="245" className={s.boardGreen} />
        <path d={LEGS} className={s.boardLegs} strokeDasharray="0.5 0.45" />
        <path d={FIELD} className={s.boardChip} />
      </g>
      <path d="M0 -7V-19M245 -7V-19M0 -13H245" className={s.boardLine} />
      <text x="122" y="-19" textAnchor="middle">
        24.5 cm
      </text>
      {die && (
        <g>
          <g transform="translate(18 195)">
            <rect width="32" height="32" className={s.boardGreen} />
            <path
              d="M11 7.5v17M21 7.5v17"
              className={s.boardLegs}
              strokeDasharray="1.2 1.1"
            />
            <rect x="12" y="7" width="8" height="18" className={s.boardChip} />
            <text x="40" y="29">
              3.2 cm
            </text>
          </g>
          <path d="M33 208L71.5 47M36 213L190 163" className={s.boardLine} />
          <circle cx="142" cy="96" r="85" className={s.lens} />
          <g
            transform={`translate(${142 - side / 2} ${92 - side / 2}) scale(${
              side / 100
            })`}
          >
            <rect width="100" height="100" className={s.dieGround} />
            <path
              className={s.diePads}
              d={Array.from({ length: 7 }, (_, i) => {
                const a = 10 + i * 12.2;
                return `M${a} 3h7v7h-7zM${a} 90h7v7h-7zM3 ${a}h7v7h-7zM90 ${a}h7v7h-7z`;
              }).join("")}
            />
            <path
              className={s.dieBlocks}
              d="M15 15h34v22h-34zM52 15h33v9h-33zM52 27h33v23h-33zM15 40h16v45h-16zM34 40h15v45h-15zM52 53h15v32h-15zM70 53h15v32h-15z"
            />
            <path
              className={s.dieRows}
              d={Array.from(
                { length: 23 },
                (_, i) => `M15 ${17 + i * 3}H85`
              ).join("")}
            />
          </g>
          <text x="142" y={92 + side / 2 + 17} textAnchor="middle">
            {die} mm
          </text>
        </g>
      )}
    </svg>
  );
};

const PriceSheet: FC = () => {
  const [build, setBuild] = useState<Build>("loose");
  const [at, setAt] = useState(0);
  const [versions, setVersions] = useState(1);
  const made = MADE[at] ?? 1;
  const b = bill(build, at, versions);
  const price = asked(made);
  const earned = (price - b.each) * made;
  const n = made.toLocaleString("en-US");
  const rows: [string, number, boolean?][] = [
    [
      (build === "loose" ? "Setting up the machines" : "Fee for the chip") +
        (made > 1 ? `, shared by ${n}` : ""),
      b.once / made,
      true,
    ],
    [
      build === "loose" ? "750 chips" : "The chip itself",
      b.chips,
    ],
    ["Circuit board", b.copper],
    ["Soldering and testing", b.work],
  ];

  return (
    <figure className={`${s.plate} ${s.price}`}>
      <div className={s.priceLead}>
        <h4>
          One is a job.
          <br />A thousand is a business.
        </h4>
        <p>
          The first one always costs more than anybody pays. Choose how to build
          it, then drag the slider to make more of them and see if it pays.
        </p>
      </div>
      <div className={s.priceSheet}>
        <header>
          <p>Price sheet</p>
          <h4>An 8-bit processor</h4>
          <p>The $400 job from the corkboard. 3,000 gates, 28 legs.</p>
        </header>
        <div className={s.priceBuild}>
          <fieldset>
            <legend>Build it from</legend>
            {BUILDS.map((x) => (
              <label key={x.id}>
                <input
                  type="radio"
                  name="build"
                  checked={build === x.id}
                  onChange={() => setBuild(x.id)}
                />
                <span>
                  {x.name}
                  <small>{x.text}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <Drawing build={build} />
        </div>
        <div className={s.priceSums}>
          <Graph build={build} at={at} versions={versions} />
          <label className={s.priceMade}>
            <input
              type="range"
              min={0}
              max={MADE.length - 1}
              step={1}
              value={at}
              aria-label="How many you make"
              aria-valuetext={n}
              onChange={(e) => setAt(Number(e.target.value))}
              style={{ "--at": `${X(made)}%` } as CSSProperties}
            />
            <span aria-hidden>
              {[1, 10, 100, 1000, 10000, 100000].map((v) => (
                <i key={v} style={{ left: `${X(v)}%` }}>
                  {v.toLocaleString("en-US")}
                </i>
              ))}
            </span>
          </label>
          <dl className={s.priceBig} aria-live="polite">
            <div>
              <dt>You make</dt>
              <dd>{n}</dd>
            </div>
            <div>
              <dt>Each costs you</dt>
              <dd>{dollars(b.each)}</dd>
            </div>
            <div data-price>
              <dt>People pay</dt>
              <dd>{dollars(price)}</dd>
            </div>
            <div>
              <dt>{earned < 0 ? "You lose" : "You earn"}</dt>
              <dd>{dollars(earned)}</dd>
            </div>
          </dl>
          <table className={s.priceRows}>
            <caption className={s.unseen}>What one of them is made of</caption>
            <tbody>
              {rows.map(([name, value, once]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>
                    <i
                      style={{ width: `${(value / b.each) * 100}%` }}
                      data-once={once}
                      aria-hidden
                    />
                  </td>
                  <td>{dollars(value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <fieldset className={s.priceTries}>
            <legend>Tries until it works</legend>
            {[1, 2, 3, 4].map((v) => (
              <label key={v}>
                <input
                  type="radio"
                  name="versions"
                  checked={versions === v}
                  onChange={() => setVersions(v)}
                />
                <span>{v}</span>
              </label>
            ))}
          </fieldset>
        </div>
      </div>
      <Caption n={33}>
        An example with the prices planned for the game, in dollars of 2012. To
        sell more you have to be cheaper: half the price finds four times as
        many buyers.
      </Caption>
    </figure>
  );
};

export default PriceSheet;
