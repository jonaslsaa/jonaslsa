import type { FC, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { pictures, type PictureName } from "./pictures";
import { useOnScreen, useReducedMotion } from "./hooks";
import s from "./sand.module.css";

const folder = "/sand-to-orbit";
const set = (name: string, widths: readonly number[], kind: string) =>
  widths.map((w) => `${folder}/pic/${name}-${w}.${kind} ${w}w`).join(", ");

type PictureProps = {
  name: PictureName;
  alt: string;
  sizes?: string;
  eager?: boolean;
  className?: string;
};

export const Picture: FC<PictureProps> = ({
  name,
  alt,
  sizes = "100vw",
  eager,
  className,
}) => {
  const [width, height, widths] = pictures[name];
  const webp = widths.filter((w) => w < 2000);
  return (
    <picture className={s.picture}>
      <source
        type="image/avif"
        srcSet={set(name, widths, "avif")}
        sizes={sizes}
      />
      <img
        src={`${folder}/pic/${name}-${webp[webp.length - 1]}.webp`}
        srcSet={set(name, webp, "webp")}
        sizes={sizes}
        width={width}
        height={height}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        className={className}
      />
    </picture>
  );
};

/** "Fig. 7." and what the picture shows. */
export const Caption: FC<{ n: number | string; children: ReactNode }> = ({
  n,
  children,
}) => (
  <figcaption className={s.caption}>
    <b>Fig. {n}.</b> {children}
  </figcaption>
);

type PlateProps = PictureProps & {
  n: number | string;
  caption: ReactNode;
  figureClass?: string;
  children?: ReactNode;
};

export const Plate: FC<PlateProps> = ({
  n,
  caption,
  figureClass,
  children,
  ...picture
}) => (
  <figure className={`${s.plate} ${figureClass ?? ""}`}>
    <div className={s.frame}>
      <Picture {...picture} />
      {children}
    </div>
    <Caption n={n}>{caption}</Caption>
  </figure>
);

type ClipProps = {
  file: string;
  still: PictureName;
  alt: string;
  sizes?: string;
  eager?: boolean;
};

/** A silent loop: fetched when it comes near, running only while it's on screen, with a button to stop it. */
export const Clip: FC<ClipProps> = ({ file, still, alt, sizes, eager }) => {
  const calm = useReducedMotion();
  const { ref, near, visible } = useOnScreen<HTMLDivElement>("300px");
  const video = useRef<HTMLVideoElement>(null);
  const [wish, setWish] = useState<boolean | null>(null);
  const [shown, setShown] = useState(false);
  const [settled, setSettled] = useState(!eager);
  const wanted = wish ?? !calm;

  // The one at the top waits until the page itself has loaded.
  useEffect(() => {
    if (settled) return;
    const go = () => setSettled(true);
    if (document.readyState === "complete") {
      const id = setTimeout(go, 200);
      return () => clearTimeout(id);
    }
    window.addEventListener("load", go, { once: true });
    return () => window.removeEventListener("load", go);
  }, [settled]);

  const load = near && settled && wanted;
  useEffect(() => {
    const v = video.current;
    if (!v || !near) return;
    if (wanted && visible && settled) void v.play().catch(() => undefined);
    else v.pause();
  }, [wanted, visible, near, settled, load]);

  return (
    <div ref={ref} className={s.clip}>
      <Picture name={still} alt={alt} sizes={sizes} eager={eager} />
      {(load || shown) && (
        <video
          ref={video}
          src={`${folder}/clip/${file}.mp4`}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
          tabIndex={-1}
          data-shown={shown}
          onPlaying={() => setShown(true)}
        />
      )}
      <button type="button" className={s.stop} onClick={() => setWish(!wanted)}>
        {wanted ? "Pause" : "Play"}
        <span className={s.unseen}> this clip: {alt}</span>
      </button>
    </div>
  );
};
