// @vitest-environment node
import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import { tokenStyleSheet } from './tokenStyleSheet';

const sheet = tokenStyleSheet(tokens);
const [lightRules, darkRules] = sheet.split('@media (prefers-color-scheme: dark)');

describe('the token style sheet', () => {
  it('lets native controls follow the light or dark scheme', () => {
    expect(lightRules).toContain('color-scheme: light dark;');
  });

  it('sets each light colour on the root, named after its role', () => {
    expect(lightRules).toContain(`--color-primary: ${tokens.color.light.primary};`);
    expect(lightRules).toContain(`--color-surface-bright: ${tokens.color.light.surfaceBright};`);
    expect(lightRules).toContain(
      `--color-on-selected-container: ${tokens.color.light.onSelectedContainer};`,
    );
  });

  it('sets each dark colour on the root only when the OS asks for dark', () => {
    expect(darkRules).toContain(`--color-primary: ${tokens.color.dark.primary};`);
    expect(darkRules).toContain(`--color-binder-page: ${tokens.color.dark.binderPage};`);
    expect(lightRules).not.toContain(tokens.color.dark.binderPage);
  });

  it('names every colour role in each scheme', () => {
    const roles = Object.keys(tokens.color.light).length;

    expect(lightRules.match(/--color-/g)).toHaveLength(roles);
    expect(darkRules.match(/--color-/g)).toHaveLength(roles);
  });

  it('keeps the type, shape, layout, and motion tokens out of the dark rules', () => {
    expect(lightRules).toContain(`--font-body: ${tokens.typography.body};`);
    expect(lightRules).toContain(`--space-slot: ${tokens.space.slot}px;`);
    expect(lightRules).toContain(`--sheet-height: ${tokens.layout.sheetHeightPercent}dvh;`);
    expect(lightRules).toContain(`--page-flip: ${tokens.motion.pageFlipMs}ms;`);
    expect(darkRules).not.toContain('--space-slot');
  });
});
