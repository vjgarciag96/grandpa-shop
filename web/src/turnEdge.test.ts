// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { turnEdgeAt, type Turns } from './turnEdge';

// The board spans x 70–800 and y 70–588, as the binder does side by side with 344px pages, a 6px spine, and 18px of board.
const board = { left: 70, top: 70, width: 730, height: 518 };
const band = 48;
const bothWays: Turns = { back: true, forward: true };
const row = 173;

describe('the edge a held card turns the spread from', () => {
  it("is back at the board's left edge", () => {
    expect(turnEdgeAt({ x: 70, y: row }, board, band, bothWays, true)).toBe('back');
  });

  it('is back just inside the back band', () => {
    expect(turnEdgeAt({ x: 117.9, y: row }, board, band, bothWays, true)).toBe('back');
  });

  it('is none where the back band ends', () => {
    expect(turnEdgeAt({ x: 118, y: row }, board, band, bothWays, true)).toBeNull();
  });

  it('is none over the spine', () => {
    expect(turnEdgeAt({ x: 435, y: row }, board, band, bothWays, true)).toBeNull();
  });

  it('is none where the forward band begins', () => {
    expect(turnEdgeAt({ x: 752, y: row }, board, band, bothWays, true)).toBeNull();
  });

  it('is forward just inside the forward band', () => {
    expect(turnEdgeAt({ x: 752.1, y: row }, board, band, bothWays, true)).toBe('forward');
  });

  it("is forward at the board's right edge", () => {
    expect(turnEdgeAt({ x: 800, y: row }, board, band, bothWays, true)).toBe('forward');
  });

  it('is none just left of the board', () => {
    expect(turnEdgeAt({ x: 69.9, y: row }, board, band, bothWays, true)).toBeNull();
  });

  it('is none just right of the board', () => {
    expect(turnEdgeAt({ x: 800.1, y: row }, board, band, bothWays, true)).toBeNull();
  });

  it('is none above the board', () => {
    expect(turnEdgeAt({ x: 80, y: 60 }, board, band, bothWays, true)).toBeNull();
  });

  it('is none below the board', () => {
    expect(turnEdgeAt({ x: 80, y: 600 }, board, band, bothWays, true)).toBeNull();
  });

  it("is back on the board's top edge", () => {
    expect(turnEdgeAt({ x: 80, y: 70 }, board, band, bothWays, true)).toBe('back');
  });

  it('is none just above the board', () => {
    expect(turnEdgeAt({ x: 80, y: 69.9 }, board, band, bothWays, true)).toBeNull();
  });

  it("is back on the board's bottom edge", () => {
    expect(turnEdgeAt({ x: 80, y: 588 }, board, band, bothWays, true)).toBe('back');
  });

  it('is none just below the board', () => {
    expect(turnEdgeAt({ x: 80, y: 588.1 }, board, band, bothWays, true)).toBeNull();
  });

  it('is back where both bands overlap on a board narrower than two bands', () => {
    const narrow = { left: 0, top: 0, width: 80, height: 200 };

    expect(turnEdgeAt({ x: 40, y: 100 }, narrow, band, bothWays, true)).toBe('back');
  });

  it('is none at the left edge of the first spread', () => {
    const forwardOnly = { back: false, forward: true };

    expect(turnEdgeAt({ x: 80, y: row }, board, band, forwardOnly, true)).toBeNull();
  });

  it('is none at the right edge of the last spread', () => {
    const backOnly = { back: true, forward: false };

    expect(turnEdgeAt({ x: 790, y: row }, board, band, backOnly, true)).toBeNull();
  });

  it('is none while the card is off the binder', () => {
    expect(turnEdgeAt({ x: 80, y: row }, board, band, bothWays, false)).toBeNull();
  });
});

// Stacked on a phone, the board spans x 16–374 and both pages sit one above the other.
describe('the edge a held card turns stacked pages from', () => {
  const stacked = { left: 16, top: 120, width: 358, height: 900 };

  it("is back at the board's left edge", () => {
    expect(turnEdgeAt({ x: 30, y: 300 }, stacked, band, bothWays, true)).toBe('back');
  });

  it("is forward at the board's right edge", () => {
    expect(turnEdgeAt({ x: 360, y: 300 }, stacked, band, bothWays, true)).toBe('forward');
  });

  it('is none in the middle of the pages', () => {
    expect(turnEdgeAt({ x: 195, y: 300 }, stacked, band, bothWays, true)).toBeNull();
  });
});
