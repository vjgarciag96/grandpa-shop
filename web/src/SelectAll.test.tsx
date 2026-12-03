import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { openApp, type User } from './test/app';
import { saveElevenCopies } from './test/binder';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

const bar = () => screen.getByRole('group', { name: 'Selecting copies' });

const selectedCount = () => within(bar()).getByRole('status').textContent;

const selectAllButton = () =>
  within(bar()).getByRole<HTMLButtonElement>('button', { name: 'Select all copies' });

const pressedOn = (page: number) =>
  within(screen.getByRole('region', { name: `Page ${page}` }))
    .queryAllByRole('button', { name: /: Dark Magician$/ })
    .map((pocket) => pocket.getAttribute('aria-pressed'));

const confirmation = () => screen.getByRole('dialog', { name: 'Clear 11 copies?' });

const turnToPages2And3 = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Next spread' }));

async function startSelecting(user: User) {
  await user.click(screen.getByRole('button', { name: 'Select' }));
}

/** Selects every copy, asks to clear them, and confirms. */
async function clearEveryCopy(user: User) {
  await user.click(selectAllButton());
  await user.click(within(bar()).getByRole('button', { name: 'Clear selected' }));
  await user.click(within(confirmation()).getByRole('button', { name: 'Clear 11 copies' }));
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('pressing Select all copies', () => {
  it('selects the 11 copies of the binder', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await user.click(selectAllButton());

    expect(selectedCount()).toBe('11 selected');
  });

  it('selects the 9 copies on page 1', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await user.click(selectAllButton());

    expect(pressedOn(1)).toEqual(Array(9).fill('true'));
  });

  it('selects the copies on page 2, which the spread did not show', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(selectAllButton());

    await turnToPages2And3(user);

    expect(pressedOn(2)).toEqual(['true', 'true']);
  });

  it('a second time takes none of them out', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(selectAllButton());

    await user.click(selectAllButton());

    expect(selectedCount()).toBe('11 selected');
  });

  it('adds back a copy taken out of the selection', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(selectAllButton());
    await user.click(screen.getByRole('button', { name: 'Page 1, slot 3: Dark Magician' }));

    await user.click(selectAllButton());

    expect(selectedCount()).toBe('11 selected');
  });

  it('leaves nothing to undo, since the binder is unchanged', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await user.click(selectAllButton());

    expect(screen.getByRole('button', { name: 'Undo' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('is disabled once the binder holds no copies', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await clearEveryCopy(user);

    expect(selectAllButton().disabled).toBe(true);
  });
});

describe('Ctrl+A or Cmd+A', () => {
  it.each([
    ['Ctrl+A', '{Control>}a{/Control}'],
    ['Cmd+A', '{Meta>}a{/Meta}'],
  ])('%s selects the 11 copies of the binder while selecting', async (_, keys) => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await user.keyboard(keys);

    expect(selectedCount()).toBe('11 selected');
  });

  it('selects the 11 copies with Caps Lock on, which sends a capital A', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    fireEvent.keyDown(document.body, { key: 'A', ctrlKey: true });

    expect(selectedCount()).toBe('11 selected');
  });

  it('selects nothing on A without Ctrl or Cmd', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await user.keyboard('a');

    expect(selectedCount()).toBe('0 selected');
  });

  it("keeps the browser from selecting the page's text while selecting", async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    const notPrevented = fireEvent.keyDown(document.body, { key: 'a', ctrlKey: true });

    expect(notPrevented).toBe(false);
  });

  it('does not start selecting', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await user.keyboard('{Control>}a{/Control}');

    expect([
      screen.queryByRole('button', { name: 'Select' }) !== null,
      screen.queryByRole('group', { name: 'Selecting copies' }),
    ]).toEqual([true, null]);
  });

  it("is left to the browser while not selecting, so it selects the page's text", () => {
    saveElevenCopies();
    openApp();

    const notPrevented = fireEvent.keyDown(document.body, { key: 'a', ctrlKey: true });

    expect(notPrevented).toBe(true);
  });

  it('is left to a text field, and selects nothing', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    const field = document.body.appendChild(document.createElement('input'));

    const notPrevented = fireEvent.keyDown(field, { key: 'a', ctrlKey: true });

    field.remove();
    expect([notPrevented, selectedCount()]).toEqual([true, '0 selected']);
  });

  it('leaves 0 selected once the binder holds no copies', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await clearEveryCopy(user);

    await user.keyboard('{Control>}a{/Control}');

    expect(selectedCount()).toBe('0 selected');
  });

  it('selects nothing while the Clear selected confirmation is open', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(screen.getByRole('button', { name: 'Page 1, slot 1: Dark Magician' }));
    await user.click(within(bar()).getByRole('button', { name: 'Clear selected' }));

    await user.keyboard('{Control>}a{/Control}');

    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('Clear 1 copy?');
  });
});
