import { describe, expect, it } from 'vitest';
import { resultCount } from './resultCount';

describe('counting what a catalogue search found', () => {
  it('names only the cards when no set matches', () => {
    const count = resultCount({ sets: 0, cards: 1 });

    expect(count).toBe('1 card found');
  });

  it('names only the sets when no card matches', () => {
    const count = resultCount({ sets: 2, cards: 0 });

    expect(count).toBe('2 sets found');
  });

  it('names both kinds when both match', () => {
    const count = resultCount({ sets: 2, cards: 3 });

    expect(count).toBe('2 sets and 3 cards found');
  });

  it('names the cards found while the sets are still being searched', () => {
    const count = resultCount({ cards: 3 });

    expect(count).toBe('3 cards found');
  });

  it('gives no count when neither kind matches', () => {
    const count = resultCount({ sets: 0, cards: 0 });

    expect(count).toBeNull();
  });
});
