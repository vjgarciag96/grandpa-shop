// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { noTaps, tapped, type TapRun } from './markTaps';

/** The run after a tap at each of `times`, in order, from no taps. */
function runAfter(times: number[]): TapRun {
  return times.reduce((run, at) => tapped(run, at).run, noTaps);
}

describe('taps on the logo mark', () => {
  it('does not open on the 9th tap in a run', () => {
    const run = runAfter([0, 100, 200, 300, 400, 500, 600, 700]);

    const result = tapped(run, 800);

    expect(result.open).toBe(false);
  });

  it('opens on the 10th tap in a run', () => {
    const run = runAfter([0, 100, 200, 300, 400, 500, 600, 700, 800]);

    const result = tapped(run, 900);

    expect(result.open).toBe(true);
  });

  it('keeps counting after a gap of exactly 1500 ms', () => {
    const run = runAfter([0, 100, 200, 300, 400, 500, 600, 700, 800]);

    const result = tapped(run, 2300);

    expect(result.open).toBe(true);
  });

  it('starts again from the tap after a gap of 1501 ms', () => {
    const run = runAfter([0, 100, 200, 300, 400, 500, 600, 700, 800]);

    const result = tapped(run, 2301);

    expect(result.run).toEqual({ count: 1, lastAt: 2301 });
  });

  it('starts the run over after opening', () => {
    const run = runAfter([0, 100, 200, 300, 400, 500, 600, 700, 800]);

    const result = tapped(run, 900);

    expect(result.run).toEqual(noTaps);
  });
});
