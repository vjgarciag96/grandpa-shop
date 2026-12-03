// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DRAG_TURN_DWELL_MS, TURN_EDGE_PX } from './tokens';

describe('the turn edge tokens', () => {
  it('make each turn edge as wide as the least touch target', () => {
    expect(TURN_EDGE_PX).toBe(48);
  });

  it('turn the spread after a held card waits 600 ms at an edge', () => {
    expect(DRAG_TURN_DWELL_MS).toBe(600);
  });
});
