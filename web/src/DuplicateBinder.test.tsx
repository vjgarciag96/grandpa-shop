import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { emptyBinder, place, type Binder } from './binder';
import { saveBinders } from './savedShelf';
import { detailOf } from './test/binder';
import { darkMagician, fakeCatalogue, potOfGreed } from './test/fakeCatalogue';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

type User = ReturnType<typeof userEvent.setup>;

/** A 3 × 3 binder of 40 pages with Dark Magician LOB-EN005 on page 1, slot 1 and Pot of Greed on slot 2. */
function binderOfTwoCopies(): Binder {
  const withDarkMagician = place(
    emptyBinder(),
    { page: 1, position: 0 },
    { card: darkMagician, printing: darkMagician.printings[0], condition: 'Near Mint' },
  );
  return place(
    withDarkMagician,
    { page: 1, position: 1 },
    { card: potOfGreed, printing: potOfGreed.printings[0], condition: 'Near Mint' },
  );
}

/** Saves Binder 1 (`binder`, two copies unless given) then an empty Trades, renders the app and opens Binder 1. */
function openBinder1(binder: Binder = binderOfTwoCopies()) {
  saveBinders([
    { name: 'Binder 1', binder },
    { name: 'Trades', binder: emptyBinder() },
  ]);
  const view = render(<App catalogue={fakeCatalogue().catalogue} />);
  const user = userEvent.setup();
  return { user, close: view.unmount };
}

async function openFromShelf(user: User, name: string) {
  await user.click(
    within(screen.getByRole('list', { name: 'Binder shelf' })).getByRole('button', { name }),
  );
}

const settingsDialog = () => screen.getByRole('dialog', { name: 'Binder settings' });

const duplicateAction = () =>
  within(settingsDialog()).getByRole<HTMLButtonElement>('button', { name: 'Duplicate binder' });

const duplicateDialog = () => screen.getByRole('dialog', { name: 'Duplicate Binder 1' });

const nameField = () =>
  within(duplicateDialog()).getByRole<HTMLInputElement>('textbox', { name: 'Binder name' });

const problem = () => within(duplicateDialog()).getByRole('alert').textContent;

async function askToDuplicate(user: User) {
  await openFromShelf(user, 'Binder 1');
  await user.click(screen.getByRole('button', { name: 'Binder settings' }));
  await user.click(duplicateAction());
}

async function submitDuplicate(user: User) {
  await user.click(within(duplicateDialog()).getByRole('button', { name: 'Duplicate binder' }));
}

/** Duplicates Binder 1 under the suggested name, Binder 1 (2). */
async function duplicateBinder1(user: User) {
  await askToDuplicate(user);
  await submitDuplicate(user);
}

const pocketNames = (page: number) =>
  within(screen.getByRole('region', { name: `Page ${page}` }))
    .getAllByRole('button')
    .map((pocket) => pocket.getAttribute('aria-label'));

/** Closes every open dialog with Escape, goes back to the shelf, and reads the binder names on it. */
async function shelfNames(user: User) {
  while (screen.queryAllByRole('dialog').length > 0) await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Back to shelf' }));
  return within(screen.getByRole('list', { name: 'Binder shelf' }))
    .getAllByRole('button')
    .map((spine) => spine.textContent);
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('asking to duplicate Binder 1', () => {
  it('asks for the name of the duplicate in a dialog named Duplicate Binder 1', async () => {
    const { user } = openBinder1();

    await askToDuplicate(user);

    expect(screen.queryByRole('dialog', { name: 'Duplicate Binder 1' })).not.toBeNull();
  });

  it('suggests Binder 1 (2), focused and all selected so that typing replaces it', async () => {
    const { user } = openBinder1();

    await askToDuplicate(user);

    const field = nameField();
    expect({
      value: field.value,
      focused: document.activeElement === field,
      selected: [field.selectionStart, field.selectionEnd],
    }).toEqual({ value: 'Binder 1 (2)', focused: true, selected: [0, 12] });
  });

  it('puts the settings out of reach while it asks', async () => {
    const { user } = openBinder1();

    await askToDuplicate(user);

    expect(settingsDialog().closest('[inert]')).not.toBeNull();
  });

  it('offers to duplicate a binder that holds no copies', async () => {
    const { user } = openBinder1(emptyBinder());
    await openFromShelf(user, 'Binder 1');

    await user.click(screen.getByRole('button', { name: 'Binder settings' }));

    expect(duplicateAction().disabled).toBe(false);
  });
});

describe('duplicating Binder 1 as Binder 1 (2)', () => {
  it('closes both dialogs and focuses the name of the duplicate', async () => {
    const { user } = openBinder1();

    await duplicateBinder1(user);

    expect(screen.queryAllByRole('dialog')).toEqual([]);
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { level: 2, name: 'Binder 1 (2)' }),
    );
  });

  it('holds Dark Magician and Pot of Greed in page 1, slots 1 and 2', async () => {
    const { user } = openBinder1();

    await duplicateBinder1(user);

    expect(pocketNames(1).slice(0, 3)).toEqual([
      'Page 1, slot 1: Dark Magician',
      'Page 1, slot 2: Pot of Greed',
      'Page 1, slot 3, empty',
    ]);
  });

  it('puts the duplicate last on the shelf and marks it as last opened', async () => {
    const { user } = openBinder1();
    await duplicateBinder1(user);

    await user.click(screen.getByRole('button', { name: 'Back to shelf' }));

    const shelf = within(screen.getByRole('list', { name: 'Binder shelf' }));
    expect(shelf.getAllByRole('button').map((spine) => spine.textContent)).toEqual([
      'Binder 1',
      'Trades',
      'Binder 1 (2)',
      'New binder',
    ]);
    expect(
      shelf.queryByRole('button', { name: 'Binder 1 (2)', description: 'Last opened' }),
      'Binder 1 (2) is marked as last opened',
    ).not.toBeNull();
  });

  it('keeps both binders apart when the app is opened again', async () => {
    const first = openBinder1();
    await duplicateBinder1(first.user);
    await first.user.click(screen.getByRole('button', { name: 'Page 1, slot 1: Dark Magician' }));
    await first.user.selectOptions(screen.getByRole('combobox', { name: 'Condition' }), 'Damaged');
    first.close();
    render(<App catalogue={fakeCatalogue().catalogue} />);
    const user = userEvent.setup();

    await openFromShelf(user, 'Binder 1 (2)');
    const duplicate = await detailOf(user, screen.getByRole('button', { name: /^Page 1, slot 1/ }));
    await user.click(screen.getByRole('button', { name: 'Back to shelf' }));
    await openFromShelf(user, 'Binder 1');
    const source = await detailOf(user, screen.getByRole('button', { name: /^Page 1, slot 1/ }));

    expect({ duplicate, source, sourcePage1: pocketNames(1).slice(0, 2) }).toEqual({
      duplicate: { printing: 'LOB-EN005', condition: 'Damaged' },
      source: { printing: 'LOB-EN005', condition: 'Near Mint' },
      sourcePage1: ['Page 1, slot 1: Dark Magician', 'Page 1, slot 2: Pot of Greed'],
    });
  });
});

