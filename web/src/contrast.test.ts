// @vitest-environment node
import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import { contrastRatio } from './test/contrast';

type Scheme = keyof typeof tokens.color;
type Role = keyof (typeof tokens.color)['light'];
type Kind = keyof typeof tokens.contrast;

/**
 * WCAG 2 AA asks 4.5:1 for text and 3:1 for outlines, rings, and other non-text marks. Neighbouring surfaces at 1.15:1
 * is this app's own floor.
 */
const floors: Record<Kind, number> = { text: 4.5, outline: 3, surface: 1.15 };

/** The only roles that carry no meaning, so they meet no floor. */
const decorative = ['foil', 'outlineVariant'];

const schemes = Object.keys(tokens.color) as Scheme[];
const kinds = Object.keys(floors) as Kind[];
const pairs = (kind: Kind) => tokens.contrast[kind] as [Role, Role][];

/** Each pair of `kind` that falls below its floor in `scheme`, named with its ratio. */
function shortfalls(scheme: Scheme, kind: Kind): string[] {
  const colours = tokens.color[scheme];
  const floor = floors[kind];
  return pairs(kind).flatMap(([front, back]) => {
    const ratio = contrastRatio(colours[front], colours[back]);
    return ratio >= floor
      ? []
      : [`${scheme}: ${front} on ${back} is ${ratio.toFixed(2)}:1, below ${floor}:1`];
  });
}

describe('the colour tokens', () => {
  describe.each(schemes)('in %s', (scheme) => {
    it.each(kinds)('meet the %s contrast floor in every pair', (kind) => {
      expect(shortfalls(scheme, kind)).toEqual([]);
    });
  });

  it('list pairs of text, outlines, and surfaces only', () => {
    expect(Object.keys(tokens.contrast).sort()).toEqual([...kinds].sort());
  });

  it('name the same roles in light and dark', () => {
    expect(Object.keys(tokens.color.dark).sort()).toEqual(Object.keys(tokens.color.light).sort());
  });

  it('put every role but the decorative ones in a contrast pair', () => {
    const paired = new Set<string>(kinds.flatMap((kind) => pairs(kind).flat()));

    expect(
      Object.keys(tokens.color.light)
        .filter((role) => !paired.has(role))
        .sort(),
    ).toEqual(decorative);
  });
});

describe('the contrast ratio', () => {
  it('is 21:1 for black on white, in either order', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21);
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21);
  });

  it('is 1:1 for a colour on itself', () => {
    expect(contrastRatio('#224B87', '#224B87')).toBe(1);
  });

  // Reference values from the WebAIM contrast checker.
  it.each([
    ['#767676', '#FFFFFF', 4.54],
    ['#777777', '#FFFFFF', 4.48],
    ['#0000FF', '#FFFFFF', 8.59],
    ['#FF0000', '#FFFFFF', 4.0],
  ])('is the WCAG ratio for %s on %s, %s:1', (front, back, ratio) => {
    expect(contrastRatio(front, back)).toBeCloseTo(ratio, 2);
  });
});
