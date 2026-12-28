import type { FC, PointerEvent } from "react";
import { useEffect, useRef } from "react";
import { Caption } from "./figures";
import { useFrames, useOnScreen, useReducedMotion } from "./hooks";
import { useDemo } from "./demo";
import s from "./sand.module.css";

// A flip-dot board: every dot is a disc that is yellow on one side and turns over with a click.
const [COLS, ROWS] = [84, 38];
const FLIP = 0.09; // seconds for one disc to turn over
const BEAT = 1 / 11; // seconds between two pictures, so that every disc has come to rest before the next
const SWEEP = 0.011; // seconds the next column waits when the scene changes
const HAND = 1.4; // seconds a disc stays as a hand left it
const FACES = 25; // drawings of one disc, from black over its edge to yellow

const art = (text: string) => text.split("|");
const [FULL, SIDES, END] = ["..#######..", "###.....###", "###........"];
const ROUND_TOP = [FULL, ".#########.", "####...####", SIDES];
const ROUND_FOOT = [...ROUND_TOP].reverse();
const LETTERS: Record<string, string[]> = {
  C: [...ROUND_TOP, ...Array<string>(7).fill(END), ...ROUND_FOOT],
  O: [...ROUND_TOP, ...Array<string>(7).fill(SIDES), ...ROUND_FOOT],
  G: [
    ...ROUND_TOP,
    ...[END, END, END, "###...#####", "###...#####", SIDES, SIDES],
    ...ROUND_FOOT,
  ],
  S: [
    ...ROUND_TOP,
    ...[END, "#####......", ".########..", "..########.", "......#####"],
    ...["........###", "........###"],
    ...ROUND_FOOT,
  ],
  M: [
    ...art(
      "###.......###|####.....####|#####...#####|######.######|###.#####.###|###..###..###|###...#...###"
    ),
    ...Array<string>(8).fill("###.......###"),
  ],
  I: Array<string>(15).fill("###"),
  N: art(
    "###.....###|###.....###|####....###|#####...###|#####...###|######..###|###.###.###|###.###.###|###.###.###|###..######|###...#####|###...#####|###....####|###.....###|###.....###"
  ),
};
const DIGITS = [
  ".#####.|#######|##...##|##...##|##...##|##...##|##...##|##...##|##...##|#######|.#####.",
  "...##..|..###..|.####..|...##..|...##..|...##..|...##..|...##..|...##..|.######|.######",
  ".#####.|#######|##...##|.....##|....###|...###.|..###..|.###...|###....|#######|#######",
  ".#####.|#######|##...##|.....##|..####.|..####.|.....##|.....##|##...##|#######|.#####.",
  "....##.|...###.|..####.|.##.##.|##..##.|##..##.|#######|#######|....##.|....##.|....##.",
  "#######|#######|##.....|##.....|######.|#######|.....##|.....##|##...##|#######|.#####.",
  ".#####.|#######|##.....|##.....|######.|#######|##...##|##...##|##...##|#######|.#####.",
  "#######|#######|.....##|....##.|....##.|...##..|...##..|..##...|..##...|..##...|..##...",
  ".#####.|#######|##...##|##...##|.#####.|.#####.|##...##|##...##|##...##|#######|.#####.",
  ".#####.|#######|##...##|##...##|##...##|#######|.######|.....##|.....##|#######|.#####.",
].map(art);
const ROCKET = art(
  ".....#.....|....###....|....###....|...#####...|...#####...|..#######..|..#######..|..##...##..|..#.....#..|..#.....#..|..##...##..|..#######..|..#######..|..#######..|..#.#.#.#..|..#######..|..#######..|.#########.|###########|####.#.####|##..###..##"
);
const SATELLITE = art(
  "............#............|####.####..###..####.####|####.####.#####.####.####|####.######.#.######.####|####.####.#####.####.####|####.####..###..####.####|............#............|..........#####.........."
);
const DISH = art("#.....#|##...##|.#####.|..###..|...#...|..###..");
const noise = (x: number, y: number, z = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const smooth = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const ease = (v: number) => v * v * (3 - 2 * v);
  const [u, v] = [ease(x - i), ease(y - j)];
  return (
    (noise(i, j) * (1 - u) + noise(i + 1, j) * u) * (1 - v) +
    (noise(i, j + 1) * (1 - u) + noise(i + 1, j + 1) * u) * v
  );
};
const sprite = (rows: string[], x: number, y: number) =>
  rows[Math.round(y)]?.[Math.round(x)] === "#";
