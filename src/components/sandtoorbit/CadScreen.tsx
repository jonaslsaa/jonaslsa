import type { FC, KeyboardEvent, PointerEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDemo } from "./demo";
import { useMedia, useOnScreen, useReducedMotion } from "./hooks";
import s from "./sand.module.css";

// Everything here comes out of the program itself: the places before and after, the loose wires that
// are left at each step, the copper, where a track goes when it's pulled, and the sentence about it.
// Lengths are hundredths of a millimetre.
type Point = [number, number];
type Box = [number, number, number, number];
type Seg = [
  layer: number,
  wide: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
];
type Net = number | null;
type Pull = {
  says?: string;
  gone?: number[];
  new?: [...Seg, Net][];
  no?: string;
};
type Part = {
  n: string;
  v: string;
  o: number;
  b: Box;
  p: [
    x: number,
    y: number,
    w: number,
    h: number,
    round: number,
    hole: number,
    net: Net
  ][];
  at: Point;
  was: [x: number, y: number, turned: number];
  t: [Point, Point, Point, Point];
};
type Wire = {
  net: Net;
  t: number[];
  d: Point;
  says: string;
  pulls: Record<string, Pull>;
};
type Symbol = {
  i: number;
  lo: Point;
  hi: Point;
  l: Point[][];
  n: string;
  k: number;
};
type Board = {
  size: string;
  box: Point;
  nets: [name: string, kind: string, pins: number][];
  parts: Part[];
  first: Box[];
  loose: Box[];
  steps: number[][];
  segs: Seg[];
  vias: [x: number, y: number, wide: number, hole: number, net: Net][];
  wires: Wire[];
  check: [string[], string[]];
  total: string;
  long: number[];
  sheet: {
    size: Point;
    wires: [number, Point[]][];
    dots: [number, Point][];
    tags: [number, Point, Point][];
    parts: Symbol[];
  };
};
/** What the pointer is on. A track says its net itself. */
type Over = { wire?: number; net?: number; part?: number };

const FILE = "/sand-to-orbit/cad/light-link.json";
const MOVE = 1200; // ms until the parts stand in their places
const LAY = 105; // ms for each wire
const REACH = 12; // the furthest pull, in half millimetres

const path = (points: Point[]) =>
  `M${points.map((q) => q.join(" ")).join("L")}`;
const long = ([, , a, b, c, d]: Seg) => Math.hypot(c - a, d - b);
const number = (text: string | undefined) =>
  text === undefined ? undefined : Number(text);

/** The name of a symbol, beside it or in it, as the program puts it. */
const SymbolName: FC<{ of: Symbol }> = ({ of: { lo, hi, l, n, k } }) => {
  const [x, y] = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
  if (k)
    return (
      <text x={x} y={y + 0.8} textAnchor="middle">
        {n}
      </text>
    );
  const ink = l.flat();
  if (hi[1] - lo[1] > hi[0] - lo[0])
    return (
      <text x={Math.max(hi[0], ...ink.map((q) => q[0])) + 0.35} y={y + 0.3}>
        {n}
      </text>
    );
  return (
    <text
      x={x}
      y={Math.min(lo[1], ...ink.map((q) => q[1])) - 0.6}
      textAnchor="middle"
    >
      {n}
    </text>
  );
};

