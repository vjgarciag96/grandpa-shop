// @vitest-environment node
import { describe, expect, it } from 'vitest';
import tokens from './tokens.json';
import { tokenStyleSheet } from './tokenStyleSheet';

const sheet = tokenStyleSheet(tokens);
const [lightRules, darkRules] = sheet.split('@media (prefers-color-scheme: dark)');

/** The `name: value` declarations in `rules`, in order. */
function declarations(rules: string): [string, string][] {
  return [...rules.matchAll(/([\w-]+): ([^;]+);/g)].map(([, name, value]) => [name, value]);
}

const colours = (rules: string) =>
  declarations(rules).filter(([name]) => name.startsWith('--color-'));
const others = (rules: string) =>
  declarations(rules).filter(([name]) => !name.startsWith('--color-'));

/** `surfaceBright` → `--color-surface-bright`, each with its value. */
const expectedColours = (scheme: Record<string, string>) =>
  Object.entries(scheme).map(([role, value]) => [
    `--color-${role.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`,
    value,
  ]);

describe('the token style sheet', () => {
  it('sets every light colour on the root with its own value, named after its role', () => {
    expect(colours(lightRules)).toEqual(expectedColours(tokens.color.light));
  });

  it('sets every dark colour with its own value only when the OS asks for dark', () => {
    expect(darkRules.trimStart()).toMatch(/^\{ :root \{/);
    expect(colours(darkRules)).toEqual(expectedColours(tokens.color.dark));
  });

  it('sets the colour scheme, type, shape, layout, and motion tokens on the root, with their units', () => {
    expect(others(lightRules)).toEqual([
      ['color-scheme', 'light dark'],
      ['--font-body', "system-ui, -apple-system, 'Segoe UI', sans-serif"],
      ['--type-headline', '32px'],
      ['--type-title-large', '24px'],
      ['--type-title', '20px'],
      ['--type-body', '16px'],
      ['--type-body-small', '14px'],
      ['--type-label-small', '12px'],
      ['--space-slot', '8px'],
      ['--radius-card', '8px'],
      ['--radius-surface', '16px'],
      ['--radius-dialog', '28px'],
      ['--target-size', '48px'],
      ['--pocket-aspect', '59 / 86'],
      ['--pocket-gap', '10px'],
      ['--page-padding', '12px'],
      ['--board-padding', '18px'],
      ['--spine', '36px'],
      ['--shelf-spine-width', '56px'],
      ['--shelf-spine-height', '192px'],
      ['--empty-slot-stroke', '1px'],
      ['--aim-stroke', '2px'],
      ['--panel-width', '360px'],
      ['--sheet-height', '50dvh'],
      ['--drag-ghost-opacity', '0.85'],
      ['--drag-ghost-removing-opacity', '0.5'],
      ['--idle-panel-opacity', '0.5'],
      ['--page-flip', '480ms'],
      ['--easing', 'cubic-bezier(0.2, 0.8, 0.2, 1)'],
    ]);
  });

  it('sets nothing but colours in the dark rules', () => {
    expect(others(darkRules)).toEqual([]);
  });
});