const inside = (rows: string[], x: number, y: number) =>
  y >= 0 && y < rows.length && x >= 0 && x < (rows[0]?.length ?? 0);

const words = new Set<number>();
["COMING", "SOON"].forEach((word, line) => {
  const letters = [...word].map((c) => LETTERS[c] ?? []);
  const wide = letters.reduce((w, l) => w + (l[0]?.length ?? 0) + 3, -3);
  let left = Math.floor((COLS - wide) / 2);
  for (const l of letters) {
    l.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === "#") words.add((2 + line * 19 + y) * COLS + left + x);
      })
    );
    left += (l[0]?.length ?? 0) + 3;
  }
});

type Scene = { secs: number; on: (x: number, y: number, t: number) => boolean };
const title: Scene = { secs: 5, on: (x, y) => words.has(y * COLS + x) };

// Three, two, one, and the picture follows the rocket up.
const PUFFS = Array.from({ length: 12 }, (_, i) => ({
  way: (i % 2 ? 1 : -1) * (3 + i * 2.7),
  size: 3.2 + noise(i, 2) * 3.4,
}));
const launch: Scene = {
  secs: 8,
  on: (x, y, t) => {
    const burn = t - 2.4;
    const up = burn > 0.5 ? 3.4 * (burn - 0.5) ** 2 : 0;
    const camera = Math.max(0, up - 9);
    const leaving = Math.max(0, t - 6.6);
    const top = 14 - Math.min(9, up) - 34 * leaving ** 2;
    if (inside(ROCKET, x - 37, y - top)) {
      if (sprite(ROCKET, x - 37, y - top)) return true;
      if (y - top < 17) return false;
    }
    const below = y - top - 20.5;
    if (burn > 0 && below >= 0) {
      const long = 5 + Math.min(7, up) + noise(x, 0, Math.floor(t * 14)) * 3.5;
      if (below < long && Math.abs(x - 42) <= 3.4 - (below / long) * 2.6)
        return true;
    }
    const ground = 35 + camera;
    if (burn > 0 && y < ground) {
      const out = 1 - Math.exp(-burn * 1.3);
      for (const p of PUFFS) {
        const r = p.size * Math.min(1, burn * 0.9);
        if (Math.hypot(x - 42 - p.way * out, y - ground + r * 0.55) < r)
          return true;
      }
    }
    if (Math.round(ground) === y) return true;
    if (y > ground) return (x + y) % 4 === 0;
    // The tower it stood at.
    const tall = y - camera;
    if (x >= 25 && x <= 30 && tall >= 8)
      return x === 25 || x === 30 || [0, 5].includes((x + tall) % 5 | 0);
    if (Math.round(tall) === 18 && x > 30 && x < 38) return burn < 0.2;
    const count = DIGITS[3 - Math.floor(t / 0.8)];
    if (t < 2.4 && count && inside(count, x - 60, y - 14))
      return sprite(count, x - 60, y - 14);
    return noise(x, Math.round(y - camera * 0.6), 9) > 0.99;
  },
};