const Schematic: FC<{ board: Board; net: Net; part?: number }> = ({
  board: { sheet, nets },
  net: lit,
  part,
}) => (
  <svg
    viewBox={`1 1 ${sheet.size[0] + 1.5} ${sheet.size[1] - 1}`}
    className={s.cadPaper}
    aria-hidden
  >
    {sheet.wires.map(([net, points], i) => (
      <g key={i} data-net={net} data-lit={net === lit}>
        <path d={path(points)} className={s.cadGrip} />
        <path d={path(points)} />
      </g>
    ))}
    {sheet.dots.map(([net, [x, y]], i) => (
      <g key={i} data-lit={net === lit}>
        <circle cx={x} cy={y} r="0.3" />
      </g>
    ))}
    {sheet.tags.map(([net, [x, y], [ox, oy]], i) => {
      const [ex, ey] = [x + ox * 0.9, y + oy * 0.9];
      const ground = nets[net]?.[1] === "Ground";
      return (
        <g key={i} data-net={net} data-lit={net === lit}>
          <path d={`M${x} ${y}L${ex} ${ey}`} />
          {ground ? (
            [0.8, 0.5, 0.2].map((half, k) => {
              const [cx, cy] = [ex + ox * 0.35 * k, ey + oy * 0.35 * k];
              return (
                <path
                  key={k}
                  d={`M${cx - oy * half} ${cy + ox * half}L${cx + oy * half} ${
                    cy - ox * half
                  }`}
                />
              );
            })
          ) : (
            <path
              d={`M${ex} ${ey}a.25 .25 0 1 0 ${ox * 0.5} ${
                oy * 0.5
              }a.25 .25 0 1 0 ${-ox * 0.5} ${-oy * 0.5}`}
            />
          )}
        </g>
      );
    })}
    {sheet.parts.map((g) => (
      <g
        key={g.i}
        data-part={g.i}
        data-lit={part === g.i}
        className={s.cadSymbol}
      >
        <rect
          x={g.lo[0]}
          y={g.lo[1]}
          width={g.hi[0] - g.lo[0]}
          height={g.hi[1] - g.lo[1]}
        />
        {g.l.map((l, i) => (
          <path key={i} d={path(l)} />
        ))}
        <SymbolName of={g} />
      </g>
    ))}
  </svg>
);

/** One piece of copper. While it's being laid it grows from its start. */
const Copper: FC<{ seg: Seg; late?: number; takes?: number }> = ({
  seg: [, wide, x1, y1, x2, y2],
  late,
  takes,
}) => (
  <line
    {...{ x1, y1, x2, y2 }}
    pathLength={1}
    strokeWidth={wide}
    style={
      late === undefined
        ? undefined
        : { animationDelay: `${late}ms`, animationDuration: `${takes}ms` }
    }
  />
);

/**
 * The board program on the bench computer. By itself, once, it puts the parts in their places and
 * lays every wire. Then one can point at a track, pull it, or have it all laid again.
 */
