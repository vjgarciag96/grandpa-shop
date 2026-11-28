export const TAPS_TO_OPEN = 10;
export const TAP_GAP_MS = 1500;

/** Consecutive taps on the logo mark, each within TAP_GAP_MS of the one before. `lastAt` is in milliseconds. */
export type TapRun = { readonly count: number; readonly lastAt: number | null };

export const noTaps: TapRun = { count: 0, lastAt: null };

/**
 * Counts a tap at `at` ms. A gap over TAP_GAP_MS starts again from this tap. The TAPS_TO_OPEN-th tap opens, and the
 * run starts over.
 */
export function tapped(run: TapRun, at: number): { run: TapRun; open: boolean } {
  const continues = run.lastAt !== null && at - run.lastAt <= TAP_GAP_MS;
  const count = continues ? run.count + 1 : 1;
  if (count === TAPS_TO_OPEN) return { run: noTaps, open: true };
  return { run: { count, lastAt: at }, open: false };
}
