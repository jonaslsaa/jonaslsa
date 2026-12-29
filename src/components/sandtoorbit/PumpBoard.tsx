import type { FC, ReactNode } from "react";
import s from "./sand.module.css";

type Point = [number, number];

/** Tracks that run beside each other, `gap` apart, round the same corners. */
const bus = (line: Point[], count: number, gap: number) =>
  Array.from({ length: count }, (_, k) => {
    const off = (k - (count - 1) / 2) * gap;
    return line.map(([x, y], i): Point => {
      const way = (a?: Point, b?: Point): Point | null => {
        if (!a || !b) return null;
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const long = Math.hypot(dx, dy);
        return [-dy / long, dx / long];
      };
      const before = way(line[i - 1], line[i]);
      const after = way(line[i], line[i + 1]);
      const n = before ?? after ?? [0, 0];
      const m = after ?? n;
      const half = 1 + n[0] * m[0] + n[1] * m[1];
      return [
        x + (off * (n[0] + m[0])) / half,
        y + (off * (n[1] + m[1])) / half,
      ];
    });
  });

// Everything the drawing leaves free, on a board of 1440 by 640.
const LINES: Point[][] = [
  ...bus(
    [
      [-20, 92],
      [70, 92],
      [150, 12],
      [560, 12],
      [610, -40],
    ],
    5,
    13
  ),
  ...bus(
    [
      [24, 700],
      [24, 520],
      [60, 484],
      [60, 420],
    ],
    3,
    13
  ),
  ...bus(
    [
      [300, 700],
      [300, 640],
      [330, 612],
      [700, 612],
      [780, 532],
      [780, 380],
    ],
    5,
    12
  ),
  ...bus(
    [
      [690, -20],
      [690, 60],
      [780, 150],
      [780, 300],
    ],
    4,
    13
  ),
  ...bus(
    [
      [1460, 46],
      [1230, 46],
      [1170, -14],
    ],
    6,
    12
  ),
  ...bus(
    [
      [1460, 575],
      [1360, 575],
      [1320, 615],
      [900, 615],
      [860, 655],
    ],
    4,
    13
  ),
  ...bus(
    [
      [1416, -20],
      [1416, 660],
    ],
    2,
    13
  ),
];
const ends = LINES.flatMap((line) => [line[0], line[line.length - 1]]).filter(
  (p): p is Point => !!p && p[0] > 0 && p[0] < 1440 && p[1] > 0 && p[1] < 640
);
const VIAS: Point[] = [
  [212, 52],
  [236, 76],
  [640, 60],
  [640, 84],
  [640, 108],
  [905, 48],
  [930, 48],
  [172, 560],
  [196, 560],
  [610, 566],
  [634, 566],
  [1010, 572],
  [1034, 572],
  [1150, 92],
  [1174, 92],
];
const HOLES: Point[] = [
  [34, 74],
  [1384, 74],
  [34, 566],
  [1384, 566],
];
const path = (line: Point[]) =>
  `M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

/** On a phone the text needs the whole width, so only the upper and the lower edge are left. */
const TOP: Point[][] = [
  ...bus(
    [
      [-10, 34],
      [30, 34],
      [74, -10],
    ],
    3,
    9
  ),
  ...bus(
    [
      [400, 26],
      [290, 26],
      [254, -10],
    ],
    3,
    9
  ),
];
const FOOT: Point[][] = [
  ...bus(
    [
      [400, 26],
      [330, 26],
      [280, 76],
    ],
    4,
    9
  ),
  ...bus(
    [
      [-10, 40],
      [60, 40],
      [96, 76],
    ],
    3,
    9
  ),
];

const Ground: FC<{
  size: Point;
  lines: Point[][];
  dots: Point[];
  holes: Point[];
  edge?: "top" | "foot";
  children?: ReactNode;
}> = ({ size: [w, h], lines, dots, holes, edge, children }) => (
  <svg
    viewBox={`0 0 ${w} ${h}`}
    preserveAspectRatio="xMidYMid slice"
    className={s.pcb}
    data-edge={edge}
    aria-hidden
  >
    <path d={lines.map(path).join("")} />
    <g className={s.pcbPads}>
      {dots.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r="4.4" />
      ))}
    </g>
    <g className={s.pcbHoles}>
      {holes.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r="11" />
      ))}
    </g>
    {children}
  </svg>
);

/** The panel under the town: a circuit board, with the drawing on it. */
const PumpBoard: FC<{ children: ReactNode }> = ({ children }) => (
  <div className={s.townWork}>
    <Ground
      size={[1440, 640]}
      lines={LINES}
      dots={[...ends, ...VIAS]}
      holes={HOLES}
    >
      <g className={s.pcbSilk}>
        <text x="58" y="571">
          MARSH FARM PUMP
        </text>
        <text x="1360" y="571" textAnchor="end">
          REV C
        </text>
      </g>
    </Ground>
    <Ground size={[390, 60]} lines={TOP} dots={[]} holes={[]} edge="top" />
    <Ground size={[390, 60]} lines={FOOT} dots={[]} holes={[]} edge="foot" />
    {children}
  </div>
);

export default PumpBoard;