const CadScreen: FC = () => {
  const calm = useReducedMotion();
  const small = useMedia("(max-width: 899px)");
  const { ref, near, visible } = useOnScreen<HTMLDivElement>();
  const [board, setBoard] = useState<Board | null>(null);
  const [placed, setPlaced] = useState(false);
  const [laid, setLaid] = useState(-1); // wires so far; -1 while the parts haven't arrived
  const [over, setOver] = useState<Over>({});
  const [held, setHeld] = useState<number | null>(null);
  const [pull, setPull] = useState<{ wire: number; by: number } | null>(null);
  const [said, setSaid] = useState<string[] | null>(null);
  const [made, setMade] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const drag = useRef<{
    wire: number;
    x: number;
    y: number;
    from: number;
  } | null>(null);

  useEffect(() => {
    if (!near) return;
    let gone = false;
    void fetch(FILE)
      .then((r) => (r.ok ? (r.json() as Promise<Board>) : null))
      .then((b) => {
        if (!gone) setBoard(b);
      })
      .catch(() => null);
    return () => {
      gone = true;
    };
  }, [near]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);

  const all = board?.wires.length ?? 0;
  const done = calm && laid < 0 && !placed ? all : laid; // calm: it's finished from the start
  const there = placed || calm;
  const finished = done === all && !!board;
  const layOut = () => {
    if (!board) return;
    stop();
    setSaid(null);
    setMade(false);
    setPull(null);
    setHeld(null);
    if (calm) return;
    const after = (ms: number, act: () => void) =>
      timers.current.push(setTimeout(act, ms));
    setLaid(-1);
    // From the start again, if it has been laid before.
    const pause = placed ? 900 : 0;
    setPlaced(false);
    after(pause, () => setPlaced(true));
    for (let i = 0; i <= all; i++)
      after(pause + MOVE + i * LAY, () => setLaid(i));
  };
  const hands = useDemo(visible && !!board, [
    [0, layOut],
    [MOVE + all * LAY, () => undefined],
  ]);

  const wire = held ?? over.wire;
  const now = pull && pull.wire === wire ? pull : null;
  /** The pull the program allowed that is nearest to where the hand is. */
  const reach = (w: Wire, by: number) => {
    for (let k = by; k !== 0; k -= Math.sign(k)) if (w.pulls[k]?.new) return k;
    return 0;
  };
  const shape = pull && board?.wires[pull.wire]?.pulls[pull.by];
  const net =
    wire !== undefined ? board?.wires[wire]?.net ?? null : over.net ?? null;

  const facts = () => {
    if (!board) return "";
    if (made) return "Another one lies beside it on the table.";
    const w = wire === undefined ? undefined : board.wires[wire];
    if (w) {
      const name = w.net === null ? "" : board.nets[w.net]?.[0] ?? "";
      return `${name}   ${(now && w.pulls[now.by]?.says) ?? w.says}`;
    }
    if (over.net !== undefined) {
      const [name, , pins] = board.nets[over.net] ?? ["", "", 0];
      return `${name}   ${pins} pins`;
    }
    const part = over.part === undefined ? undefined : board.parts[over.part];
    if (part) return `${part.n}   ${part.v}`;
    return done > 0
      ? `${board.total}${board.long[done] ?? 0} mm of track`
      : `${board.parts.length} parts, no copper yet`;
  };

  const find = (e: { target: EventTarget }): Over => {
    const at = e.target instanceof Element ? e.target : null;
    const on = (what: string) =>
      number(
        at?.closest<SVGElement>(`[data-${what}]`)?.dataset[what] || undefined
      );
    const w = on("wire");
    if (w !== undefined) return { wire: w };
    const part = on("part");
    if (part !== undefined) return { part };
    const n = on("net");
    return n === undefined ? {} : { net: n };
  };
  const take = (e: PointerEvent<SVGSVGElement>) => {
    hands();
    setSaid(null);
    setMade(false);
    const { wire: w } = find(e);
    if (w === undefined || !finished) return setHeld(null);
    setHeld(w);
    setOver({ wire: w });
    drag.current = {
      wire: w,
      x: e.clientX,
      y: e.clientY,
      from: pull?.wire === w ? pull.by : 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    const w = d && board?.wires[d.wire];
    if (!w) {
      const next = find(e);
      if (
        next.wire !== over.wire ||
        next.net !== over.net ||
        next.part !== over.part
      )
        setOver(next);
      return;
    }
    const scale = board.box[0] / e.currentTarget.getBoundingClientRect().width;
    const way =
      ((e.clientX - d.x) * w.d[0] + (e.clientY - d.y) * w.d[1]) * scale;
    const by = reach(
      w,
      Math.max(-REACH, Math.min(REACH, d.from + Math.round(way / 50)))
    );
    if (by !== (pull?.wire === d.wire ? pull.by : 0))
      setPull(by ? { wire: d.wire, by } : null);
  };
  const letGo = () => {
    drag.current = null;
  };
  const byKey = (e: KeyboardEvent) => {
    if (!finished) return;
    const along = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const across = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (e.key === "Escape") setHeld(null);
    if (!along && (!across || held === null)) return;
    e.preventDefault();
    hands();
    setSaid(null);
    setMade(false);
    if (along) {
      setOver({});
      return setHeld(
        held === null ? (along > 0 ? 0 : all - 1) : (held + along + all) % all
      );
    }
    const w = held === null ? undefined : board?.wires[held];
    if (!w || held === null || !across) return;
    // The next place the program allows, that way.
    let by = (pull?.wire === held ? pull.by : 0) + across;
    while (by && Math.abs(by) <= REACH && !w.pulls[by]?.new) by += across;
    if (Math.abs(by) <= REACH) setPull(by ? { wire: held, by } : null);
  };

  const starts = useMemo(
    () =>
      board?.wires.map((w) => {
        const total = w.t.reduce((sum, i) => {
          const seg = board.segs[i];
          return sum + (seg ? long(seg) : 0);
        }, 0);
        let sofar = 0;
        return w.t.map((i) => {
          const seg = board.segs[i];
          const mine = seg ? (long(seg) / total) * LAY * 1.6 : 0;
          sofar += mine;
          return [sofar - mine, mine] as const;
        });
      }),
    [board]
  );
  const missing = !board
    ? []
    : done < 0
    ? there
      ? []
      : board.first
    : (board.steps[done] ?? []).flatMap((i) => {
        const l = board.loose[i];
        return l ? [l] : [];
      });
  const left = done < 0 ? board?.first.length ?? 0 : missing.length;
  const names = (there ? 1 : 0) + (small ? 2 : 0);

  const copper = (back: boolean) =>
    board?.wires.map((w, i) =>
      i >= done ? null : (
        <g
          key={i}
          data-back={back}
          data-lit={net !== null && w.net === net}
          data-held={wire === i}
          data-new={!calm && !finished && i === done - 1}
        >
          {w.t.map((t, k) => {
            const seg = board.segs[t];
            const [late, takes] = starts?.[i]?.[k] ?? [];
            return seg &&
              (seg[0] !== 0) === back &&
              !shape?.gone?.includes(t) ? (
              <Copper key={t} seg={seg} late={late} takes={takes} />
            ) : null;
          })}
        </g>
      )
    );
  const pulled = (back: boolean) =>
    shape?.new
      ?.filter(([layer]) => (layer !== 0) === back)
      .map(([layer, wide, a, b, c, d, n], i) => (
        <g
          key={`p${i}`}
          data-back={back}
          data-lit={net !== null && n === net}
          data-held={n === net}
        >
          <Copper seg={[layer, wide, a, b, c, d]} />
        </g>
      ));

  return (
    <div
      ref={ref}
      className={s.cadScreen}
      onPointerLeave={() => setOver({})}
      data-ready={!!board}
    >
      <p className={s.cadTop}>
        <span>Light link</span>
        <span data-warn={left > 0}>
          {!board
            ? ""
            : left === 0
            ? "All wires are laid"
            : `${left} ${left === 1 ? "wire" : "wires"} missing`}
        </span>
        <span>{board?.size}</span>
      </p>
      <div className={s.cadViews}>
        <div onPointerMove={(e) => setOver(find(e))}>
          {board && <Schematic board={board} net={net} part={over.part} />}
          {said && (
            <div className={s.cadBox} role="status">
              {said.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
        </div>
        <div>
          {board && (
            <svg
              viewBox={`-20 -20 ${board.box[0] + 40} ${board.box[1] + 40}`}
              className={s.cadBoard}
              data-calm={calm}
              tabIndex={0}
              role="application"
              aria-label="The circuit board Light link. The left and right arrow keys go from track to track, up and down pull the track."
              onPointerDown={take}
              onPointerMove={move}
              onPointerUp={letGo}
              onPointerCancel={letGo}
              onKeyDown={byKey}
            >
              <rect width={board.box[0]} height={board.box[1]} />
              {copper(true)}
              {pulled(true)}
              {copper(false)}
              {pulled(false)}
              {done >= 0 &&
                board.vias
                  .filter(([x, y]) =>
                    board.wires.slice(0, done).some((w) =>
                      w.t.some((t) => {
                        const [, , a, b, c, d] = board.segs[t] ?? [];
                        return (a === x && b === y) || (c === x && d === y);
                      })
                    )
                  )
                  .map(([x, y, wide, hole, n], i) => (
                    <g
                      key={i}
                      className={s.cadPad}
                      data-lit={net !== null && n === net}
                    >
                      <circle cx={x} cy={y} r={wide / 2} />
                      <circle
                        cx={x}
                        cy={y}
                        r={hole / 2}
                        className={s.cadHole}
                      />
                    </g>
                  ))}
              {board.parts.map(({ n, o, b, p, at, was }, i) => (
                <g
                  key={i}
                  data-part={i}
                  data-lit={over.part === i}
                  className={s.cadPart}
                  style={{
                    transformOrigin: `${at[0]}px ${at[1]}px`,
                    transform: there
                      ? "none"
                      : `translate(${was[0]}px, ${was[1]}px) rotate(${was[2]}deg)`,
                  }}
                >
                  {o ? (
                    <circle cx={at[0]} cy={at[1]} r={b[2] / 2} />
                  ) : (
                    <rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} />
                  )}
                  {p.map(([x, y, w, h, round, hole, pin], k) => (
                    <g
                      key={k}
                      className={s.cadPad}
                      data-lit={net !== null && pin === net}
                      data-free={pin === null}
                    >
                      {k === 0 && p.length > 2 && (
                        <rect
                          x={x - w / 2 - 28}
                          y={y - h / 2 - 28}
                          width={w + 56}
                          height={h + 56}
                          className={s.cadFirst}
                        />
                      )}
                      <rect
                        x={x - w / 2}
                        y={y - h / 2}
                        width={w}
                        height={h}
                        rx={round ? Math.min(w, h) / 2 : 0}
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r={hole / 2}
                        className={s.cadHole}
                      />
                    </g>
                  ))}
                  <title>{n}</title>
                </g>
              ))}
              {missing.map(([x1, y1, x2, y2], i) => (
                <line key={i} {...{ x1, y1, x2, y2 }} className={s.cadLoose} />
              ))}
              {board.parts.map(({ n, t }, i) => {
                const q = t[names] ?? t[1];
                return (
                  <text
                    key={`${i}${names}`}
                    x={q[0]}
                    y={q[1]}
                    data-lit={over.part === i}
                  >
                    {n}
                  </text>
                );
              })}
              {finished &&
                board.wires.map((w, i) => (
                  <g
                    key={i}
                    data-wire={i}
                    data-held={held === i}
                    className={s.cadGrips}
                  >
                    {(pull?.wire === i && shape?.new
                      ? [
                          ...w.t.filter((t) => !shape.gone?.includes(t)),
                          ...shape.new.filter((q) => q[6] === w.net),
                        ]
                      : w.t
                    ).map((t, k) => {
                      const q = typeof t === "number" ? board.segs[t] : t;
                      return (
                        q && (
                          <line
                            key={k}
                            x1={q[2]}
                            y1={q[3]}
                            x2={q[4]}
                            y2={q[5]}
                          />
                        )
                      );
                    })}
                  </g>
                ))}
            </svg>
          )}
        </div>
      </div>
      <div className={s.cadLines}>
        <output>{facts()}</output>
        <div>
          <button
            type="button"
            onClick={() => {
              hands();
              layOut();
            }}
          >
            Lay out
          </button>
          <button
            type="button"
            aria-pressed={!!said}
            onClick={() => {
              hands();
              setMade(false);
              setHeld(null);
              const found = board?.check[left > 0 ? 0 : 1] ?? [];
              setSaid(
                said
                  ? null
                  : found.length
                  ? found
                  : ["Nothing is wrong with this board."]
              );
            }}
          >
            Check
          </button>
          <button
            type="button"
            onClick={() => {
              hands();
              setHeld(null);
              setSaid(
                left > 0
                  ? [
                      `${left} wires are still loose. The new board will have them loose too.`,
                    ]
                  : null
              );
              setMade(left === 0);
            }}
          >
            Make
          </button>
        </div>
        <p>
          {small
            ? "Tap a track, then pull it"
            : held === null
            ? "Point at a track   Drag it to pull it"
            : "Drag to pull it"}
        </p>
      </div>
    </div>
  );
};

export default CadScreen;
