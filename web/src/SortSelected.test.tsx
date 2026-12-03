import { cleanup, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openApp, type User } from './test/app';
import { saveBinderWith, savedDarkMagician, savedPotOfGreed } from './test/binder';
import { lostMillennium, relinquished } from './test/fakeCatalogue';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

const FRAME_ORDER_KEY = 'grandpa-shop.frame-order.v1';

const savedRelinquished = {
  card: relinquished,
  printing: relinquished.printings[0],
  condition: 'Near Mint',
};

/** Ancient Sphinx TLM-EN001, an Effect Monster. */
const savedSphinx = {
  card: lostMillennium[0],
  printing: lostMillennium[0].printings[0],
  condition: 'Near Mint',
};

/** Saves page 1 slots 1–4: Pot of Greed (Spell), Dark Magician (Normal), Relinquished (Ritual), Ancient Sphinx (Effect). */
function saveFourFrames() {
  saveBinderWith({
    0: savedPotOfGreed,
    1: savedDarkMagician,
    2: savedRelinquished,
    3: savedSphinx,
  });
}

const bar = () => screen.getByRole('group', { name: 'Selecting copies' });
const selectedCount = () => within(bar()).getByRole('status').textContent;
const sortButton = () =>
  within(bar()).getByRole<HTMLButtonElement>('button', { name: 'Sort selected copies' });
const sortDialog = () => screen.getByRole('dialog', { name: 'Sort selected copies' });
const sortDialogShown = () => screen.queryByRole('dialog', { name: 'Sort selected copies' });
const inDialog = (name: string) =>
  within(sortDialog()).getByRole<HTMLButtonElement>('button', { name });
const frameOrder = () =>
  within(within(sortDialog()).getByRole('list', { name: 'Frame order' }))
    .getAllByRole('listitem')
    .map((row) => row.querySelector('.sort-dialog__name')?.textContent);
const announcement = () => document.querySelector('.binder__announcement')?.textContent?.trim();

/** The names of the cards in page 1 slots 1–4. */
const firstFour = () =>
  ['1', '2', '3', '4'].map(
    (slot) =>
      screen
        .getByRole('button', { name: new RegExp(`^Page 1, slot ${slot}[:,]`) })
        .getAttribute('aria-label')
        ?.split(': ')[1],
  );

const pocket = (name: string) => screen.getByRole('button', { name });

/** Starts selecting and selects every copy of the binder. */
async function selectAllFour(user: User) {
  await user.click(screen.getByRole('button', { name: 'Select' }));
  await user.click(within(bar()).getByRole('button', { name: 'Select all copies' }));
}

async function openSort(user: User) {
  await user.click(sortButton());
}

async function pressTimes(user: User, name: string, times: number) {
  for (let press = 0; press < times; press++) await user.click(inDialog(name));
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('the Sort selected copies button', () => {
  it('is disabled with nothing selected', async () => {
    saveFourFrames();
    const { user } = openApp();

    await user.click(screen.getByRole('button', { name: 'Select' }));

    expect(sortButton().disabled).toBe(true);
  });

  it('is disabled with one copy selected', async () => {
    saveFourFrames();
    const { user } = openApp();
    await user.click(screen.getByRole('button', { name: 'Select' }));

    await user.click(pocket('Page 1, slot 1: Pot of Greed'));

    expect(sortButton().disabled).toBe(true);
  });

  it('is enabled with two copies selected', async () => {
    saveFourFrames();
    const { user } = openApp();
    await user.click(screen.getByRole('button', { name: 'Select' }));
    await user.click(pocket('Page 1, slot 1: Pot of Greed'));

    await user.click(pocket('Page 1, slot 2: Dark Magician'));

    expect(sortButton().disabled).toBe(false);
  });
  it('tells assistive technology it opens a dialog', async () => {
    saveFourFrames();
    const { user } = openApp();

    await user.click(screen.getByRole('button', { name: 'Select' }));

    expect(sortButton().getAttribute('aria-haspopup')).toBe('dialog');
  });
});

describe('the sort dialog', () => {
  it('lists the ten frames in the default order', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);

    await openSort(user);

    expect(frameOrder()).toEqual([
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

  it('cannot move the first frame up or the last frame down', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);

    await openSort(user);

    expect([inDialog('Move Normal up').disabled, inDialog('Move Trap down').disabled]).toEqual([
      true,
      true,
    ]);
  });

  it('offers to sort the 4 selected copies', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);

    await openSort(user);

    expect(inDialog('Sort 4 copies')).toBeTruthy();
  });

  it('keeps focus on a moved frame, on Move down once it is first', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await pressTimes(user, 'Move Spell up', 8);

    expect(document.activeElement).toBe(inDialog('Move Spell down'));
  });

  it('keeps focus on Move up while the frame can still move up', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await pressTimes(user, 'Move Spell up', 2);

    expect(document.activeElement).toBe(inDialog('Move Spell up'));
  });

  it('says where the moved frame is now', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await pressTimes(user, 'Move Spell up', 8);

    expect(within(sortDialog()).getByRole('status').textContent?.trim()).toBe(
      'Spell is now 1 of 10.',
    );
  });
});

