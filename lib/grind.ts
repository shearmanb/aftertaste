// The Ode Gen 2 has 31 clicks: each number from 1 to 11, with two clicks between.
// People write the in-between clicks differently, so the stepper follows whatever
// notation the saved settings already use.

const LADDERS = [
  [0, 0.1, 0.2], // 5, 5.1, 5.2, 6
  [0, 0.3, 0.7],
  [0, 0.33, 0.67],
  [0, 0.5],
];
const TENTHS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

export const GRIND_MIN = 1;
export const GRIND_MAX = 11;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The fractions used between whole numbers, judged from settings already saved. */
export function grindLadder(saved: number[]): number[] {
  const fractions = saved.map((s) => round2(s - Math.floor(s)));
  return LADDERS.find((ladder) => fractions.every((f) => ladder.includes(f))) ?? TENTHS;
}

/** One click finer (-1) or coarser (+1). A value off the ladder snaps onto it. */
export function stepGrind(value: number, direction: 1 | -1, ladder: number[]): number {
  const stops: number[] = [];
  for (let n = GRIND_MIN; n <= GRIND_MAX; n++) {
    for (const f of ladder) if (n + f <= GRIND_MAX) stops.push(round2(n + f));
  }
  if (Number.isNaN(value)) return 6;
  return direction > 0
    ? stops.find((s) => s > value + 0.001) ?? GRIND_MAX
    : stops.findLast((s) => s < value - 0.001) ?? GRIND_MIN;
}

export const validGrind = (n: number | null) => n != null && n >= GRIND_MIN && n <= GRIND_MAX;
