import { useCallback, useEffect, useRef, useState } from "react";

/** The eight resistors of the organ and the notes they give. */
export const NOTES = [
  { ohms: "47.5 kΩ", note: 207.7 },
  { ohms: "38.5 kΩ", note: 233.1 },
  { ohms: "31.4 kΩ", note: 261.6 },
  { ohms: "28.4 kΩ", note: 277.2 },
  { ohms: "18.7 kΩ", note: 311.1 },
  { ohms: "11.7 kΩ", note: 349.2 },
  { ohms: "5.78 kΩ", note: 392.0 },
  { ohms: "3.25 kΩ", note: 415.3 },
];

/** Two transistors taking turns make a square wave with rounded shoulders, and a small speaker keeps the lows out. */
export function useOrgan() {
  const audio = useRef<AudioContext | null>(null);
  const [pressed, setPressed] = useState<number | null>(null);
  useEffect(() => () => void audio.current?.close(), []);

  const play = useCallback((i: number) => {
    const key = NOTES[i];
    if (!key) return;
    const ctx = (audio.current ??= new AudioContext());
    void ctx.resume();
    const now = ctx.currentTime;
    const tone = ctx.createOscillator();
    const cone = ctx.createBiquadFilter();
    const paper = ctx.createBiquadFilter();
    const level = ctx.createGain();
    tone.type = "square";
    tone.frequency.value = key.note;
    cone.type = "highpass";
    cone.frequency.value = 260;
    paper.type = "lowpass";
    paper.frequency.value = 2600;
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(0.09, now + 0.006);
    level.gain.setValueAtTime(0.09, now + 0.34);
    level.gain.linearRampToValueAtTime(0, now + 0.38);
    tone.connect(cone).connect(paper).connect(level).connect(ctx.destination);
    tone.start(now);
    tone.stop(now + 0.4);
    setPressed(i);
    setTimeout(() => setPressed((p) => (p === i ? null : p)), 380);
  }, []);

  return { pressed, setPressed, play };
}