// The town in the evening: the lights go on, and the tank at the farm fills up.
const HOUSES = [
  // left, right, top of the wall, height of the roof
  [27, 37, 25, 5],
  [39, 53, 21, 0],
  [55, 61, 15, 9],
  [63, 74, 25, 5],
  [76, 82, 28, 3],
] as const;
const town: Scene = {
  secs: 9,
  on: (x, y, t) => {
    if (y >= 34) return y === 34 || (x + y * 2) % 5 === 0;
    // The tank on its legs, with the water rising inside.
    if (x >= 3 && x <= 21) {
      const roof = 7 - Math.floor((9 - Math.abs(x - 12)) / 2);
      if (y === roof || (y === 7 && x > 3 && x < 21)) return true;
      if (y >= 7 && y <= 20) {
        if (x === 4 || x === 20 || y === 20) return true;
        const level = 19 - Math.min(11, t * 1.5);
        return x > 5 && x < 19 && y > level && y < 19;
      }
      if (y > 20)
        return [5, 6, 18, 19].includes(x) || (y === 27 && x < 19 && x > 5);
    }
    for (const [i, [a, b, top, roof]] of HOUSES.entries()) {
      if (x < a || x > b || y < top - roof) continue;
      const middle = (a + b) / 2;
      const slope = top - roof + (Math.abs(x - middle) * roof) / (b - middle);
      if (y < slope) continue;
      if (y < top) return y < slope + 1.2;
      if (x === a || x === b || y === top) return true;
      // Windows, three dots wide, each with its own time to go on.
      const [column, row] = [(x - a - 2) % 4, (y - top - 2) % 5];
      if (x < a + 2 || x > b - 2 || column > 1 || row > 2 || y > 32)
        return false;
      const window = Math.floor((x - a - 2) / 4) + (y - top > 6 ? 5 : 0);
      return t > 0.8 + noise(i, window, 3) * 5.5;
    }
    // The moon comes up behind it.
    if (Math.hypot(x - 45, y - (17 - Math.min(9, t * 1.6))) < 4.6)
      return Math.hypot(x - 47, y - (16 - Math.min(9, t * 1.6))) > 3.9;
    return y < 20 && noise(x, y, 5) > 0.985;
  },
};

// Once over the ground station, which can only hear it while it's up there.
const pass: Scene = {
  secs: 9,
  on: (x, y, t) => {
    const [cx, cy, earth] = [42, 108, 80];
    const from = Math.hypot(x - cx, y - cy);
    const a = -0.6 + (t / 9) * 1.2;
    const [sx, sy] = [cx + Math.sin(a) * 99, cy - Math.cos(a) * 99];
    const [dx, dy] = [x - Math.round(sx) + 12, y - Math.round(sy) + 4];
    if (inside(SATELLITE, dx, dy)) return sprite(SATELLITE, dx, dy);
    if (inside(DISH, x - 39, y - 23)) return sprite(DISH, x - 39, y - 23);
    if (Math.abs(a) < 0.36 && from > earth + 1.5) {
      const ring = Math.hypot(x - sx, y - sy);
      const far = Math.hypot(42 - sx, 23 - sy);
      const aim =
        ((x - sx) * (42 - sx) + (y - sy) * (23 - sy)) / Math.max(1, ring * far);
      if (aim > 0.9 && ring > 6 && ring < far - 1)
        return (ring - t * 9 + 90) % 5 < 1.1;
    }
    if (from <= earth) {
      if (from > earth - 1) return true;
      const along = Math.atan2(x - cx, cy - y) * earth + t * 2.2 + 60;
      const land = smooth(along / 11 + 3, (earth - from) / 6 + 40) > 0.5;
      return land || (x + y * 2) % 5 === 0;
    }
    return y < 22 && noise(x, y, 5) > 0.988;
  },
};
const SCENES = [title, launch, title, town, title, pass];
const ROUND = SCENES.reduce((sum, x) => sum + x.secs, 0);

const wanted = (x: number, y: number, now: number) => {
  if (now < x * SWEEP) return false;
  let t = (now - x * SWEEP) % ROUND;
  for (const scene of SCENES) {
    // A bar of yellow runs ahead of every new picture.
    // Behind it the whole board shows the same moment.
    if (t < scene.secs) return t < 0.12 || scene.on(x, y, t + x * SWEEP);
    t -= scene.secs;
  }
  return false;
};

