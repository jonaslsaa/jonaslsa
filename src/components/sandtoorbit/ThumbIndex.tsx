import type { FC } from "react";
import { useEffect, useState } from "react";
import s from "./sand.module.css";

export type Entry = { id: string; title: string; text: string };

/** The tabs along the edge of a data book: one per chapter, red where you are. */
const ThumbIndex: FC<{ chapters: Entry[] }> = ({ chapters }) => {
  const [here, setHere] = useState("");
  useEffect(() => {
    const watcher = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) =>
          e.isIntersecting
            ? setHere(e.target.id)
            : setHere((h) => (h === e.target.id ? "" : h))
        ),
      { rootMargin: "-45% 0px -55% 0px" }
    );
    chapters.forEach((c) => {
      const element = document.getElementById(c.id);
      if (element) watcher.observe(element);
    });
    return () => watcher.disconnect();
  }, [chapters]);
  return (
    <nav className={s.thumbs} aria-label="Chapters" data-shown={here !== ""}>
      {chapters.map((c, i) => (
        <a
          key={c.id}
          href={`#${c.id}`}
          aria-current={here === c.id ? "true" : undefined}
        >
          <span>{c.title}</span>
          <b>{i + 1}</b>
        </a>
      ))}
    </nav>
  );
};

export default ThumbIndex;
