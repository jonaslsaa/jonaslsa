import type { FC, ReactNode } from "react";
import { useRef } from "react";
import { type NextPage } from "next";
import Head from "next/head";
import Link from "next/link";
import localFont from "next/font/local";
import Blink from "../../components/sandtoorbit/Blink";
import BodyShop from "../../components/sandtoorbit/BodyShop";
import CadScreen from "../../components/sandtoorbit/CadScreen";
import CadZoom from "../../components/sandtoorbit/CadZoom";
import ChipDive from "../../components/sandtoorbit/ChipDive";
import ComingSoon from "../../components/sandtoorbit/ComingSoon";
import ConsoleTurn from "../../components/sandtoorbit/ConsoleTurn";
import {
  Caption,
  Clip,
  Picture,
  Plate,
} from "../../components/sandtoorbit/figures";
import LiveCircuit from "../../components/sandtoorbit/LiveCircuit";
import NewWord from "../../components/sandtoorbit/NewWord";
import Organ from "../../components/sandtoorbit/Organ";
import PartsBench from "../../components/sandtoorbit/PartsBench";
import Shelf from "../../components/sandtoorbit/Shelf";
import Speed from "../../components/sandtoorbit/Speed";
import {
  HeatWipe,
  LightButton,
  Overload,
} from "../../components/sandtoorbit/sliders";
import ThumbIndex, {
  type Entry,
} from "../../components/sandtoorbit/ThumbIndex";
import s from "../../components/sandtoorbit/sand.module.css";

const grotesk = localFont({
  src: "../../components/sandtoorbit/fonts/SchibstedGrotesk.woff2",
  weight: "400 900",
  variable: "--grotesk",
  display: "swap",
});
const drafting = localFont({
  src: "../../components/sandtoorbit/fonts/SandDrafting.woff2",
  weight: "400",
  variable: "--drafting",
  display: "swap",
});
const mono = localFont({
  src: "../../components/sandtoorbit/fonts/CommitMono.woff2",
  weight: "200 700",
  variable: "--mono",
  display: "swap",
  preload: false,
});

const tube = localFont({
  src: "../../components/sandtoorbit/fonts/VT323.woff2",
  weight: "400",
  variable: "--tube-type",
  display: "swap",
  preload: false,
});

const url = "https://jonaslsa.com/sand-to-orbit";
const about =
  "An electronics workshop with real physics, for the Mac. Start with one transistor on the table and end with a satellite that runs on your own chip.";

const chapters: Entry[] = [
  { id: "table", title: "The table", text: "Live circuits, real currents" },
  {
    id: "parts",
    title: "Parts and datasheets",
    text: "490 parts, each with its sheet",
  },
  {
    id: "instruments",
    title: "Instruments",
    text: "Multimeter, oscilloscope, thermal camera",
  },
  { id: "burning", title: "Burning things", text: "And finding out why" },
  { id: "boards", title: "Circuit boards", text: "By hand, on both sides" },
  {
    id: "cad",
    title: "The CAD program",
    text: "Exact, small, laid out for you",
  },
  { id: "controls", title: "Buttons and panels", text: "Your own controls" },
  {
    id: "body",
    title: "The body workshop",
    text: "A case for everything you build",
  },
  { id: "programs", title: "Programs", text: "C, assembly or switches" },
  {
    id: "console",
    title: "Screens and a console",
    text: "Your own game machine",
  },
  { id: "chips", title: "Your own chips", text: "Down to a single gate" },
  { id: "machines", title: "Machines", text: "Things that drive and fly" },
  { id: "soon", title: "Coming soon", text: "A town, a radio, an orbit" },
];

const Chapter: FC<{
  id: string;
  lead: ReactNode;
  className?: string;
  children: ReactNode;
}> = ({ id, lead, className, children }) => {
  const n = chapters.findIndex((c) => c.id === id);
  return (
    <section
      id={id}
      className={`${s.chapter} ${className ?? ""}`}
      aria-labelledby={`${id}-title`}
    >
      <header className={s.head}>
        <h2 id={`${id}-title`}>{chapters[n]?.title}</h2>
        <div className={s.lead}>{lead}</div>
        <span className={s.tab} aria-hidden>
          {n + 1}
        </span>
      </header>
      {children}
    </section>
  );
};

