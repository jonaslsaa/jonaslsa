import type { FC } from "react";
import Campaign from "./Campaign";
import FlipBoard from "./FlipBoard";
import NewWord from "./NewWord";
import Orbit from "./Orbit";
import SoonThree from "./SoonThree";
import s from "./sand.module.css";

const LIST = [
  [
    "your own editor",
    "Write programs in the editor you're used to. The chip on the table takes them when you save.",
  ],
  [
    "a failure as a file",
    "Send a friend the last seconds before it broke. They can measure it and mend it.",
  ],
  [
    "a real keyboard",
    "Plug in the MIDI keyboard you own and play the synthesiser you built.",
  ],
  [
    "a test rig",
    "Run a board through heat, cold and a flat battery, and print the results in its datasheet.",
  ],
] as const;

/** Everything that isn't in the game yet, in one chapter. */
const ComingSoon: FC<{ n: number }> = ({ n }) => (
  <section
    id="soon"
    className={`${s.chapter} ${s.soon}`}
    aria-labelledby="soon-title"
  >
    <header className={s.soonHead}>
      <h2 id="soon-title" className={s.unseen}>
        Coming soon
      </h2>
      <span className={s.tab} aria-hidden>
        {n}
      </span>
    </header>
    <FlipBoard />
    <div className={`${s.lead} ${s.soonLead}`}>
      <p>
        None of this is in the game yet. It comes after everything above, and
        some of it will change on the way.
      </p>
    </div>
    <Campaign />
    <NewWord />
    <SoonThree />
    <dl className={s.soonList}>
      {LIST.map(([title, text]) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
    <section id="orbit" className={s.plan} aria-labelledby="orbit-title">
      <header>
        <h3 id="orbit-title">And then, orbit</h3>
        <p>
          Radio, solar panels, a battery that has to last through the dark side.
          It&apos;s the same table, the same parts and the same physics. Only
          the mistakes are further away.
        </p>
      </header>
      <Orbit />
      <div className={s.planNotes}>
        <div>
          <h4>a way up</h4>
          <p>
            Your board has to survive the ride first. It shakes, it&apos;s loud,
            and a joint you soldered in a hurry won&apos;t make it.
          </p>
        </div>
        <div>
          <h4>ten minutes at a time</h4>
          <p>
            The town only hears the satellite while it&apos;s above the horizon.
            Then you wait for the next time round.
          </p>
        </div>
        <div>
          <h4>no way back</h4>
          <p>
            Up there you can&apos;t swap a part. Whatever goes wrong, you have
            to fix it by radio.
          </p>
        </div>
      </div>
    </section>
  </section>
);

export default ComingSoon;
