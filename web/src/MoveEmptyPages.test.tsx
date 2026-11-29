import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { openApp, type User } from './test/app';
import {
  saveBinderWith,
  savedDarkMagician,
  saveElevenCopies,
  savedPotOfGreed,
} from './test/binder';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

const settingsDialog = () => screen.getByRole('dialog', { name: 'Binder settings' });

const moveAction = () =>
  within(settingsDialog()).getByRole<HTMLButtonElement>('button', {
    name: 'Move empty pages to the back',
  });

const confirmation = () =>
  screen.getByRole('dialog', { name: /^Move \d+ empty pages? to the back\?$/ });

const announcement = () => document.querySelector('.binder__announcement')?.textContent?.trim();

const copiesShown = () => screen.queryAllByRole('button', { name: /^Page \d+, slot \d+: / }).length;

/** Saves a binder whose pages 1 and 2 are empty, with Dark Magician on page 3, slot 1 and Pot of Greed on page 4, slot 1. */
function saveCopiesAfterTwoEmptyPages() {
  saveBinderWith({ 18: savedDarkMagician, 27: savedPotOfGreed });
}

async function openSettings(user: User) {
  await user.click(screen.getByRole('button', { name: 'Binder settings' }));
}

async function askToMove(user: User) {
  await openSettings(user);
  await user.click(moveAction());
}

async function moveTwoEmptyPages(user: User) {
  await askToMove(user);
  await user.click(within(confirmation()).getByRole('button', { name: 'Move 2 pages' }));
}

async function turnToPages2And3(user: User) {
  await user.click(screen.getByRole('button', { name: 'Next spread' }));
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('a binder with nothing to move', () => {
  it('offers no move when the binder is empty', async () => {
    const { user } = openApp();

    await openSettings(user);

    expect(moveAction().disabled).toBe(true);
  });

  it('offers no move when every page holds copies', async () => {
    saveBinderWith(
      Object.fromEntries(Array.from({ length: 360 }, (_, index) => [index, savedDarkMagician])),
    );
    const { user } = openApp();

    await openSettings(user);

    expect(moveAction().disabled).toBe(true);
  });

  it('offers no move when every empty page is already at the back', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await openSettings(user);

    expect(moveAction().disabled).toBe(true);
  });
});

describe('asking to move two empty pages to the back', () => {
  it('names the 2 empty pages in the title', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();

    await askToMove(user);

    expect(confirmation().getAttribute('aria-label')).toBe('Move 2 empty pages to the back?');
  });

  it('says the 2 pages with copies become pages 1–2 for good', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();

    await askToMove(user);

    expect(
      within(confirmation()).getByText(
        "The 2 pages with copies become pages 1–2, in the same order. This can't be undone.",
      ),
    ).toBeTruthy();
  });

  it('puts the settings out of reach while it asks', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();

    await askToMove(user);

    expect(settingsDialog().closest('[inert]')).not.toBeNull();
  });
});

describe('asking to move one empty page in front of the only page with copies', () => {
  it('speaks of 1 empty page and page 1', async () => {
    saveBinderWith({ 9: savedDarkMagician });
    const { user } = openApp();

    await askToMove(user);

    expect([
      confirmation().getAttribute('aria-label'),
      within(confirmation()).getByText(/becomes page 1/).textContent,
      within(confirmation()).getByRole('button', { name: /^Move \d/ }).textContent,
    ]).toEqual([
      'Move 1 empty page to the back?',
      "The page with copies becomes page 1. This can't be undone.",
      'Move 1 page',
    ]);
  });
});

describe('moving two empty pages to the back', () => {
  it('puts the copy from page 3, slot 1 on page 1, slot 1', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();

    await moveTwoEmptyPages(user);

    expect(screen.getByRole('button', { name: 'Page 1, slot 1: Dark Magician' })).toBeTruthy();
  });

  it('announces the move', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();

    await moveTwoEmptyPages(user);

    expect(announcement()).toBe('Moved 2 empty pages to the back. Pages with copies are now 1–2.');
  });

  it('closes both dialogs and returns focus to Binder settings', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();

    await moveTwoEmptyPages(user);

    expect(screen.queryAllByRole('dialog')).toEqual([]);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Binder settings' }));
  });

  it('keeps the spread it was moved from', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();
    await turnToPages2And3(user);

    await moveTwoEmptyPages(user);

    expect(screen.getByText('Pages 2–3')).toBeTruthy();
  });

  it('shows Dark Magician on page 1 when the app is opened again', async () => {
    saveCopiesAfterTwoEmptyPages();
    const first = openApp();
    await moveTwoEmptyPages(first.user);
    first.close();

    openApp();

    expect(screen.getByRole('button', { name: 'Page 1, slot 1: Dark Magician' })).toBeTruthy();
  });
});

describe('cancelling a move', () => {
  it('keeps page 1 empty', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();
    await askToMove(user);

    await user.click(within(confirmation()).getByRole('button', { name: 'Cancel' }));

    expect(copiesShown()).toBe(0);
  });

  it('returns to the settings with focus on Move empty pages to the back', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();
    await askToMove(user);

    await user.click(within(confirmation()).getByRole('button', { name: 'Cancel' }));

    expect(document.activeElement).toBe(moveAction());
  });

  it('closes only the confirmation on Escape and returns focus to the move', async () => {
    saveCopiesAfterTwoEmptyPages();
    const { user } = openApp();
    await askToMove(user);

    await user.keyboard('{Escape}');

    expect({
      dialogs: screen.getAllByRole('dialog').map((dialog) => dialog.getAttribute('aria-label')),
      focused: document.activeElement === moveAction(),
    }).toEqual({ dialogs: ['Binder settings'], focused: true });
  });
});
