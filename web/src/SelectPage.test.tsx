import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { openApp, type User } from './test/app';
import {
  SAVED_BINDER_KEY,
  saveBinderWith,
  savedDarkMagician,
  savedPotOfGreed,
  saveElevenCopies,
} from './test/binder';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

const bar = () => screen.getByRole('group', { name: 'Selecting copies' });

const selectedCount = () => within(bar()).getByRole('status').textContent;

const selectPageButton = (page: number) =>
  within(bar()).getByRole<HTMLButtonElement>('button', { name: `Select page ${page}` });

const pageButtonNames = () =>
  within(bar())
    .queryAllByRole('button', { name: /^Select page/ })
    .map((button) => button.getAttribute('aria-label'));

const copiesOn = (page: number) =>
  within(screen.getByRole('region', { name: `Page ${page}` })).queryAllByRole('button', {
    name: /: (Dark Magician|Pot of Greed)$/,
  }).length;

const announcement = () => document.querySelector('.binder__announcement')?.textContent?.trim();

const confirmation = (title: string) => screen.getByRole('dialog', { name: title });

/** The open dialog's title, which names it. */
const dialogTitle = () => screen.getByRole('dialog').getAttribute('aria-label');

const turnToPages2And3 = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Next spread' }));

async function startSelecting(user: User) {
  await user.click(screen.getByRole('button', { name: 'Select' }));
}

/** Selects every copy on `page`, asks to clear the selection, and confirms with the button named `confirmLabel`. */
async function clearPage(user: User, page: number, confirmLabel: string) {
  await user.click(selectPageButton(page));
  await user.click(within(bar()).getByRole('button', { name: 'Clear selected' }));
  await user.click(
    within(confirmation(`Clear page ${page}?`)).getByRole('button', { name: confirmLabel }),
  );
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('the Select page buttons', () => {
  it('offer page 1 alone on the first spread', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await startSelecting(user);

    expect(pageButtonNames()).toEqual(['Select page 1']);
  });

  it('offer pages 2 and 3 on the second spread', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await turnToPages2And3(user);

    expect(pageButtonNames()).toEqual(['Select page 2', 'Select page 3']);
  });

  it('show the page number', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await turnToPages2And3(user);

    expect(selectPageButton(2).textContent).toMatch(/^Page 2/);
  });

  it('disable Select page 3, which holds no copies', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await turnToPages2And3(user);

    expect([selectPageButton(2).disabled, selectPageButton(3).disabled]).toEqual([false, true]);
  });
});

describe('pressing Select page 1', () => {
  it('selects the 9 copies on page 1', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await user.click(selectPageButton(1));

    expect(selectedCount()).toBe('9 selected');
  });

  it('a second time takes none of them out', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(selectPageButton(1));

    await user.click(selectPageButton(1));

    expect(selectedCount()).toBe('9 selected');
  });

  it('adds to a selection made on another spread', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await turnToPages2And3(user);
    await user.click(selectPageButton(2));
    await user.click(screen.getByRole('button', { name: 'Previous spread' }));

    await user.click(selectPageButton(1));

    expect(selectedCount()).toBe('11 selected');
  });
});

describe('asking to clear page 1', () => {
  it('titles the confirmation with the page and counts its 9 copies', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(selectPageButton(1));

    await user.keyboard('{Delete}');

    expect(within(confirmation('Clear page 1?')).getByText(/the binder/).textContent).toBe(
      "9 copies leave the binder. This can't be undone.",
    );
  });

  it('counts the copies when a copy on page 2 is selected too', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(selectPageButton(1));
    await turnToPages2And3(user);
    await user.click(screen.getByRole('button', { name: 'Page 2, slot 1: Dark Magician' }));

    await user.keyboard('{Delete}');

    expect(dialogTitle()).toBe('Clear 10 copies?');
  });

  it('counts the copies when one copy of page 1 is taken out', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(selectPageButton(1));
    await user.click(screen.getByRole('button', { name: 'Page 1, slot 5: Dark Magician' }));

    await user.keyboard('{Delete}');

    expect(dialogTitle()).toBe('Clear 8 copies?');
  });
});

