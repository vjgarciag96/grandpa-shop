import { text } from './strings';

/**
 * What a catalogue search found, naming only the kinds with at least one match, such as "1 card found" or
 * "2 sets and 3 cards found". A kind still being searched, or whose search failed, is left out. Null when nothing was
 * found, as the no-match message says so instead.
 */
export function resultCount({ sets, cards }: { sets?: number; cards?: number }): string | null {
  const counts = [
    ...(sets ? [text.catalogue.setCount(sets)] : []),
    ...(cards ? [text.catalogue.cardCount(cards)] : []),
  ];
  return counts.length > 0 ? text.catalogue.found(counts) : null;
}
