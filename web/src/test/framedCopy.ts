import type { Condition, Copy } from '../binder';
import type { Card } from '../catalogue';

/** A copy of a one-printing card named `name`, of the given kind and type, in `condition` (Near Mint unless given). */
export function framedCopy(
  name: string,
  kind: Card['kind'],
  type: string,
  condition: Condition = 'Near Mint',
): Copy {
  const printing = { setCode: `TST-${name}`, setName: 'Test Set', rarity: 'Common' };
  return {
    card: { passcode: 1, name, kind, type, text: '', printings: [printing] },
    printing,
    condition,
  };
}