const Note: FC<{ title: string; children: ReactNode }> = ({
  title,
  children,
}) => (
  <div className={s.note}>
    <h3>{title}</h3>
    {children}
  </div>
);

const SandToOrbit: NextPage = () => {
  const trailer = useRef<HTMLVideoElement>(null);
  const watch = () => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("trailer")
      ?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    trailer.current?.focus({ preventScroll: true });
    void trailer.current?.play().catch(() => undefined);
  };

  return (
    <>
      <Head>
        <title>Sand to Orbit</title>
        <meta name="description" content={about} />
        {["16", "32", "48"].map((n) => (
          <link
            key={n}
            rel="icon"
            type="image/png"
            sizes={`${n}x${n}`}
            href={`/sand-to-orbit/icon/${n}.png`}
          />
        ))}
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/sand-to-orbit/icon/apple-180.png"
        />
        <link rel="canonical" href={url} />
        <meta name="theme-color" content="#0b0f0d" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content="Sand to Orbit" />
        <meta property="og:description" content={about} />
        <meta property="og:image" content={`${url}/share.jpg`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta
          property="og:image:alt"
          content="A workshop at night: a computer, an oscilloscope and a circuit under a bench lamp"
        />
        <meta name="twitter:card" content="summary_large_image" />
        <style>
          {
            "html{background:#0b0f0d;scroll-padding-top:1.5rem}body{background:#0b0f0d}"
          }
        </style>
      </Head>
      <div
        className={`${grotesk.variable} ${drafting.variable} ${mono.variable} ${tube.variable} ${s.page}`}
      >
        <a href="#contents" className={s.skip}>
          Skip to the contents
        </a>
        <ThumbIndex chapters={chapters} />

        <header className={s.hero}>
          <div className={s.heroPicture}>
            <Clip
              eager
              file="hero"
              still="s-hero"
              alt="The workshop at night, the bench lamp clicking off and on"
            />
          </div>
          <Link href="/" className={s.home}>
            jonaslsa
          </Link>
          <h1>Sand to Orbit</h1>
          <div className={s.heroFoot}>
            <p>
              An electronics workshop with real physics. Start with one
              transistor on the table. End with a satellite that runs on your
              own chip.
            </p>
            <div className={s.actions}>
              <button type="button" className={s.download} disabled>
                Coming soon
              </button>
              <button type="button" className={s.watch} onClick={watch}>
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M3 1.5v13l11-6.5z" />
                </svg>
                Watch the trailer
              </button>
            </div>
            <p className={s.heroMeta}>A native Mac game</p>
          </div>
        </header>

        <main>
          <figure id="trailer" className={s.trailer}>
            <video
              ref={trailer}
              controls
              playsInline
              preload="none"
              poster="/sand-to-orbit/pic/s-poster-1600.webp"
              width={1920}
              height={804}
              aria-label="Trailer for Sand to Orbit"
            >
              <source src="/sand-to-orbit/trailer.mp4" type="video/mp4" />
            </video>
            <Caption n={1}>The trailer. 82 seconds, with sound.</Caption>
          </figure>

          <section
            id="contents"
            className={s.contents}
            aria-labelledby="general"
          >
            <div className={s.general}>
              <h2 id="general">general description</h2>
              <p>
                You sit at a bench in a garage in the late seventies.
                There&apos;s a lamp, an oscilloscope, a computer and a cabinet
                full of parts. You take what you need and build a circuit.
              </p>
              <p>
                The parts behave like real ones. They get warm, they have
                limits, and they burn if you ignore them. What you build becomes
                a part you can use again, so a few transistors turn into a gate,
                gates into a processor, and the processor into the brain of
                something that moves.
              </p>
              <h3>features</h3>
              <dl className={s.values}>
                <div>
                  <dt>Parts in the cabinet</dt>
                  <dd>490</dd>
                </div>
                <div>
                  <dt>Finished circuits to take apart</dt>
                  <dd>34</dd>
                </div>
                <div>
                  <dt>Speed of an 8-bit processor made of single gates</dt>
                  <dd>51 million clocks a second</dd>
                </div>
                <div>
                  <dt>How far you can go back in time</dt>
                  <dd>30 s</dd>
                </div>
              </dl>
            </div>
            <nav aria-labelledby="index" className={s.index}>
              <h2 id="index">contents</h2>
              <ol>
                {chapters.map((c, i) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`}>
                      <b>{i + 1}</b>
                      <span>{c.title}</span>
                      <i aria-hidden />
                      <small>{c.text}</small>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </section>

          <Chapter
            id="table"
            lead={
              <p>
                Take a part, wire it up, and it works. There&apos;s no start
                button. The power stays on while you build, and every current is
                worked out live.
              </p>
            }
          >
            <LiveCircuit />
            <figure className={`${s.plate} ${s.bleed}`}>
              <div className={s.frame}>
                <Picture
                  name="siren-meter"
                  alt="A siren on the green mat: resistors, capacitors, four transistors and a speaker, with a multimeter showing 4.976 volts"
                />
                {[
                  [9.6, 68.5],
                  [25.6, 24.5],
                  [62, 62],
                  [87, 71],
                  [18.6, 86],
                ].map(([x, y], i) => (
                  <b
                    key={i}
                    className={s.pin}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    aria-hidden
                  >
                    {i + 1}
                  </b>
                ))}
              </div>
              <Caption n={3}>A siren, running.</Caption>
              <ol className={s.legend}>
                <li>
                  The supply. 5 volts, and it notices what you hang on it.
                </li>
                <li>
                  Hold the button and the siren climbs. Let go and it falls.
                </li>
                <li>
                  Two transistors switch each other off, over and over. That
                  makes the tone.
                </li>
                <li>The speaker plays the real waveform, not a sound file.</li>
                <li>The multimeter. Put its tips anywhere.</li>
              </ol>
            </figure>
            <Organ />
            <div className={s.organNotes}>
              <Note title="slow it down">
                <p>
                  The light in a wire moves with the current. Turn the time dial
                  and watch a capacitor fill up. Pause, go one step at a time,
                  or let it run.
                </p>
              </Note>
              <Note title="as a drawing">
                <p>
                  Press <kbd>V</kbd> and the same circuit is a circuit diagram.
                  Nothing moves to another place, and it keeps running.
                </p>
              </Note>
            </div>
            <Speed />
          </Chapter>

          <Chapter
            id="parts"
            lead={
              <p>
                About 490 parts lie in the drawers, from a plain resistor to
                motors, radios and flip-dot displays. Take one out and have a
                look.
              </p>
            }
          >
            <PartsBench />
            <div className={s.sheets}>
              <Note title="a datasheet for everything">
                <p>
                  Every part has one, and its numbers are the numbers the game
                  calculates with. Search them by what you need:{" "}
                  <q>transistor 200 mA</q>.
                </p>
                <p>
                  Read them on paper or on the computer. Your own circuits get a
                  datasheet, too, and you can scribble on all of them.
                </p>
              </Note>
              <Plate
                name="sheet-term"
                sizes="(min-width: 1000px) 46vw, 90vw"
                n={6}
                caption="On the computer, next to your program. This is a relay."
                alt="A relay as green text and drawings on a terminal"
                figureClass={s.sheetTerm}
              />
              <Plate
                name="sheet-paper"
                sizes="(min-width: 1000px) 40vw, 90vw"
                n={7}
                caption="On paper, with notes in pen."
                alt="A printed datasheet for a light switch, with handwritten notes in blue and red"
                figureClass={s.sheetPaper}
              />
            </div>
            <div className={s.pair}>
              <Plate
                name="cabinet"
                sizes="(min-width: 1000px) 60vw, 100vw"
                n={8}
                caption="The cabinet, open on the bench. Everything in it can be dragged onto the table."
                alt="The parts cabinet with drawers for basics, logic, memory, power, motors and more"
              />
              <Note title="your parts">
                <p>
                  Put a circuit into a box, name it, and it lies in the cabinet
                  with the others. Use it fifty times. Improve it once, and all
                  fifty are better.
                </p>
              </Note>
            </div>
          </Chapter>

          <Chapter
            id="instruments"
            className={s.instruments}
            lead={
              <p>
                You find out what a circuit does the way an engineer does: you
                hold something against it.
              </p>
            }
          >
            <Plate
              name="scope"
              n={9}
              caption="The oscilloscope. Two probes, real knobs, and it shows the voltage that's really there."
              alt="An oscilloscope with a green trace of a square wave on its screen"
              figureClass={s.bleed}
            />
            <table className={s.tools}>
              <caption>
                <b>Table 1.</b> What lies within reach
              </caption>
              <thead>
                <tr>
                  <th scope="col">Instrument</th>
                  <th scope="col">What it tells you</th>
                  <th scope="col">
                    <span className={s.unseen}>Picture</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    [
                      "Multimeter",
                      "Volts, ohms, amps, and a beep when two points are joined.",
                      "i-multimeter",
                    ],
                    [
                      "Thermal camera",
                      "What's hot, and how hot. Point it at a part and read the degrees.",
                      "i-thermal",
                    ],
                    [
                      "Logic analyser",
                      "Many wires at once, and what they say to each other.",
                      "i-logic",
                    ],
                    [
                      "Bench supply",
                      "How much current your circuit takes. You also set where it stops.",
                      "i-supply",
                    ],
                  ] as const
                ).map(([name, text, pic]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>{text}</td>
                    <td>
                      <Picture
                        name={pic}
                        sizes="(min-width: 1000px) 22vw, 40vw"
                        alt=""
                      />
                    </td>
                  </tr>
                ))}
                <tr>
                  <th scope="row">Your finger</th>
                  <td>
                    Press it on a part and hold still. You&apos;ll feel it.
                  </td>
                  <td />
                </tr>
              </tbody>
            </table>
            <div className={s.heat}>
              <HeatWipe />
              <Note title="heat is real">
                <p>
                  Current warms copper, copper warms its neighbours, and a
                  fuller board runs hotter. The camera shows it before your nose
                  would.
                </p>
              </Note>
            </div>
          </Chapter>

          <Chapter
            id="burning"
            className={s.burning}
            lead={
              <p>
                Push a part too far and you see it: first it changes colour,
                then it smokes, then it&apos;s gone. The flash lights up the
                whole table.
              </p>
            }
          >
            <figure className={`${s.plate} ${s.bleed} ${s.wide}`}>
              <Clip
                file="burn"
                still="short"
                alt="Parts burning out one after another: a resistor, a chip, a capacitor, a wire and a battery"
              />
              <Caption n={11}>
                A resistor, a chip, two capacitors, a short circuit and a
                battery on their last day.
              </Caption>
            </figure>
            <div className={s.overload}>
              <Overload />
              <div className={s.burnt}>
                <Plate
                  name="capacitor"
                  sizes="(min-width: 1000px) 30vw, 50vw"
                  n={13}
                  caption="This capacitor was in the wrong way round."
                  alt="A capacitor with a burst top and a column of smoke"
                />
                <Plate
                  name="lithium"
                  sizes="(min-width: 1000px) 30vw, 50vw"
                  n={14}
                  caption="A lithium battery doesn't stop at smoke."
                  alt="A battery on fire"
                />
              </div>
            </div>
            <div className={s.whyRow}>
              <Note title="why?">
                <p>
                  Click <em>Why?</em> on a dead part. It says how much went
                  through it and what it can take, and shows the moment as a
                  curve. <em>What caused this?</em> takes you one step further
                  back.
                </p>
                <p>
                  The last 30 seconds are always kept. Go back to just before it
                  broke, change one thing, and carry on from there.
                </p>
              </Note>
              <Plate
                name="why"
                sizes="(min-width: 1000px) 66vw, 100vw"
                n={15}
                caption="LED1 took 456 mA. It's made for 30."
                alt="A card on the table: LED1 burnt out, 456 mA went through it, it can take 30 mA, with two curves"
              />
            </div>
          </Chapter>

          <Chapter
            id="boards"
            lead={
              <p>
                When a circuit works, make it last. Take a bare board, pull it
                to size, put the parts on and lay copper tracks from leg to leg.
              </p>
            }
          >
            <figure className={`${s.plate} ${s.bleed} ${s.cinema}`}>
              <Clip
                file="c-turn"
                still="s-c-turn"
                alt="A circuit board on the mat turns over and shows its back"
              />
              <Caption n={16}>
                Press <kbd>T</kbd> to turn it over. Tracks can run on both
                sides, and it stays live in your hand.
              </Caption>
            </figure>
            <div className={s.boardPair}>
              <Plate
                name="board-front"
                sizes="(min-width: 1000px) 60vw, 100vw"
                n="17 a"
                caption="The front: ten LEDs in a row, a timer and a counter."
                alt="The front of the board Running Light with ten LEDs, two chips and copper tracks"
              />
              <Plate
                name="joints"
                sizes="(min-width: 1000px) 36vw, 100vw"
                n="17 b"
                caption="The back, from close up."
                alt="Solder joints and copper tracks from close up"
              />
              <Note title="copper has limits">
                <p>
                  A thin track warms up, a long one loses voltage. Make it wider
                  where the current is, cut it where you were wrong, and the
                  parts can still move afterwards.
                </p>
              </Note>
            </div>
          </Chapter>

          <Chapter
            id="cad"
            className={s.cad}
            lead={
              <p>
                The same board is open on the bench computer, with its drawing
                beside it. Draw a track yourself, or let the program lay them
                all and change what you don&apos;t like.
              </p>
            }
          >
            <figure className={s.plate}>
              <CadZoom>
                <CadScreen />
              </CadZoom>
              <Caption n="18 a">
                The board of a light link with 28 parts, laid out by the program
                itself. The figures come from the game: what flows, what gets
                lost on the way, and how warm the copper gets.
              </Caption>
            </figure>
            <div className={s.cadNotes}>
              <Note title="drawing and board">
                <p>
                  They&apos;re the same thing, seen twice. Point at a track, and
                  its wire lights up in the drawing.
                </p>
              </Note>
              <Note title="by hand, or not">
                <p>
                  Lay one track yourself and lock it, then let the program do
                  the rest around it. One undo takes it all back.
                </p>
              </Note>
              <Note title="make it small">
                <p>
                  One command turns a table full of parts into one small board.
                  Then it&apos;s a part itself, and it goes onto the next board.
                </p>
              </Note>
            </div>
            <Plate
              name="pcb-clock"
              sizes="(min-width: 1000px) 88vw, 200vw"
              n="18 b"
              caption="The board of a digital clock, 103.5 × 57.5 mm. The game placed its 88 parts and laid every track by itself."
              figureClass={s.cadClock}
              alt="Layout of a digital clock: six digits with chips and capacitors below them on the front, fine tracks on the back"
            />
          </Chapter>

          <Chapter
            id="controls"
            className={s.controlsChapter}
            lead={
              <p>
                Emergency stops, telegraph keys, telephone dials. You choose the
                mechanism, the size, the colour and what&apos;s printed on it,
                and get a real part with real contacts.
              </p>
            }
          >
            <div className={s.presets}>
              <Picture
                name="controls"
                sizes="(min-width: 1000px) 92vw, 100vw"
                alt="Ten controls: an emergency stop, a rocker, a telegraph key, a fire button, a covered switch, a telephone dial, a volume knob, a joystick, a keypad and a push button"
              />
            </div>
            <div className={s.controlRow}>
              <LightButton />
              <Plate
                name="dial"
                sizes="(min-width: 1000px) 56vw, 100vw"
                n={20}
                caption="Making a telephone dial. It gives as many pulses as the number you dial."
                alt="The control maker with a white telephone dial and its contacts below"
              />
            </div>
            <Plate
              name="panel-lit"
              sizes="100vw"
              n={21}
              caption="Several of them on one plate make a front panel."
              alt="A black front panel with a meter, a lamp, a knob and a red button, wired to two batteries"
              figureClass={s.panel}
            />
          </Chapter>

          <Chapter
            id="body"
            lead={
              <p>
                This is where a circuit board becomes a device. Give it a case,
                choose what it&apos;s made of, and write your own name on it if
                you like. Everything on the outside works, because the circuit
                is still in there.
              </p>
            }
          >
            <BodyShop />
            <div className={s.devices}>
              <figure className={s.plate}>
                <Clip
                  file="body-synth"
                  still="body-synth"
                  alt="An ivory synthesizer with walnut ends, eight knobs, a brass speaker grille and eight red lamps that light up one after the other"
                />
                <Caption n="23 a">
                  A synthesizer. Every note has its own knob, and the lamps show
                  which one is playing.
                </Caption>
              </figure>
              <Plate
                name="body-clock"
                sizes="(min-width: 900px) 46vw, 100vw"
                n="23 b"
                caption="A clock in walnut, on brass feet."
                alt="A walnut clock with a black front, showing eight minutes past ten in red digits"
              />
              <Plate
                name="body-hand"
                sizes="(min-width: 900px) 46vw, 100vw"
                n="23 c"
                caption="A handheld console in purple acrylic, running a game called Chip Away."
                alt="A handheld game console in see-through purple plastic, its circuit board showing under the screen and the orange buttons"
              />
            </div>
            <div className={s.deviceNotes}>
              <Note title="not just boxes">
                <p>
                  A file rounds the edges and a saw cuts the openings. Handles,
                  grilles and corners come out of a tray, letters and stripes
                  off a sheet.
                </p>
              </Note>
              <Note title="your own instruments">
                <p>
                  Build a power supply or an oscilloscope, put it in a case, and
                  it goes on your bench. From then on you work with that one.
                </p>
              </Note>
            </div>
          </Chapter>

          <Chapter
            id="programs"
            className={s.programs}
            lead={
              <p>
                Click a controller, write a few lines, and it runs them on the
                table while you watch its pins. If there&apos;s a mistake, the
                line says what&apos;s wrong in plain words.
              </p>
            }
          >
            <Blink />
            <div className={s.ways}>
              <Note title="your own processor">
                <p>
                  Build one out of gates and decide which instructions it knows.
                  Fill in a table that says what each of them does, and the
                  assembler and the C compiler work for it.
                </p>
                <p>
                  It really runs on your gates. If one of them is too slow, the
                  program goes wrong in exactly that place.
                </p>
              </Note>
              <Plate
                name="own-processor"
                sizes="(min-width: 1000px) 66vw, 100vw"
                n={25}
                caption="A processor of its own, with memory and 64 lamps, drawing a picture."
                alt="A large circuit with a processor box, memory chips and a red lamp matrix"
              />
            </div>
            <NewWord />
          </Chapter>

          <section className={s.room} aria-label="The workshop">
            <Shelf label="Pictures and clips from the workshop">
              <Plate
                name="room-wide"
                sizes="80vw"
                n="27 a"
                caption="The garage, a little after two in the morning."
                alt="The whole workshop at night with moonlight through the window"
              />
              <figure className={s.plate}>
                <Clip
                  file="c-drawers"
                  still="s-c-drawers"
                  sizes="60vw"
                  alt="Drawers of a parts cabinet sliding open"
                />
                <Caption n="27 b">Somebody labelled all of them.</Caption>
              </figure>
              <Plate
                name="terminal"
                sizes="60vw"
                n="27 c"
                caption="The computer. It counts."
                alt="A green terminal with a short program in machine language"
              />
              <figure className={s.plate}>
                <Clip
                  file="c-count"
                  still="s-c-count"
                  sizes="110vw"
                  alt="Five LEDs on a breadboard counting in binary"
                />
                <Caption n="27 d">Counting in ones and zeros.</Caption>
              </figure>
              <Plate
                name="shelves"
                sizes="60vw"
                n="27 e"
                caption="The tubes in that box might still be good."
                alt="Two shelves with books, cardboard boxes, jars of screws and a wooden radio with a lit dial"
              />
              <figure className={s.plate}>
                <Clip
                  file="c-press"
                  still="s-c-press"
                  sizes="60vw"
                  alt="Parts being pressed into a breadboard"
                />
                <Caption n="27 f">
                  A breadboard, for when it doesn&apos;t have to last.
                </Caption>
              </figure>
              <Plate
                name="pegboard"
                sizes="60vw"
                n="27 g"
                caption="The tools hang where they always hang."
                alt="Hammer, wrenches, screwdrivers and coils of wire on a pegboard"
              />
              <Plate
                name="notebook"
                sizes="60vw"
                n="27 h"
                caption="The lab book. Nobody gets to borrow it."
                alt="A lab book, a soldering station and a reel of solder"
              />
            </Shelf>
          </section>

          <Chapter
            id="console"
            lead={
              <p>
                Start with a line of text on a small display. Then a ball that
                bounces. Then a screen in colour, a sound chip and a steering
                cross, and you have a game console that nobody else has.
              </p>
            }
          >
            <div className={s.screens}>
              <Plate
                name="hello"
                sizes="(min-width: 1000px) 55vw, 100vw"
                n="28 a"
                caption="The first program says hello."
                alt="A yellow-green text display saying Hello! 20 seconds"
              />
              <Plate
                name="ball"
                sizes="(min-width: 1000px) 38vw, 100vw"
                n="28 b"
                caption="The second one plays with a ball."
                alt="A small dark display with a ball bouncing in a frame"
              />
            </div>
            <ConsoleTurn />
          </Chapter>

          <Chapter
            id="chips"
            lead={
              <p>
                Put all the logic of a board into one chip and the board
                shrinks. Then look inside. You can go from the table right down
                to one of your gates, while it runs.
              </p>
            }
          >
            <ChipDive />
            <Plate
              name="gates"
              sizes="(min-width: 1000px) 78vw, 100vw"
              n={30}
              caption="An adder out of nine gates, one floor above. Orange wires are on."
              alt="The chip editor: nine NAND gates joined by orange and grey wires, a list of the processor's blocks and a supply curve"
              figureClass={s.gates}
            />
            <div className={s.organNotes}>
              <Note title="it's still your circuit">
                <p>
                  You draw the gates, put them into blocks and place the blocks
                  on the silicon. The numbers on the right come out of what you
                  drew.
                </p>
              </Note>
              <Note title="and it's fast">
                <p>
                  An 8-bit processor made of single gates reaches 51 million
                  clocks a second. If one path is too long, you see the late
                  signal arrive.
                </p>
              </Note>
            </div>
          </Chapter>

          <Chapter
            id="machines"
            className={s.machines}
            lead={
              <p>
                Put your board into something that moves. Carts, arms, drones:
                there&apos;s no ready-made vehicle in the game. A wheel grips
                because of friction and a propeller lifts because of air.
              </p>
            }
          >
            <figure className={`${s.plate} ${s.bleed}`}>
              <Clip
                file="machines"
                still="s-cart-build"
                alt="A cart is tested on the bench, drives through the garage and carries a parcel; then a drone takes off"
              />
              <Caption n={31}>From the bench to the floor, and off it.</Caption>
            </figure>
            <div className={s.chain}>
              <Note title="it's all connected">
                <p>
                  One bug in your program can end with a drone in the lake. The
                  game knows every step in between, and you can walk back
                  through them.
                </p>
              </Note>
              <ol>
                <li>The program forgets to stop a motor.</li>
                <li>
                  The motor stalls and draws nine times its normal current.
                </li>
                <li>The battery sags.</li>
                <li>
                  Your processor gets too little voltage and one signal comes
                  late.
                </li>
                <li>It steers left. The wall is on the left.</li>
              </ol>
            </div>
            <div className={s.boardPair}>
              <Plate
                name="s-drone"
                sizes="(min-width: 1000px) 60vw, 100vw"
                n={32}
                caption="A drone on its own circuit, indoors, against advice."
                alt="A small drone hovering in front of the workbench"
              />
              <Plate
                name="s-poster"
                sizes="(min-width: 1000px) 36vw, 100vw"
                n={33}
                caption="The first cart, up on a box so the wheels can spin."
                alt="A small cart with two big wheels on the bench, its wheels off the ground"
              />
              <Note title="bodies">
                <p>
                  Frames and arms come out of the body workshop too, from simple
                  shapes that may pass through each other.
                </p>
              </Note>
            </div>
          </Chapter>

          <ComingSoon n={chapters.length} />
        </main>

        <footer className={s.foot}>
          <p className={s.footTitle}>Sand to Orbit</p>
          <div className={s.actions}>
            <button type="button" className={s.download} disabled>
              Coming soon
            </button>
            <button type="button" className={s.watch} onClick={watch}>
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M3 1.5v13l11-6.5z" />
              </svg>
              Watch the trailer
            </button>
          </div>
          <details>
            <summary>Who made the sounds in the trailer</summary>
            <p>
              The music and most of the sounds were made for the game. These
              recordings are by others, cut and mixed: rain by edwardewilliams,
              relay and gear motor by MrAuralization, wheels by earthsounds,
              screws by kwahmah_02 (CC BY 3.0); oscilloscope dial by FreqMan,
              falling bricks by CGEffex and LoafDV (CC BY 4.0); toy robot by
              Pogotron (Sampling+); rolling chair by slugore, quadcopter by
              simeonradivoev (CC0), all from freesound.org. Propellers by W. N.
              Manamperi and T. Abhayapala (CC BY 4.0,
              zenodo.org/records/16196947). Light switch from the BBC Sound
              Effects archive, bbc.co.uk, © BBC.
            </p>
          </details>
          <Link href="/">jonaslsa</Link>
        </footer>
      </div>
    </>
  );
};

export default SandToOrbit;
