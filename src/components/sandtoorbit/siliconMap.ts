// The two free places on the silicon, in the pictures' own 1920 by 1080. Blender said where they lie.
export const LOOKS = 16;
export const BLOCKS: { name: string; shape: string; at: [number, number] }[] = [
  {
    name: "smaller",
    shape: "M794 544 L1041 479 L969 428 L733 485 Z",
    at: [884, 484],
  },
  {
    name: "keep",
    shape: "M871 617 L1130 543 L1048 484 L800 549 Z",
    at: [962, 548],
  },
];
