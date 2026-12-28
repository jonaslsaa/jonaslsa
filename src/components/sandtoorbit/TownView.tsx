import { forwardRef } from "react";
import s from "./sand.module.css";

const SKY = [
  [610, "#141f1d"],
  [470, "#1c2826"],
  [350, "#2f2d29"],
  [250, "#52312a"],
  [168, "#86392b"],
  [106, "#c04a32"],
  [58, "#f0573a"],
] as const;
const STARS = [
  [70, 60],
  [168, 118],
  [246, 44],
  [420, 92],
  [512, 38],
  [598, 126],
  [930, 58],
  [1022, 128],
  [1110, 40],
  [1206, 92],
  [1290, 160],
  [1392, 66],
  [1180, 210],
  [44, 214],
] as const;

type Props = { step: number; running: boolean };

/** The town at dusk: the farm in front, the people from the corkboard behind it, your workshop on the right. */
const TownView = forwardRef<SVGSVGElement, Props>(({ step, running }, ref) => (
  <svg
    ref={ref}
    viewBox="0 0 1440 640"
    className={s.townView}
    role="img"
    aria-label={`A small town at dusk. In front, Marsh Farm with a water tank on legs and a pump next to it, ${
      running ? "running" : "standing still"
    }. On the hill, the school, a darkroom, a factory, a railway club and a rocket on its field. On the right, your workshop with its door open${
      step > 1 ? " and a dial that shows the level in the tank" : ""
    }.`}
  >
    <rect x="-700" y="-500" width="2900" height="1700" fill="#0e1715" />
    <g className={s.townSky}>
      {SKY.map(([r, fill]) => (
        <circle key={r} cx="770" cy="430" r={r} fill={fill} />
      ))}
    </g>
    {STARS.map(([x, y]) => (
      <circle key={x} cx={x} cy={y} r="1.7" fill="#efe6cf" opacity="0.7" />
    ))}
    <path
      d="M-400 470C-160 420 60 452 260 430S600 470 800 452S1180 404 1440 440S1900 420 2200 470V1200H-400Z"
      fill="#1d211c"
    />

    <g className={s.townHill}>
      <g transform="translate(42 33.600) scale(0.93)">
        <g fill="#0d1614">
          {/* rocket club */}
          <path d="M610 500V404h3V500ZM618 482V430q5 -14 10 0V482l6 8h-22Z" />
          {/* school */}
          <path d="M634 480V428H648L690 410L732 428H746V480ZM689 412V376h2V412Z" />
          <path d="M691 377h17l-4 5 4 5h-17Z" fill="#f0573a" />
          {/* church */}
          <path d="M762 478V372L775 336L788 372V478ZM786 478V430L812 414L838 430V478Z" />
          {/* houses */}
          <path d="M846 478V436L866 420L886 436V478Z" />
          {/* tool factory */}
          <path d="M908 476V424L934 408V424L960 408V424L986 408V424L1012 408V476ZM994 420V366H1006V420Z" />
          {/* railway club */}
          <path d="M1034 492V446L1064 430L1094 446V492ZM1108 498V450h3V498Z" />
        </g>
        <g fill="#ffd27a">
          {[652, 670, 700, 718].map((x) => (
            <rect key={x} x={x} y="440" width="9" height="12" />
          ))}
          <circle cx="775" cy="388" r="6" />
          {[916, 936, 956, 976, 990].map((x) => (
            <rect key={x} x={x} y="438" width="12" height="7" />
          ))}
          <rect x="1046" y="454" width="10" height="12" />
          <rect x="1070" y="454" width="10" height="12" />
          <rect x="800" y="440" width="7" height="14" />
        </g>
        {/* the darkroom only has red light */}
        <rect x="860" y="444" width="12" height="12" fill="#ff3b22" />
        {/* the crossing light you built for the railway club */}
        <circle cx="1109.5" cy="447" r="5" className={s.crossing} />
        <path
          d="M400 640C440 520 540 484 660 472S980 462 1080 484S1240 560 1290 640V1200H400Z"
          fill="#131d19"
        />
        <g className={s.townNames}>
          <path d="M623 414V330M690 372V290M866 416V330M950 404V290M1064 426V330" />
          <text x="617" y="320">
            Rocket club
          </text>
          <text x="690" y="280">
            School
          </text>
          <text x="866" y="320">
            Darkroom
          </text>
          <text x="950" y="280">
            Kowalski Tool
          </text>
          <text x="1064" y="320">
            Railway club
          </text>
        </g>
      </g>
    </g>

    <path
      d="M-400 556C-200 548 120 552 420 556S760 584 960 570S1240 552 1440 556S1900 550 2200 560V1300H-400Z"
      fill="#0a110f"
    />

    {/* ---- Marsh Farm ---- */}
    <g className={s.townFarm}>
      <path d="M20 560V442L42 400L98 372L154 400L176 442V560Z" fill="#0a110f" />
      <path
        d="M20 442L42 400L98 372L154 400L176 442"
        fill="none"
        stroke="#5d3a2c"
        strokeWidth="3"
      />
      <path d="M72 560V488H124V560Z" fill="#ffd27a" opacity="0.9" />
      <path
        d="M72 488L124 560M124 488L72 560M98 488V560"
        stroke="#0a110f"
        strokeWidth="3"
      />
      <rect x="88" y="414" width="20" height="20" fill="#ffd27a" />
      {/* the tank, cut open */}
      <g className={s.townLines}>
        <path d="M232 348L206 560M368 348L394 560M222 430H378M213 500H387M222 430L387 500M378 430L213 500" />
      </g>
      <path d="M209 214L300 158L391 214Z" fill="#39443d" />
      <rect x="215" y="214" width="170" height="132" fill="#08100e" />
      <path
        data-part="water"
        d="M215 346V267H385V346Z"
        className={s.townWater}
      />
      <g className={s.townLines}>
        <path d="M209 214L300 158L391 214ZM215 214V346H385V214" />
        {[0.25, 0.5, 0.75].map((v) => (
          <path key={v} d={`M385 ${344 - v * 124}h-14`} />
        ))}
      </g>
      {step > 0 && (
        <g transform="translate(243 240)" className={s.townFloat}>
          <path d="M0 -26V0" />
          <g data-part="bob" transform="rotate(45)">
            <path d="M0 0H26" />
            <rect x="24" y="-7" width="26" height="14" rx="7" />
          </g>
        </g>
      )}
      {step > 1 && (
        <g transform="translate(384 282)" className={s.townFloat}>
          <g data-part="arm" transform="rotate(13)">
            <path d="M0 0H-62" />
            <circle cx="-68" cy="0" r="9" />
          </g>
          <rect x="-4" y="-9" width="14" height="18" rx="2" />
        </g>
      )}
      <path
        data-part="spill"
        opacity="0"
        d="M210 222C196 226 194 260 194 556M203 222C188 230 184 270 185 556"
        className={s.townSpill}
      />
      {/* pump house */}
      <path d="M430 560V452H590V560Z" fill="#2b241b" />
      <path d="M420 454L510 412L600 454Z" fill="#39443d" />
      <path d="M430 452H590V474H430Z" fill="#ffd27a" opacity="0.16" />
      <g className={s.townLines}>
        <path d="M430 560V454M590 560V454M420 454L510 412L600 454Z" />
        <path d="M484 560V508H520V560M520 524H532" />
      </g>
      {/* the pipe from the pump into the tank */}
      <path d="M484 528H300V346" className={s.townPipe} />
      <path d="M484 528H300V346" className={s.townFlow} data-on={running} />
      <g transform="translate(502 528)">
        <circle r="17" fill="#0a110f" stroke="#efe6cf" strokeWidth="2" />
        <path
          data-part="wheel"
          d="M0 -13V13M-13 0H13M-9 -9L9 9M9 -9L-9 9"
          stroke={running ? "#ffd27a" : "#8c8674"}
          strokeWidth="2.5"
        />
      </g>
      <rect
        x="544"
        y="480"
        width="30"
        height="38"
        rx="2"
        className={s.townBoard}
      />
      <path
        d="M550 489h12v9h8M550 508h8v-6"
        fill="none"
        stroke="#ffd27a"
        strokeWidth="1.5"
      />
      <path d="M544 492H532V524" className={s.townWire} />
      {step > 0 && (
        <path d="M556 480V400H243V214" className={s.townWire} data-new />
      )}
      {step > 1 && (
        <g>
          <path d="M566 480V390H394V282" className={s.townWire} data-new />
          <path
            d="M300 158V96M286 84L300 104L314 84"
            className={s.townAntenna}
          />
        </g>
      )}
      <text x="205" y="608" className={s.townName}>
        Marsh Farm
      </text>
      {step > 1 &&
        [0, 1, 2].map((i) => (
          <circle
            key={i}
            data-part={`ring${i}`}
            cx="300"
            cy="96"
            r="0"
            opacity="0"
            className={s.townRing}
          />
        ))}
    </g>

    {/* ---- your workshop ---- */}
    <g className={s.townShop}>
      <g transform="translate(171 67.2) scale(0.88)">
        <path d="M1036 380L1216 320L1412 380V566H1036Z" fill="#161b17" />
        <path d="M1022 386L1216 318L1426 386" className={s.townRoof} />
        <svg
          x="1062"
          y="408"
          width="220"
          height="152"
          viewBox="0 0 220 152"
          preserveAspectRatio="xMidYMid slice"
        >
          <image
            href="/sand-to-orbit/pic/room-wide-900.avif"
            width="271"
            height="152"
            x="-26"
          />
        </svg>
        <path d="M1062 560V408H1282V560" className={s.townDoor} />
        <path d="M1062 560H1282L1330 612H1010Z" fill="#ffb35a" opacity="0.14" />
        {step > 1 ? (
          <g transform="translate(1347 476)">
            <circle r="47" fill="#0a110f" />
            <circle r="42" fill="#efe6cf" />
            <path
              d="M-25 -11A28 28 0 0 1 25 -11"
              fill="none"
              stroke="#1a1714"
              strokeWidth="2"
            />
            <path
              d="M-25 -11l-6 -4M0 -27.5V-35M25 -11l6 -4"
              stroke="#1a1714"
              strokeWidth="2"
            />
            <path
              data-part="needle"
              d="M0 8V-29"
              stroke="#d13a20"
              strokeWidth="3.5"
              strokeLinecap="round"
              transform="rotate(12)"
            />
            <circle r="5" fill="#1a1714" />
            <text y="26" className={s.townDialText}>
              Tank
            </text>
            <path
              d="M20 -92V-148M6 -160L20 -140L34 -160"
              className={s.townAntenna}
            />
          </g>
        ) : (
          <rect x="1322" y="446" width="50" height="56" fill="#ffd27a" />
        )}
        <text x="1216" y="608" className={s.townName}>
          Your workshop
        </text>
      </g>
    </g>
  </svg>
));
TownView.displayName = "TownView";

export default TownView;
