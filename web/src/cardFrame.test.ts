// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { FRAMES, frameOf, frameOrderFrom, moved } from './cardFrame';

describe('frameOf', () => {
  it.each([
    ['Normal Monster', 'Normal'],
    ['Normal Tuner Monster', 'Normal'],
    ['Effect Monster', 'Effect'],
    ['Flip Effect Monster', 'Effect'],
    ['Tuner Monster', 'Effect'],
    ['Toon Monster', 'Effect'],
    ['Ritual Monster', 'Ritual'],
    ['Ritual Effect Monster', 'Ritual'],
    ['Fusion Monster', 'Fusion'],
    ['Synchro Tuner Monster', 'Synchro'],
    ['XYZ Monster', 'Xyz'],
    ['Link Monster', 'Link'],
    ['Pendulum Normal Monster', 'Pendulum'],
    ['Pendulum Effect Monster', 'Pendulum'],
    ['Pendulum Effect Fusion Monster', 'Fusion'],
    ['XYZ Pendulum Effect Monster', 'Xyz'],
    ['Synchro Pendulum Effect Monster', 'Synchro'],
    ['Pendulum Effect Ritual Monster', 'Ritual'],
  ])('frames a "%s" as %s', (type, frame) => {
    expect(frameOf({ kind: 'Monster', type })).toBe(frame);
  });

  it('frames a Spell Card as Spell', () => {
    expect(frameOf({ kind: 'Spell', type: 'Spell Card' })).toBe('Spell');
  });

  it('frames a Trap Card as Trap', () => {
    expect(frameOf({ kind: 'Trap', type: 'Trap Card' })).toBe('Trap');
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

describe('moved', () => {
  it('puts Trap before Spell when Trap moves up', () => {
    expect(moved(FRAMES, 'Trap', 'up')).toEqual([
      'Normal',
      'Effect',
      'Ritual',
      'Fusion',
      'Synchro',
      'Xyz',
      'Pendulum',
      'Link',
      'Trap',
      'Spell',
    ]);
  });

  it('puts Normal after Effect when Normal moves down', () => {
    expect(moved(FRAMES, 'Normal', 'down').slice(0, 3)).toEqual(['Effect', 'Normal', 'Ritual']);
  });

  it('returns the order itself when the first frame moves up', () => {
    expect(moved(FRAMES, 'Normal', 'up')).toBe(FRAMES);
  });

  it('returns the order itself when the last frame moves down', () => {
    expect(moved(FRAMES, 'Trap', 'down')).toBe(FRAMES);
  });
});
