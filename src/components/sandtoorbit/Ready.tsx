import type { FC } from "react";
import s from "./sand.module.css";

// The finished circuits that come with the game, and what it tells you to try first.
const CIRCUITS = [
  ["Eight notes", "Flip the switch, then turn a knob."],
  ["Touch organ", "Touch a pad with the red wire."],
  ["Light link", "Turn its white lamp away."],
  ["Digital clock", "Hours and Minutes set it."],
  ["Night light", "Turn the white light down until the lamp comes on."],
  ["Own processor", "Take off one of the eight data wires."],
  ["Blinking program", "Turn the knob, then change the program."],
  ["Siren", "Hold the button, then let go."],
  ["Howling amplifier", "Turn the knob up slowly."],
  ["Doorbell", "Press the button."],
  ["Stairs light", "Press the button and wait."],
  ["Stopwatch", "Flip Go. Zero puts it back."],
  ["Dice", "Hold the button, then let go."],
  ["Who was first", "Two players, one button each."],
  ["Adding machine", "Set two numbers with the switches."],
  ["Telegraph", "Tap the key."],
  ["Level bar", "Turn the knob."],
  ["Dimmer", "Turn the knob."],
  ["Cut wire alarm", "Pull out the long red wire."],
  ["Oscillator", "Turn the knob."],
  ["Amplifier", "Turn the knob."],
  ["Filter", "Turn the knob: rough on one side, smooth on the other."],
  ["Level switch", "Turn the knob up and down, slowly."],
  ["Latch", "Two buttons, and it remembers which one was last."],
  ["One-pulse timer", "Press the button. A short press will do."],
  ["Counter", "Press the button. Then take C1 off and press again."],
  ["Digits", "Pull one of the seven wires."],
  ["Power switch", "Flip Go: a little current starts a big one."],
  ["Regulator", "Turn the knob down. Two lamps fade, one stays."],
  ["Converter", "Turn the knob and read the lamps: 1, 2, 4, 8."],
  ["Serial link", "Flip a switch, then turn Slower up and watch it arrive."],
  ["Memory", "Hold Record, tap a rhythm on Key, let go."],
  ["Step sequencer", "Flip a few switches for a rhythm."],
  ["Processor", "Turn Slower up and watch it count."],
] as const;

const Ready: FC = () => (
  <section className={s.ready} aria-labelledby="ready">
    <h3 id="ready">finished circuits</h3>
    <p>They come with the game. Open one, play with it, then take it apart.</p>
    <dl>
      {CIRCUITS.map(([name, say]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{say}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export default Ready;