describe('duplicating an empty 4 × 4 binder of 12 pages', () => {
  it('opens the duplicate with the same 4 × 4 grid and 12 pages', async () => {
    const { user } = openBinder1(emptyBinder({ grid: 4, pages: 12 }));
    await duplicateBinder1(user);

    await user.click(screen.getByRole('button', { name: 'Binder settings' }));

    const settings = within(settingsDialog());
    expect({
      open: screen.queryByRole('heading', { level: 2, name: 'Binder 1 (2)' }) !== null,
      grid: settings.getByRole<HTMLSelectElement>('combobox', { name: 'Pockets per page' }).value,
      pages: settings.getByRole<HTMLInputElement>('spinbutton', { name: 'Pages' }).value,
    }).toEqual({ open: true, grid: '4', pages: '12' });
  });

  it('holds no copies on any page, so Clear binder is off', async () => {
    const { user } = openBinder1(emptyBinder({ grid: 4, pages: 12 }));
    await duplicateBinder1(user);

    await user.click(screen.getByRole('button', { name: 'Binder settings' }));

    expect(
      within(settingsDialog()).getByRole<HTMLButtonElement>('button', { name: 'Clear binder' })
        .disabled,
    ).toBe(true);
  });
});

describe('refusing the name of a duplicate', () => {
  it('asks for a name when the field is cleared, and adds no binder', async () => {
    const { user } = openBinder1();
    await askToDuplicate(user);
    await user.clear(nameField());

    await submitDuplicate(user);

    expect(problem()).toBe('Enter a binder name.');
    expect(await shelfNames(user)).toEqual(['Binder 1', 'Trades', 'New binder']);
  });

  it('says the name Trades is taken, and adds no binder', async () => {
    const { user } = openBinder1();
    await askToDuplicate(user);
    await user.clear(nameField());
    await user.type(nameField(), 'Trades');

    await submitDuplicate(user);

    expect(problem()).toBe('A binder already uses this name.');
    expect(await shelfNames(user)).toEqual(['Binder 1', 'Trades', 'New binder']);
  });
});

describe('changing a refused name', () => {
  it('takes the problem away', async () => {
    const { user } = openBinder1();
    await askToDuplicate(user);
    await user.clear(nameField());
    await submitDuplicate(user);

    await user.type(nameField(), 'T');

    expect(within(duplicateDialog()).queryByRole('alert')).toBeNull();
  });
});

describe('cancelling a duplicate with Escape', () => {
  it('closes only the duplicate dialog and returns focus to Duplicate binder', async () => {
    const { user } = openBinder1();
    await askToDuplicate(user);

    await user.keyboard('{Escape}');

    expect({
      dialogs: screen.getAllByRole('dialog').map((dialog) => dialog.getAttribute('aria-label')),
      settingsInert: settingsDialog().closest('[inert]') !== null,
      focused: document.activeElement === duplicateAction(),
    }).toEqual({ dialogs: ['Binder settings'], settingsInert: false, focused: true });
  });

  it('adds no binder', async () => {
    const { user } = openBinder1();
    await askToDuplicate(user);
    await user.keyboard('{Escape}');

    const names = await shelfNames(user);

    expect(names).toEqual(['Binder 1', 'Trades', 'New binder']);
  });
});
