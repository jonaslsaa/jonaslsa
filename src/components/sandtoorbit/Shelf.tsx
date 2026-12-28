import type { FC, ReactNode } from "react";
import { useRef } from "react";
import s from "./sand.module.css";

/** A row of plates that is wider than the page. */
const Shelf: FC<{ label: string; children: ReactNode }> = ({
  label,
  children,
}) => {
  const row = useRef<HTMLDivElement>(null);
  const go = (way: number) => () => {
    const r = row.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    r?.scrollBy({
      left: way * r.clientWidth * 0.7,
      behavior: calm ? "auto" : "smooth",
    });
  };
  return (
    <div className={s.shelf}>
      <div
        ref={row}
        className={s.shelfRow}
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        {children}
      </div>
      <div className={s.shelfKeys}>
        <button
          type="button"
          onClick={go(-1)}
          aria-label="Back along the shelf"
        >
          ←
        </button>
        <button
          type="button"
          onClick={go(1)}
          aria-label="Further along the shelf"
        >
          →
        </button>
      </div>
    </div>
  );
};

export default Shelf;
