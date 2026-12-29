import type { CSSProperties, FC, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { useFrames, useMedia } from "./hooks";
import { STILL, townLight, type Picture } from "./townLight";
import { wide, tall, type TownMap } from "./townMap";
import s from "./sand.module.css";

/** What the town is doing. `Town` moves it on, and this only shows it. */
export type TownState = {
  level: number; // of the water, 0 to 1
  heard: number; // what the dial last heard of it
  call: number; // seconds since the last radio message
  turn: number; // of the pump's wheel, in degrees
  over: boolean; // water is running over the rim
};

const folder = "/sand-to-orbit/town";
const TRAVEL = 1.1; // the same as in Town
const [ON, OFF] = [0.5, 0.2]; // how much must be in view for the lights to come on, and to go out
const [COMES, GOES] = [3, 1]; // seconds that takes
const FARM = 0.36; // how far the lights have come when the pump house has its own
const LAST = 1.06; // the church clock is on
const REACH = 14; // pixels the eye moves at most; the nearest things shift by half of it

/** Where something lies, for the wide and for the tall picture. It shifts with its distance. */
const at = (pick: (m: TownMap) => number[]): CSSProperties => {
  const vars: Record<string, string | number> = {};
  for (const [side, map] of [
    ["w", wide],
    ["t", tall],
  ] as const) {
    const [x = 0, y = 0, near = 0, w = 0, h = 0] = pick(map);
    vars[`--${side}x`] = `${x * 100}%`;
    vars[`--${side}y`] = `${y * 100}%`;
    vars[`--${side}w`] = `${w * 100}%`;
    vars[`--${side}h`] = `${h * 100}%`;
    vars[`--${side}n`] = near - STILL;
  }
  return vars as CSSProperties;
};
const hand = (name: "lever" | "lightlever") =>
  at((m) => {
    const [x0, y0, x1, y1, near] = m.hands[name];
    return [x0, y0, near, x1 - x0, y1 - y0];
  });

// The room it needs is there before the picture is.
const shape = {
  "--w-shape": wide.size.join(" / "),
  "--t-shape": tall.size.join(" / "),
} as CSSProperties;

type Props = {
  state: RefObject<TownState>;
  step: number;
  on: boolean;
  lights: boolean;
  running: boolean;
  power: boolean;
  near: boolean;
  calm: boolean;
  press: () => void;
  pressLights: () => void;
  /** The farm has power now, or has lost it. */
  onPower: (on: boolean) => void;
  /** The town has left the page. */
  onGone: () => void;
};

const TownScene: FC<Props> = ({
  state,
  step,
  on,
  lights,
  running,
  power,
  near,
  calm,
  press,
  pressLights,
  onPower,
  onGone,
}) => {
  const small = useMedia("(max-width: 899px)");
  const touch = useMedia("(hover: none)");
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const needle = useRef<SVGGElement>(null);
  const picture = useRef<Picture | null>(null);
  const [ready, setReady] = useState(false);
  const pointer = useRef([0, 0]);
  const [inView, setInView] = useState(false);
  const shown = useRef({
    lit: 0,
    show: false, // enough of it is in view
    power: false,
    lights: true,
    on: true,
    step: 0,
    fade: 1,
    spill: 0,
    x: 0,
    y: 0,
    last: "",
    seen: "",
  });

  useEffect(() => {
    const element = canvas.current;
    if (!near || !element) return;
    let gone = false;
    const sharp = element.clientWidth * window.devicePixelRatio;
    const width = small ? 1080 : sharp > 1700 ? 2560 : 1440;
    const v = shown.current;
    townLight(element, folder, small ? "t" : "w", width)
      .then((made) => {
        if (gone || !made) return made?.end();
        picture.current = made;
        // The layers are as they were rendered: first step, both switches on. Who is looking at the
        // still picture already keeps its lights.
        const box = element.getBoundingClientRect();
        const here = box.top < window.innerHeight && box.bottom > 0;
        Object.assign(v, {
          step: 0,
          on: true,
          lights: true,
          last: "",
          seen: "",
        });
        if (here) v.lit = LAST;
        setReady(true);
      })
      .catch(() => null); // the still picture stays
    const lost = () => {
      picture.current = null;
      setReady(false);
    };
    element.addEventListener("webglcontextlost", lost);
    return () => {
      gone = true;
      element.removeEventListener("webglcontextlost", lost);
      picture.current?.end();
      picture.current = null;
      setReady(false);
    };
  }, [near, small]);

  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const watcher = new IntersectionObserver(([entry]) => {
      const here = !!entry?.isIntersecting;
      setInView(here);
      if (here || !entry) return;
      Object.assign(shown.current, { lit: 0, show: false });
      gone.current();
    });
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || calm || touch) return;
    const move = (e: PointerEvent) => {
      const box = root.current?.getBoundingClientRect();
      if (!box) return;
      pointer.current = [
        Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1)),
        Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1)),
      ];
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [inView, calm, touch]);

  const paint = (dt: number, now: number) => {
    const [v, p, c, box] = [
      state.current,
      picture.current,
      canvas.current,
      root.current?.getBoundingClientRect(),
    ];
    if (!v || !box) return;
    const q = shown.current;
    const { map } = p ?? {};

    // The lights come on when enough of the town is in view, and go out when little is left of it.
    // Where it's taller than the window, what counts is how much of the window it fills.
    const screen = window.innerHeight;
    const middle = (box.top + box.height / 2) / screen;
    const part =
      (Math.min(box.bottom, screen) - Math.max(box.top, 0)) /
      Math.min(box.height, screen);
    if (part >= ON) q.show = true;
    else if (part <= OFF) q.show = false;
    if (q.lights !== lights) {
      q.lights = lights;
      p?.put(lights ? "lightlever-on" : "lightlever");
      q.seen = "";
    }
    if (p) {
      const to = lights && (q.show || calm) ? LAST : 0;
      const step = dt * (to > q.lit ? LAST / COMES : LAST / GOES);
      q.lit = calm
        ? to
        : q.lit < to
        ? Math.min(to, q.lit + step)
        : Math.max(to, q.lit - step);
      // The pump has its own switch, so the light switch leaves it alone.
      const power = q.show && (q.power || q.lit >= FARM || !lights);
      if (power !== q.power) {
        q.power = power;
        onPower(power);
      }
    }

    // How far the eye has moved.
    const scrolled = Math.max(-1, Math.min(1, (middle - 0.5) * 1.6));
    const [toX = 0, toY = 0] = calm
      ? [0, 0]
      : touch
      ? [scrolled * 0.7, scrolled * 0.5]
      : [pointer.current[0], (pointer.current[1] ?? 0) * 0.4];
    const ease = 1 - Math.exp(-dt * (touch ? 14 : 5));
    q.x += (-toX * REACH - q.x) * ease;
    q.y += (-toY * REACH - q.y) * ease;
    if (calm) [q.x, q.y] = [0, 0];

    const style = root.current?.style;
    style?.setProperty("--eye-x", `${q.x.toFixed(2)}px`);
    style?.setProperty("--eye-y", `${q.y.toFixed(2)}px`);
    const by = (time: number) => (p && q.lit < time ? "0" : "1");
    style?.setProperty("--lit", by(0.87));
    style?.setProperty("--lit-farm", by(FARM));
    needle.current?.setAttribute("transform", `rotate(${-52 + v.heard * 104})`);
    const flash = (since: number) =>
      since < 0 ? 0 : Math.exp(-since * 3.2) * Math.min(1, since * 30);
    style?.setProperty("--sent", flash(v.call).toFixed(3));
    style?.setProperty("--came", flash(v.call - TRAVEL).toFixed(3));
    if (!p || !c || !map) return;

    if (q.on !== on) {
      q.on = on;
      p.put(on ? "lever-on" : "lever");
      q.seen = "";
    }
    if (q.step !== step) {
      q.step = step;
      q.fade = 0;
      q.last = "";
    }
    const changing = q.fade < 1;
    if (changing) {
      q.fade = calm ? 1 : Math.min(1, q.fade + dt / 0.8);
      const share = q.fade < 1 ? 1 - Math.exp(-dt * 7) : 1;
      for (let i = 1; i <= map.changes; i++) p.put(`step${step}-${i}`, share);
    }
    // Only what has changed is painted again.
    const spilled = q.spill;
    q.spill = calm
      ? 0
      : Math.min(1, Math.max(0, q.spill + (v.over ? dt / 0.5 : -dt / 0.8)));
    const water = Math.round(v.level * (map.levels - 1) * 40) / 40;
    // Five spokes, so the wheel looks the same after every 72 degrees.
    const wheel = Math.floor(((v.turn % 72) / 72) * map.wheels);
    const drop = q.spill > 0 ? Math.floor(now * 12) % map.spills : -1;
    const parts = [water, wheel, drop, q.spill].join();
    let fresh = changing || parts !== q.last;
    if (fresh) {
      q.last = parts;
      if (spilled > 0 || q.spill > 0) p.put("spill-none");
      const low = Math.min(map.levels - 1, Math.floor(water));
      p.put(`tank${step}-${low}`);
      p.put(`tank${step}-${low + 1}`, water - low);
      p.put(`spill-${drop}`, q.spill);
      p.put(`wheel-${wheel}`);
    }
    const width = Math.round(
      Math.min(small ? 1080 : 2560, c.clientWidth * window.devicePixelRatio)
    );
    if (c.width !== width) {
      c.width = width;
      c.height = Math.round((width * c.clientHeight) / c.clientWidth);
      fresh = true;
    }
    const flickers = q.lit > 0 && q.lit < LAST && !calm;
    const seen = [q.lit, q.x, q.y].map((n) => n.toFixed(2)).join();
    if (!fresh && !flickers && q.seen === seen) return;
    q.seen = seen;
    p.draw({ lit: q.lit, now, x: q.x, y: q.y });
  };
  useFrames(inView && !calm, paint);
  // With reduced motion nothing runs. It's painted once for each thing that changes.
  useEffect(() => {
    if (calm && near) paint(1, 0);
  });

  const alt = `A model of a town on the workshop bench, at dusk. In front is Marsh Farm with its water tower and pump. Behind it are a school, a church and a factory. Your workshop has its door open.${
    step > 1
      ? " There's an aerial on the tower and one on the workshop, and a dial shows how much water there is."
      : ""
  }`;
  return (
    <div ref={root} className={s.townModel} data-ready={ready} style={shape}>
      <picture>
        <source
          media="(max-width: 899px)"
          type="image/avif"
          srcSet={`${folder}/still-t-1080.avif`}
        />
        <source
          media="(max-width: 899px)"
          srcSet={`${folder}/still-t-1080.webp`}
        />
        <source type="image/avif" srcSet={`${folder}/still-w-1440.avif`} />
        <img
          src={`${folder}/still-w-1440.webp`}
          alt={alt}
          loading="lazy"
          decoding="async"
        />
      </picture>
      <canvas ref={canvas} className={s.townCanvas} aria-hidden />
      <i
        className={s.townGlow}
        style={at((m) => m.points.lamp)}
        data-on={running}
        aria-hidden
      />
      {(["cross0", "cross1"] as const).map((name, i) => (
        <i
          key={name}
          className={s.townGlow}
          style={at((m) => m.points[name])}
          data-crossing={i}
          aria-hidden
        />
      ))}
      {step > 1 && (
        <>
          <i
            className={s.townGlow}
            style={at((m) => m.points.farmbulb)}
            data-radio="sent"
            aria-hidden
          />
          <i
            className={s.townGlow}
            style={at((m) => m.points.shopbulb)}
            data-radio="came"
            aria-hidden
          />
          <svg
            viewBox="-50 -50 100 100"
            className={s.townNeedle}
            style={at(({ points: { needle: n }, needle: [right, up] }) => [
              n[0] - right * 1.35,
              n[1] - up * 1.35,
              n[2],
              right * 2.7,
              up * 2.7,
            ])}
            preserveAspectRatio="none"
            aria-hidden
          >
            <g ref={needle} transform="rotate(12)">
              <path d="M1.6 8L.7 -35L-.7 -35L-1.6 8Z" />
              <circle r="5" />
            </g>
          </svg>
        </>
      )}
      {/* On a phone they're small, so there are larger buttons below them. */}
      {(
        [
          ["lever", on, press, "pump"],
          ["lightlever", lights, pressLights, "lights"],
        ] as const
      ).map(([name, up, turn, what]) => (
        <button
          key={name}
          type="button"
          className={s.townHand}
          style={hand(name)}
          onClick={turn}
          data-show={ready && power}
          aria-label={`Turn the ${what} ${up ? "off" : "on"}`}
          aria-hidden={small}
          tabIndex={small ? -1 : undefined}
        />
      ))}
    </div>
  );
};

export default TownScene;
