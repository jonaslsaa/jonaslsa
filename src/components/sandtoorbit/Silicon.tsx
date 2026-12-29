import type { FC, PointerEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { Picture } from "./figures";
import { useFrames, useMedia, useOnScreen, useReducedMotion } from "./hooks";
import { BLOCKS, LOOKS } from "./siliconMap";
import s from "./sand.module.css";

const file = (i: number, small: boolean, kind: string) =>
  `/sand-to-orbit/silicon/${String(i).padStart(2, "0")}-${
    small ? 900 : 1920
  }.${kind}`;

/**
 * The bare processor. Fine lines on silicon split light, so its colours change with the angle. These are
 * pictures of it with the lamp a little further round each time, and this runs from one into the next.
 */
const Silicon: FC<{ lit: boolean[] }> = ({ lit }) => {
  const calm = useReducedMotion();
  const small = useMedia("(max-width: 899px)");
  const { ref, near, visible } = useOnScreen<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const looks = useRef<HTMLImageElement[]>([]);
  const lamp = useRef({ pointer: 0, eased: 0.5, drawn: -1 });
  const [size, setSize] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (!near || calm) return;
    let gone = false;
    looks.current = Array.from({ length: LOOKS }, (_, i) => {
      const look = new Image();
      look.decoding = "async";
      look.onload = () => {
        if (!gone) setSize([look.naturalWidth, look.naturalHeight]);
      };
      look.onerror = () => {
        look.onerror = null;
        look.src = file(i, small, "webp");
      };
      look.src = file(i, small, "avif");
      return look;
    });
    return () => {
      gone = true;
    };
  }, [near, calm, small]);

  useFrames(visible && !calm, (dt, now) => {
    const c = canvas.current;
    const pen = c?.getContext("2d");
    const v = lamp.current;
    if (!c || !pen || !ref.current) return;
    if (!looks.current.every((l) => l.complete && l.naturalWidth)) return;
    const box = ref.current.getBoundingClientRect();
    const scrolled =
      (box.top + box.height / 2) / Math.max(1, window.innerHeight) - 0.5;
    const goal =
      0.5 + scrolled * 0.75 + v.pointer * 0.42 + Math.sin(now * 0.45) * 0.09;
    v.eased += (goal - v.eased) * Math.min(1, dt * 5);
    const at = Math.min(1, Math.max(0, v.eased)) * (LOOKS - 1);
    if (Math.abs(at - v.drawn) < 0.004) return;
    v.drawn = at;
    const first = Math.min(LOOKS - 2, Math.floor(at));
    const [a, b] = [looks.current[first], looks.current[first + 1]];
    if (!a || !b) return;
    pen.globalAlpha = 1;
    pen.drawImage(a, 0, 0, c.width, c.height);
    pen.globalAlpha = at - first;
    pen.drawImage(b, 0, 0, c.width, c.height);
    c.dataset.drawn = "";
  });

  const look = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    lamp.current.pointer = e.clientX / window.innerWidth - 0.5;
  };
  return (
    <div
      ref={ref}
      className={s.silicon}
      onPointerMove={look}
      onPointerLeave={() => (lamp.current.pointer = 0)}
    >
      <Picture
        name="silicon"
        alt="The bare processor from close up and from low down: blocks with fine rows of cells in rainbow colours, and gold wires along its edge"
      />
      <canvas
        ref={canvas}
        width={size?.[0] ?? 16}
        height={size?.[1] ?? 9}
        aria-hidden
      />
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        {BLOCKS.map((block, i) => (
          <g key={block.name} data-on={!!lit[i]}>
            <path d={block.shape} className={s.siliconGlow} />
            <path d={block.shape} className={s.siliconEdge} />
            <text x={block.at[0]} y={block.at[1]}>
              {block.name}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export default Silicon;
