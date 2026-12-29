/** A place in the picture, from 0 to 1, and how near it is: 1 is the front edge, 0 the wall. */
type Place = [x: number, y: number, near: number];
export type TownMap = {
  size: [number, number];
  points: Record<
    "lamp" | "cross0" | "cross1" | "farmbulb" | "shopbulb" | "needle",
    Place
  >;
  needle: [right: number, up: number];
  hands: Record<
    "lever" | "lightlever",
    [x0: number, y0: number, x1: number, y1: number, near: number]
  >;
};
// Made by art/town/page/install.mjs
export const wide: TownMap = {
  size: [2560, 1137],
  points: {
    lamp: [0.31678, 0.63765, 0.69712],
    cross0: [0.72247, 0.63887, 0.40678],
    cross1: [0.72827, 0.63887, 0.40678],
    farmbulb: [0.20254, 0.12775, 0.68455],
    shopbulb: [0.9084, 0.42004, 0.61768],
    needle: [0.90996, 0.93068, 0.99341],
  },
  needle: [0.02783, 0.06085],
  hands: {
    lever: [0.3375, 0.83729, 0.38438, 0.99912, 0.9921],
    lightlever: [0.55625, 0.83729, 0.60938, 0.99912, 0.99199],
  },
};
export const tall: TownMap = {
  size: [1080, 1689],
  points: {
    lamp: [0.08132, 0.59911, 0.83213],
    cross0: [0.80803, 0.54111, 0.86497],
    cross1: [0.82244, 0.54111, 0.86497],
    farmbulb: [0.2163, 0.18732, 0.64032],
    shopbulb: [0.91795, 0.4409, 0.82595],
    needle: [0.87598, 0.80483, 0.98382],
  },
  needle: [0.06786, 0.03968],
  hands: {
    lever: [0.24444, 0.74364, 0.35556, 0.85258, 1],
    lightlever: [0.32593, 0.74364, 0.45185, 0.85258, 1],
  },
};