describe('clearing page 1', () => {
  it('empties page 1', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await clearPage(user, 1, 'Clear 9 copies');

    expect(copiesOn(1)).toBe(0);
  });

  it('keeps the 2 copies on page 2', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await clearPage(user, 1, 'Clear 9 copies');

    await turnToPages2And3(user);

    expect(copiesOn(2)).toBe(2);
  });

  it('announces the 9 copies cleared from page 1', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await clearPage(user, 1, 'Clear 9 copies');

    expect(announcement()).toBe('Cleared 9 copies from page 1.');
  });

  it('disables Select page 1, now that it holds no copies', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);

    await clearPage(user, 1, 'Clear 9 copies');

    expect(selectPageButton(1).disabled).toBe(true);
  });

  it('moves focus to Done when Delete was pressed on Select page 1, now that it is disabled', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await user.click(selectPageButton(1));
    await user.keyboard('{Delete}');

    await user.click(
      within(confirmation('Clear page 1?')).getByRole('button', { name: 'Clear 9 copies' }),
    );

    expect(document.activeElement).toBe(within(bar()).getByRole('button', { name: 'Done' }));
  });

  it('shows page 1 empty and page 2 with 2 copies when the app is opened again', async () => {
    saveElevenCopies();
    const first = openApp();
    await startSelecting(first.user);
    await clearPage(first.user, 1, 'Clear 9 copies');
    first.close();

    const { user } = openApp();
    const onPage1 = copiesOn(1);
    await turnToPages2And3(user);

    expect({ onPage1, onPage2: copiesOn(2) }).toEqual({ onPage1: 0, onPage2: 2 });
  });
});

describe('clearing page 2', () => {
  it('disables Select page 2 afterwards', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await startSelecting(user);
    await turnToPages2And3(user);

    await clearPage(user, 2, 'Clear 2 copies');

    expect(selectPageButton(2).disabled).toBe(true);
  });

  it('names the printing when the page held one copy', async () => {
    saveBinderWith({ 0: savedDarkMagician, 9: savedPotOfGreed });
    const { user } = openApp();
    await startSelecting(user);
    await turnToPages2And3(user);

    await clearPage(user, 2, 'Clear 1 copy');

    expect(announcement()).toBe('Removed LOB-EN119 from page 2, slot 1.');
  });

  it('says 1 copy leaves when the page holds one copy', async () => {
    saveBinderWith({ 0: savedDarkMagician, 9: savedPotOfGreed });
    const { user } = openApp();
    await startSelecting(user);
    await turnToPages2And3(user);
    await user.click(selectPageButton(2));

    await user.keyboard('{Delete}');

    expect(within(confirmation('Clear page 2?')).getByText(/the binder/).textContent).toBe(
      "1 copy leaves the binder. This can't be undone.",
    );
  });
});

describe('in a binder of 2 × 2 pockets', () => {
  /** Page 1 full with four copies, and page 2 slot 1 filled, in a 2 × 2 binder of five pages. */
  function saveSmallBinder() {
    const slots: unknown[] = Array(20).fill(null);
    for (const index of [0, 1, 2, 3, 4]) slots[index] = savedPotOfGreed;
    localStorage.setItem(
      SAVED_BINDER_KEY,
      JSON.stringify({
        binders: [{ name: 'Binder 1', binder: { capacity: { grid: 2, pages: 5 }, slots } }],
      }),
    );
  }

  it('selects the 4 copies on page 1', async () => {
    saveSmallBinder();
    const { user } = openApp();
    await startSelecting(user);

    await user.click(selectPageButton(1));

    expect(selectedCount()).toBe('4 selected');
  });

  it('announces the 4 copies cleared from page 1 and keeps page 2', async () => {
    saveSmallBinder();
    const { user } = openApp();
    await startSelecting(user);
    await clearPage(user, 1, 'Clear 4 copies');

    const cleared = announcement();
    await turnToPages2And3(user);

    expect({ cleared, onPage2: copiesOn(2) }).toEqual({
      cleared: 'Cleared 4 copies from page 1.',
      onPage2: 1,
    });
  });
});
