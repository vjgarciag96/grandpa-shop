import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { openApp, type User } from './test/app';
import { saveBinderWith, savedDarkMagician, savedPotOfGreed } from './test/binder';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

const settingsDialog = () => screen.getByRole('dialog', { name: 'Binder settings' });

const compactAction = () =>
  within(settingsDialog()).getByRole<HTMLButtonElement>('button', { name: 'Compact binder' });

const confirmation = () =>
  screen.getByRole('dialog', { name: /^Move \d+ (copy|copies) up to close the gaps\?$/ });

const announcement = () => document.querySelector('.binder__announcement')?.textContent?.trim();

const undoButton = () => screen.getByRole('button', { name: 'Undo' });

/** Saves a binder with Dark Magician on page 1, slot 1, page 1 slot 2 empty, and Pot of Greed on page 1, slot 3 and page 2, slot 1. */
function saveCopiesAroundAGap() {
  saveBinderWith({ 0: savedDarkMagician, 2: savedPotOfGreed, 9: savedPotOfGreed });
}

async function openSettings(user: User) {
  await user.click(screen.getByRole('button', { name: 'Binder settings' }));
}

async function askToCompact(user: User) {
  await openSettings(user);
  await user.click(compactAction());
}

async function compactTwoCopies(user: User) {
  await askToCompact(user);
  await user.click(within(confirmation()).getByRole('button', { name: 'Move 2 copies' }));
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('a binder with nothing to compact', () => {
  it('offers no compacting when the binder is empty', async () => {
    const { user } = openApp();

    await openSettings(user);

    expect(compactAction().disabled).toBe(true);
  });

  it('offers no compacting when every slot holds a copy', async () => {
    saveBinderWith(
      Object.fromEntries(Array.from({ length: 360 }, (_, index) => [index, savedDarkMagician])),
    );
    const { user } = openApp();

    await openSettings(user);

    expect(compactAction().disabled).toBe(true);
  });

  it('offers no compacting when the copies already fill the first slots', async () => {
    saveBinderWith({ 0: savedDarkMagician, 1: savedPotOfGreed, 2: savedDarkMagician });
    const { user } = openApp();

    await openSettings(user);

    expect(compactAction().disabled).toBe(true);
  });
});

describe('asking to compact a binder with a gap at page 1, slot 2', () => {
  it('names the 2 copies that move in the title', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();

    await askToCompact(user);

    expect(confirmation().getAttribute('aria-label')).toBe('Move 2 copies up to close the gaps?');
  });

  it('says the 3 copies fill page 1, slot 1 to page 1, slot 3', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();

    await askToCompact(user);

    expect(
      within(confirmation()).getByText(
        'The 3 copies fill page 1, slot 1 to page 1, slot 3, in the same order.',
      ),
    ).toBeTruthy();
  });

  it('confirms with Move 2 copies, after Cancel', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();

    await askToCompact(user);

    expect(
      within(confirmation())
        .getAllByRole('button', { name: /^(Cancel|Move)/ })
        .map((button) => button.textContent),
    ).toEqual(['Cancel', 'Move 2 copies']);
  });

  it('puts the settings out of reach while it asks', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();

    await askToCompact(user);

    expect(settingsDialog().closest('[inert]')).not.toBeNull();
  });
});

describe('asking to compact a binder with one copy', () => {
  it('speaks of 1 copy moving to page 1, slot 1', async () => {
    saveBinderWith({ 20: savedDarkMagician });
    const { user } = openApp();

    await askToCompact(user);

    expect([
      confirmation().getAttribute('aria-label'),
      within(confirmation()).getByText(/moves to page 1/).textContent,
      within(confirmation()).getByRole('button', { name: /^Move \d/ }).textContent,
    ]).toEqual([
      'Move 1 copy up to close the gaps?',
      'The copy moves to page 1, slot 1.',
      'Move 1 copy',
    ]);
  });
});

describe('compacting a binder with a gap at page 1, slot 2', () => {
  it('puts the Pot of Greed from page 1, slot 3 in page 1, slot 2', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();

    await compactTwoCopies(user);

    expect(screen.getByRole('button', { name: 'Page 1, slot 2: Pot of Greed' })).toBeTruthy();
  });

  it('announces the copies moved and the slots they fill', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();

    await compactTwoCopies(user);

    expect(announcement()).toBe(
      'Moved 2 copies up to close the gaps. Copies now fill page 1, slot 1 to page 1, slot 3.',
    );
  });

  it('closes both dialogs and returns focus to Binder settings', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();

    await compactTwoCopies(user);

    expect({
      dialogs: screen.queryAllByRole('dialog').length,
      focused: document.activeElement === screen.getByRole('button', { name: 'Binder settings' }),
    }).toEqual({ dialogs: 0, focused: true });
  });

  it('keeps the spread it was compacted from', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();
    await user.click(screen.getByRole('button', { name: 'Next spread' }));

    await compactTwoCopies(user);

    expect(screen.getByText('Pages 2–3')).toBeTruthy();
  });

  it('can be taken back with Undo', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();

    await compactTwoCopies(user);

    expect(undoButton().hasAttribute('aria-disabled')).toBe(false);
  });
});

describe('cancelling compacting', () => {
  it('keeps page 1, slot 2 empty', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();
    await askToCompact(user);

    await user.click(within(confirmation()).getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: 'Page 1, slot 2, empty' })).toBeTruthy();
  });

  it('returns to the settings with focus on Compact binder', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();
    await askToCompact(user);

    await user.click(within(confirmation()).getByRole('button', { name: 'Cancel' }));

    expect(document.activeElement).toBe(compactAction());
  });

  it('closes only the confirmation on Escape and returns focus to Compact binder', async () => {
    saveCopiesAroundAGap();
    const { user } = openApp();
    await askToCompact(user);

    await user.keyboard('{Escape}');

    expect({
      dialogs: screen.getAllByRole('dialog').map((dialog) => dialog.getAttribute('aria-label')),
      focused: document.activeElement === compactAction(),
    }).toEqual({ dialogs: ['Binder settings'], focused: true });
  });
});
