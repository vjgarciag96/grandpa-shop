// @vitest-environment node
import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import { contrastRatio } from './test/contrast';

type Scheme = keyof typeof tokens.color;
type Role = keyof (typeof tokens.color)['light'];
type Kind = keyof typeof tokens.contrast.floors;

const schemes = Object.keys(tokens.color) as Scheme[];
const kinds = Object.keys(tokens.contrast.floors) as Kind[];
const pairs = (kind: Kind) => tokens.contrast[kind] as [Role, Role][];

/** Each pair of `kind` that falls below its floor in `scheme`, named with its ratio. */
function shortfalls(scheme: Scheme, kind: Kind): string[] {
  const colours = tokens.color[scheme];
  const floor = tokens.contrast.floors[kind];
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

  it('name the same roles in light and dark', () => {
    expect(Object.keys(tokens.color.dark).sort()).toEqual(Object.keys(tokens.color.light).sort());
  });

  it('put every role in a contrast pair or among the decorative ones', () => {
    const checked = new Set([
      ...kinds.flatMap((kind) => pairs(kind).flat()),
      ...tokens.contrast.decorative,
    ]);

    expect(Object.keys(tokens.color.light).filter((role) => !checked.has(role))).toEqual([]);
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
});
