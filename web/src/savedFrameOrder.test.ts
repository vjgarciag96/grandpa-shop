import { describe, expect, it, vi } from 'vitest';
import { frameOrderFrom, loadFrameOrder, saveFrameOrder } from './savedFrameOrder';

const FRAME_ORDER_KEY = 'grandpa-shop.frame-order.v1';

const DEFAULT_ORDER = [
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
];

const SPELL_FIRST = [
  'Spell',
  'Normal',
  'Effect',
  'Ritual',
  'Fusion',
  'Synchro',
  'Xyz',
  'Pendulum',
  'Link',
  'Trap',
] as const;

describe('the saved frame order', () => {
  it('is the default when none is saved', () => {
    expect(loadFrameOrder()).toEqual(DEFAULT_ORDER);
  });

  it('loads the order that was saved', () => {
    saveFrameOrder(SPELL_FIRST);

    expect(loadFrameOrder()).toEqual(SPELL_FIRST);
  });

  it('is the default when the saved value is not JSON', () => {
    localStorage.setItem(FRAME_ORDER_KEY, '[Spell');

    expect(loadFrameOrder()).toEqual(DEFAULT_ORDER);
  });

  it('is the default when storage refuses to be read', () => {
    localStorage.setItem(FRAME_ORDER_KEY, JSON.stringify(SPELL_FIRST));
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage is disabled', 'SecurityError');
    });

    expect(loadFrameOrder()).toEqual(DEFAULT_ORDER);
  });

  it('ignores storage that refuses to be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError');
    });

    expect(() => saveFrameOrder(SPELL_FIRST)).not.toThrow();
  });
});

describe('frameOrderFrom', () => {
  it.each([null, 'x', {}])('gives the default order for %j', (value) => {
    expect(frameOrderFrom(value)).toEqual([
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
    ]);
  });

  it('keeps the saved frames first and adds the missing ones in default order', () => {
    expect(frameOrderFrom(['Trap', 'Normal'])).toEqual([
      'Trap',
      'Normal',
      'Effect',
      'Ritual',
      'Fusion',
      'Synchro',
      'Xyz',
      'Pendulum',
      'Link',
      'Spell',
    ]);
  });

  it('drops an unknown frame and a repeated one', () => {
    expect(frameOrderFrom(['Spell', 'Token', 'Spell', 'Normal'])).toEqual([
      'Spell',
      'Normal',
      'Effect',
      'Ritual',
      'Fusion',
      'Synchro',
      'Xyz',
      'Pendulum',
      'Link',
      'Trap',
    ]);
  });
});
