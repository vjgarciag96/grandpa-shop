import type { Card } from './catalogue';

/** Every frame, in the default order. */
export const FRAMES = [
  'Normal',
  'Effect',
  'Ritual',
  'Fusion',
  'Synchro',
  'Xyz',
  'Pendulum',
  'Link',
  'Spell',
  'Trap',
] as const;

/** What a card is, as the colour of its printed frame shows it. */
export type Frame = (typeof FRAMES)[number];

/** The monster frames a type can name, in the order they win: a Pendulum Fusion is a Fusion. */
const NAMED_MONSTER_FRAMES = [
  'Fusion',
  'Synchro',
  'Xyz',
  'Link',
  'Ritual',
  'Pendulum',
  'Normal',
] as const;

/**
 * The card's frame: Spell or Trap by kind; for a monster the first of Fusion, Synchro, Xyz, Link, Ritual, then
 * Pendulum, then Normal that its type names, and Effect otherwise.
 */
export function frameOf({ kind, type }: Pick<Card, 'kind' | 'type'>): Frame {
  if (kind !== 'Monster') return kind;
  // Whole words, ignoring case, so YGOPRODeck's "XYZ" is Xyz.
  const words = new Set(type.toLowerCase().split(' '));
  return NAMED_MONSTER_FRAMES.find((frame) => words.has(frame.toLowerCase())) ?? 'Effect';
}

/**
 * A full frame order from a saved value: known frames in their saved order, unknown and repeated ones dropped, missing
 * ones added in default order; the default for anything that is not an array.
 */
export function frameOrderFrom(value: unknown): readonly Frame[] {
  if (!Array.isArray(value)) return FRAMES;
  const saved = new Set(value.filter(isFrame));
  return [...saved, ...FRAMES.filter((frame) => !saved.has(frame))];
}

/** `order` with `frame` one place earlier or later; `order` itself when it is already first or last. */
export function moved(
  order: readonly Frame[],
  frame: Frame,
  direction: 'up' | 'down',
): readonly Frame[] {
  const from = order.indexOf(frame);
  const to = direction === 'up' ? from - 1 : from + 1;
  if (to < 0 || to >= order.length) return order;
  const next = [...order];
  next[from] = order[to];
  next[to] = frame;
  return next;
}

function isFrame(value: unknown): value is Frame {
  return FRAMES.some((frame) => frame === value);
}