const FlipBoard: FC = () => {
  const calm = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef({
    now: 0,
    beat: 0,
    cell: 0,
    faces: null as HTMLCanvasElement | null,
    turned: new Float32Array(COLS * ROWS), // 0 black, 1 yellow, between: on its way
    aim: new Uint8Array(COLS * ROWS),
    hand: new Float32Array(COLS * ROWS), // until when a hand has turned it over
  });

  const dot = (g: CanvasRenderingContext2D, i: number) => {
    const { cell, turned, faces } = board.current;
    if (!faces) return;
    const face = Math.round((turned[i] ?? 0) * (FACES - 1)) * cell;
    const [x, y] = [(i % COLS) * cell, Math.floor(i / COLS) * cell];
    g.drawImage(faces, face, 0, cell, cell, x, y, cell, cell);
  };

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d", { alpha: false });
    if (!c || !g) return;
    const b = board.current;
    if (calm)
      for (let i = 0; i < COLS * ROWS; i++)
        b.turned[i] = b.aim[i] = words.has(i) ? 1 : 0;
    const fit = () => {
      const cell = Math.max(
        4,
        Math.round((c.clientWidth * Math.min(3, devicePixelRatio)) / COLS)
      );
      if (cell === b.cell) return;
      b.cell = cell;
      const faces = document.createElement("canvas");
      faces.width = cell * FACES;
      faces.height = cell;
      const f = faces.getContext("2d");
      if (!f) return;
      f.fillStyle = "#080b09";
      f.fillRect(0, 0, faces.width, cell);
      for (let k = 0; k < FACES; k++) {
        const v = k / (FACES - 1);
        const lean = Math.abs(Math.cos(v * Math.PI));
        const r = cell * 0.44;
        f.save();
        f.translate((k + 0.5) * cell, cell / 2);
        f.rotate(Math.PI / 4);
        f.beginPath();
        f.ellipse(0, 0, Math.max(r * lean, r * 0.13), r, 0, 0, Math.PI * 2);
        f.fillStyle =
          v > 0.5
            ? `hsl(${48 - 7 * (1 - lean)} 94% ${40 + 19 * lean}%)`
            : "#1b221f";
        f.fill();
        f.restore();
      }
      b.faces = faces;
      c.width = cell * COLS;
      c.height = cell * ROWS;
      for (let i = 0; i < COLS * ROWS; i++) dot(g, i);
    };
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(c);
    return () => {
      watcher.disconnect();
      b.cell = 0;
    };
  }, [calm]);

  useFrames(visible && !calm, (dt) => {
    const g = canvas.current?.getContext("2d", { alpha: false });
    const b = board.current;
    if (!g || !b.cell) return;
    b.now += dt;
    b.beat += dt;
    if (b.beat >= BEAT) {
      b.beat %= BEAT;
      for (let i = 0; i < COLS * ROWS; i++) {
        const lit = wanted(i % COLS, Math.floor(i / COLS), b.now);
        b.aim[i] = lit !== (b.hand[i] ?? 0) > b.now ? 1 : 0;
      }
    }
    const step = dt / FLIP;
    for (let i = 0; i < COLS * ROWS; i++) {
      const [v, to] = [b.turned[i] ?? 0, b.aim[i] ?? 0];
      if (v === to) continue;
      b.turned[i] = v < to ? Math.min(to, v + step) : Math.max(to, v - step);
      dot(g, i);
    }
  });

  const hands = useDemo(
    visible,
    Array.from({ length: 40 }, (_, i): [number, () => void] => [
      2500 + i * 28,
      () => brush(6 + i * 1.85, 19 + Math.sin(i / 5) * 11),
    ])
  );
  const stroke = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    hands();
    brush(
      ((e.clientX - box.left) / box.width) * COLS - 0.5,
      ((e.clientY - box.top) / box.height) * ROWS - 0.5
    );
  };
  const brush = (x: number, y: number) => {
    const b = board.current;
    const reach = 2.6;
    for (let j = Math.ceil(y - reach); j <= y + reach; j++)
      for (let i = Math.ceil(x - reach); i <= x + reach; i++)
        if (
          i >= 0 &&
          j >= 0 &&
          i < COLS &&
          j < ROWS &&
          Math.hypot(i - x, j - y) < reach
        )
          b.hand[j * COLS + i] = b.now + HAND;
  };

  return (
    <figure className={`${s.plate} ${s.bleed}`}>
      <div ref={ref} className={s.soonBoard}>
        <canvas
          ref={canvas}
          width={COLS * 8}
          height={ROWS * 8}
          onPointerMove={stroke}
          onPointerDown={stroke}
          role="img"
          aria-label="A board of yellow dots that says Coming soon. In between, a rocket takes off, the lights of a small town go on, and a satellite passes over the Earth"
        />
      </div>
      <Caption n={32}>
        3,192 dots that turn over one by one.{" "}
        {calm ? "" : "Run your finger across them."}
      </Caption>
    </figure>
  );
};

export default FlipBoard;