describe('confirming the sort', () => {
  it('orders the copies Normal, Effect, Ritual, Spell by default', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await user.click(inDialog('Sort 4 copies'));

    expect(firstFour()).toEqual([
      'Dark Magician',
      'Ancient Sphinx',
      'Relinquished',
      'Pot of Greed',
    ]);
  });

  it('announces the sort and keeps the 4 copies selected', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await user.click(inDialog('Sort 4 copies'));

    expect([announcement(), selectedCount()]).toEqual(['Sorted 4 copies.', '4 selected']);
  });

  it('closes the dialog and gives Sort focus back', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await user.click(inDialog('Sort 4 copies'));

    expect([sortDialogShown(), document.activeElement]).toEqual([null, sortButton()]);
  });

  it('orders Spell first after Spell is moved to the top', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);
    await pressTimes(user, 'Move Spell up', 8);

    await user.click(inDialog('Sort 4 copies'));

    expect(firstFour()).toEqual([
      'Pot of Greed',
      'Dark Magician',
      'Ancient Sphinx',
      'Relinquished',
    ]);
  });

  it('keeps the sorted binder and the order after the app is opened again', async () => {
    saveFourFrames();
    const first = openApp();
    await selectAllFour(first.user);
    await openSort(first.user);
    await pressTimes(first.user, 'Move Spell up', 8);
    await first.user.click(inDialog('Sort 4 copies'));
    cleanup();

    const { user } = openApp();
    const pocketsAfterReload = firstFour();
    await selectAllFour(user);
    await openSort(user);

    expect([pocketsAfterReload, frameOrder()[0]]).toEqual([
      ['Pot of Greed', 'Dark Magician', 'Ancient Sphinx', 'Relinquished'],
      'Spell',
    ]);
  });

  it('sorts only the selected copies', async () => {
    saveFourFrames();
    const { user } = openApp();
    await user.click(screen.getByRole('button', { name: 'Select' }));
    await user.click(pocket('Page 1, slot 1: Pot of Greed'));
    await user.click(pocket('Page 1, slot 3: Relinquished'));
    await openSort(user);

    await user.click(inDialog('Sort 2 copies'));

    expect(firstFour()).toEqual([
      'Relinquished',
      'Dark Magician',
      'Pot of Greed',
      'Ancient Sphinx',
    ]);
  });

  it('is taken back by one Undo', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);
    await user.click(inDialog('Sort 4 copies'));

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect([firstFour(), announcement()]).toEqual([
      ['Pot of Greed', 'Dark Magician', 'Relinquished', 'Ancient Sphinx'],
      'Undid: Sorted 4 copies.',
    ]);
  });
});

describe('confirming a sort that moves no copy', () => {
  /** Dark Magician (Normal) on page 1 slot 1 and Pot of Greed (Spell) on slot 2: already in the default order. */
  function saveNormalThenSpell() {
    saveBinderWith({ 0: savedDarkMagician, 1: savedPotOfGreed });
  }

  it('says the selected copies are already in this order', async () => {
    saveNormalThenSpell();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await user.click(inDialog('Sort 2 copies'));

    expect(announcement()).toBe('The selected copies are already in this order.');
  });

  it('leaves nothing to undo', async () => {
    saveNormalThenSpell();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await user.click(inDialog('Sort 2 copies'));

    expect(screen.getByRole('button', { name: 'Undo' }).getAttribute('aria-disabled')).toBe('true');
  });
});

describe('cancelling the sort', () => {
  it.each([
    ['Escape', (user: User) => user.keyboard('{Escape}')],
    ['Cancel', (user: User) => user.click(inDialog('Cancel'))],
    ['Close', (user: User) => user.click(inDialog('Close'))],
  ])('with %s leaves the binder and the selection as they were', async (_, cancel) => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);
    await user.click(inDialog('Move Trap up'));

    await cancel(user);

    expect([sortDialogShown(), selectedCount(), firstFour()]).toEqual([
      null,
      '4 selected',
      ['Pot of Greed', 'Dark Magician', 'Relinquished', 'Ancient Sphinx'],
    ]);
  });

  it.each([
    ['Escape', (user: User) => user.keyboard('{Escape}')],
    ['Cancel', (user: User) => user.click(inDialog('Cancel'))],
    ['Close', (user: User) => user.click(inDialog('Close'))],
  ])('with %s gives Sort focus back', async (_, cancel) => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);

    await cancel(user);

    expect(document.activeElement).toBe(sortButton());
  });

  it('forgets the edited order', async () => {
    saveFourFrames();
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);
    await user.click(inDialog('Move Trap up'));
    await user.keyboard('{Escape}');

    await openSort(user);

    expect(frameOrder().at(-1)).toBe('Trap');
  });
});

describe('when storage refuses the frame order', () => {
  it('shows the default order and still sorts', async () => {
    saveFourFrames();
    const getItem = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, key) {
      if (key === FRAME_ORDER_KEY) throw new DOMException('Storage is disabled', 'SecurityError');
      return getItem.call(this, key);
    });
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === FRAME_ORDER_KEY) throw new DOMException('Storage is full', 'QuotaExceededError');
      setItem.call(this, key, value);
    });
    const { user } = openApp();
    await selectAllFour(user);
    await openSort(user);
    const shownOrder = frameOrder();

    await user.click(inDialog('Sort 4 copies'));

    expect([shownOrder[0], firstFour()]).toEqual([
      'Normal',
      ['Dark Magician', 'Ancient Sphinx', 'Relinquished', 'Pot of Greed'],
    ]);
  });
});
