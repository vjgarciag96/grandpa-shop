import type { TurnDirection } from './binder';
import type { Point, Rect } from './pocketGeometry';

/** Which ways the open spread can turn. */
export type Turns = { readonly back: boolean; readonly forward: boolean };

/**
 * The edge of [board] the pointer holds a card at, when that edge can turn the spread and the card touches the binder.
 * Each edge is a band [band] wide and the board's full height, measured in from its outer side: the left one turns
 * back, the right one forward. Where the board is narrower than two bands, back wins.
 */
export function turnEdgeAt(
  pointer: Point,
  board: Rect,
  band: number,
  turns: Turns,
  onBinder: boolean,
): TurnDirection | null {
  if (!onBinder) return null;
  const right = board.left + board.width;
  const bottom = board.top + board.height;
  if (pointer.y < board.top || pointer.y > bottom) return null;
  if (pointer.x >= board.left && pointer.x < board.left + band) {
    return turns.back ? 'back' : null;
  }
  if (pointer.x > right - band && pointer.x <= right) {
    return turns.forward ? 'forward' : null;
  }
  return null;
}
