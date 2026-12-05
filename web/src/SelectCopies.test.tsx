import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { openApp, openCatalogueResult, type User } from './test/app';
import {
  saveBinderWith,
  savedDarkMagician,
  savedPotOfGreed,
  saveElevenCopies,
} from './test/binder';
import { dragCopy, releaseCopy } from './test/drag';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

const pocket = (name: string) => screen.getByRole('button', { name });

const page1Slot1 = () => pocket('Page 1, slot 1: Dark Magician');
const page1Slot3 = () => pocket('Page 1, slot 3: Dark Magician');
const page2Slot2 = () => pocket('Page 2, slot 2: Dark Magician');

const bar = () => screen.getByRole('group', { name: 'Selecting copies' });

const selectedCount = () => within(bar()).getByRole('status').textContent;

const selectButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Select' });

const copiesOn = (page: number) =>
  within(screen.getByRole('region', { name: `Page ${page}` })).queryAllByRole('button', {
    name: /: Dark Magician$/,
  }).length;

const pocketNamesOn = (page: number) =>
  within(screen.getByRole('region', { name: `Page ${page}` }))
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'));

const catalogue = () => screen.getByRole('complementary', { name: 'Catalogue' });

const catalogueHeading = () => within(catalogue()).getByRole('heading', { level: 2 });
const catalogueTitle = () => catalogueHeading().textContent;

const announcement = () => document.querySelector('.binder__announcement')?.textContent?.trim();

const turnToPages2And3 = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Next spread' }));

const turnToPage1 = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Previous spread' }));

async function modifierClick(user: User, element: Element, key = 'ControlLeft') {
  await user.keyboard(`[${key}>]`);
  await user.click(element);
  await user.keyboard(`[/${key}]`);
}

/** Ctrl-clicks page 1 slots 1 and 3, turns to pages 2–3, and clicks page 2 slot 2. */
async function selectThree(user: User) {
  await modifierClick(user, page1Slot1());
  await user.click(page1Slot3());
  await turnToPages2And3(user);
  await user.click(page2Slot2());
}

const confirmation = (title = 'Clear 3 copies?') => screen.getByRole('dialog', { name: title });

async function clearThree(user: User) {
  await selectThree(user);
  await user.keyboard('{Delete}');
  await user.click(within(confirmation()).getByRole('button', { name: 'Clear 3 copies' }));
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('Ctrl- or Cmd-clicking a filled pocket', () => {
  it.each([
    ['Ctrl', 'ControlLeft'],
    ['Cmd', 'MetaLeft'],
  ])('with %s starts selecting with that pocket pressed', async (_, key) => {
    saveElevenCopies();
    const { user } = openApp();

    await modifierClick(user, page1Slot1(), key);

    expect([page1Slot1().getAttribute('aria-pressed'), selectedCount()]).toEqual([
      'true',
      '1 selected',
    ]);
  });

  it('puts the catalogue panel out of reach', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await openCatalogueResult(user, 'pot', /Pot of Greed/);

    await modifierClick(user, page1Slot1());

    expect(catalogueHeading().closest('[inert]')).not.toBeNull();
  });

  it('on an empty pocket neither selects nor aims the catalogue at it', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await turnToPages2And3(user);

    await modifierClick(user, pocket('Page 2, slot 3, empty'));

    expect([screen.queryByRole('group', { name: 'Selecting copies' }), catalogueTitle()]).toEqual([
      null,
      'Add cards',
    ]);
  });
});

describe('pressing Select', () => {
  it('starts selecting with nothing selected', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await user.click(selectButton());

    expect(selectedCount()).toBe('0 selected');
  });

  it('moves focus to the selection bar', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await user.click(selectButton());

    expect(document.activeElement).toBe(bar());
  });

  it('puts the desk tools out of reach while selecting', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await user.click(selectButton());

    expect(
      screen.getByRole('button', { name: 'Binder settings', hidden: true }).closest('[inert]'),
    ).not.toBeNull();
  });

  it('puts the catalogue panel out of reach while selecting', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await user.click(selectButton());

    expect(catalogueHeading().closest('[inert]')).not.toBeNull();
  });

  it('keeps the card the catalogue has open', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await openCatalogueResult(user, 'pot', /Pot of Greed/);

    await user.click(selectButton());

    expect(within(catalogue()).queryByRole('list', { name: 'Printings' })).not.toBeNull();
  });

  it('gives the catalogue panel back, with its search, once Done is pressed', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await user.type(within(catalogue()).getByRole('searchbox'), 'pot');
    await user.click(selectButton());

    await user.click(within(bar()).getByRole('button', { name: 'Done' }));

    expect([
      catalogueHeading().closest('[inert]'),
      within(catalogue()).getByRole<HTMLInputElement>('searchbox').value,
    ]).toEqual([null, 'pot']);
  });

  it('drops a held printing, so a pocket chosen after Done is not filled with it', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await openCatalogueResult(user, 'pot', /Pot of Greed/);
    await user.click(screen.getByRole('button', { name: /LOB-EN119/ }));
    await user.click(selectButton());
    await user.click(within(bar()).getByRole('button', { name: 'Done' }));
    await turnToPages2And3(user);

    await user.click(pocket('Page 2, slot 3, empty'));

    expect(screen.queryByRole('button', { name: 'Page 2, slot 3: Pot of Greed' })).toBeNull();
  });

  it('is disabled in an empty binder', () => {
    openApp();

    expect(selectButton().disabled).toBe(true);
  });
});

describe('while selecting', () => {
  it('a plain click takes a selected pocket out of the selection', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await modifierClick(user, page1Slot1());

    await user.click(page1Slot1());

    expect([page1Slot1().getAttribute('aria-pressed'), selectedCount()]).toEqual([
      'false',
      '0 selected',
    ]);
  });

  it('marks an empty pocket as unavailable', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await turnToPages2And3(user);

    await user.click(selectButton());

    expect(pocket('Page 2, slot 3, empty').getAttribute('aria-disabled')).toBe('true');
  });

  it('gives an empty pocket no pressed state', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await turnToPages2And3(user);

    await user.click(selectButton());

    expect(pocket('Page 2, slot 3, empty').hasAttribute('aria-pressed')).toBe(false);
  });

  it('keeps the pocket labels as they are', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await modifierClick(user, page1Slot1());

    expect(pocketNamesOn(1)).toContain('Page 1, slot 1: Dark Magician');
  });

  it('a click on a filled pocket opens no detail', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await user.click(selectButton());

    await user.click(page1Slot1());

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a click on an empty pocket aims the catalogue at nothing and selects nothing', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await user.click(selectButton());
    await turnToPages2And3(user);

    await user.click(pocket('Page 2, slot 3, empty'));

    expect([catalogueTitle(), selectedCount()]).toEqual(['Add cards', '0 selected']);
  });

  it('counts pockets selected on two spreads', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await selectThree(user);

    expect(selectedCount()).toBe('3 selected');
  });

  it('keeps a pocket selected after turning away and back', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);

    await turnToPage1(user);

    expect(page1Slot3().getAttribute('aria-pressed')).toBe('true');
  });

  it('a mouse drag moves no copy', async () => {
    saveBinderWith({ 0: savedDarkMagician, 1: savedPotOfGreed });
    const { user } = openApp();
    await user.click(selectButton());
    const source = pocket('Page 1, slot 1: Dark Magician');

    dragCopy(source, pocket('Page 1, slot 5, empty'));
    releaseCopy(source, pocket('Page 1, slot 5, empty'));

    expect(pocketNamesOn(1).slice(0, 5)).toEqual([
      'Page 1, slot 1: Dark Magician',
      'Page 1, slot 2: Pot of Greed',
      'Page 1, slot 3, empty',
      'Page 1, slot 4, empty',
      'Page 1, slot 5, empty',
    ]);
  });

  it('Escape ends selecting and leaves the 9 copies on page 1', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);
    await turnToPage1(user);

    await user.keyboard('{Escape}');

    expect([screen.queryByRole('group', { name: 'Selecting copies' }), copiesOn(1)]).toEqual([
      null,
      9,
    ]);
  });

  it('Escape returns focus to Select', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await modifierClick(user, page1Slot1());

    await user.keyboard('{Escape}');

    expect(document.activeElement).toBe(selectButton());
  });

  it('Done ends selecting with focus on Select', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await user.click(selectButton());

    await user.click(within(bar()).getByRole('button', { name: 'Done' }));

    expect([
      screen.queryByRole('group', { name: 'Selecting copies' }),
      document.activeElement,
    ]).toEqual([null, selectButton()]);
  });
});

describe('not selecting', () => {
  it('gives a filled pocket no pressed state', () => {
    saveElevenCopies();

    openApp();

    expect(page1Slot1().hasAttribute('aria-pressed')).toBe(false);
  });

  it('keeps the selection bar out of reach', () => {
    saveElevenCopies();

    openApp();

    expect(screen.getByText('0 selected').closest('[inert]')).not.toBeNull();
  });
});

describe('Escape while not selecting', () => {
  it('leaves focus on the pocket it was on', async () => {
    saveElevenCopies();
    const { user } = openApp();
    page1Slot1().focus();

    await user.keyboard('{Escape}');

    expect(document.activeElement).toBe(page1Slot1());
  });
});

describe('asking to clear the selection', () => {
  it('opens on Delete with a title naming the 3 copies', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);

    await user.keyboard('{Delete}');

    expect(within(confirmation()).getByText('3 copies leave the binder.')).toBeTruthy();
  });

  it('opens on Backspace', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);

    await user.keyboard('{Backspace}');

    expect(confirmation()).toBeTruthy();
  });

  it('opens from Clear selected', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);

    await user.click(within(bar()).getByRole('button', { name: 'Clear selected' }));

    expect(confirmation()).toBeTruthy();
  });

  it('speaks of 1 copy for one selected copy', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await modifierClick(user, page1Slot1());

    await user.keyboard('{Delete}');

    expect([
      within(confirmation('Clear 1 copy?')).getByText(/leaves? the binder/).textContent,
      within(confirmation('Clear 1 copy?')).getByRole('button', { name: /^Clear \d/ }).textContent,
    ]).toEqual(['1 copy leaves the binder.', 'Clear 1 copy']);
  });

  it('does not open on Delete with nothing selected', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await user.click(selectButton());

    await user.keyboard('{Delete}');

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not open on Delete while not selecting', async () => {
    saveElevenCopies();
    const { user } = openApp();
    page1Slot1().focus();

    await user.keyboard('{Delete}');

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not open on Delete typed into a text field', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await modifierClick(user, page1Slot1());
    const field = document.body.appendChild(document.createElement('input'));
    field.focus();

    await user.keyboard('{Delete}');

    field.remove();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is disabled from Clear selected with nothing selected', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await user.click(selectButton());

    expect(
      within(bar()).getByRole<HTMLButtonElement>('button', { name: 'Clear selected' }).disabled,
    ).toBe(true);
  });

  it('puts the binder out of reach while it asks', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);

    await user.keyboard('{Delete}');

    expect(
      screen.getByRole('region', { name: 'Page 2', hidden: true }).closest('[inert]'),
    ).not.toBeNull();
  });
});

describe('cancelling a clear of the selection', () => {
  it('keeps selecting with the 3 selected on Escape', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);
    await user.keyboard('{Delete}');

    await user.keyboard('{Escape}');

    expect([screen.queryByRole('dialog'), selectedCount()]).toEqual([null, '3 selected']);
  });

  it('returns focus to the pocket Delete was pressed on', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);
    await user.keyboard('{Delete}');

    await user.click(within(confirmation()).getByRole('button', { name: 'Cancel' }));

    expect(document.activeElement).toBe(page2Slot2());
  });
});

describe('clearing 3 selected copies over two spreads', () => {
  it('empties page 2 slot 2 and keeps page 2 slot 1', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await clearThree(user);

    expect(pocketNamesOn(2).slice(0, 2)).toEqual([
      'Page 2, slot 1: Dark Magician',
      'Page 2, slot 2, empty',
    ]);
  });

  it('empties page 1 slots 1 and 3 and keeps the other 7 copies there', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await clearThree(user);

    await turnToPage1(user);

    expect(pocketNamesOn(1)).toEqual([
      'Page 1, slot 1, empty',
      'Page 1, slot 2: Dark Magician',
      'Page 1, slot 3, empty',
      'Page 1, slot 4: Dark Magician',
      'Page 1, slot 5: Dark Magician',
      'Page 1, slot 6: Dark Magician',
      'Page 1, slot 7: Dark Magician',
      'Page 1, slot 8: Dark Magician',
      'Page 1, slot 9: Dark Magician',
    ]);
  });

  it('announces the 3 cleared copies', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await clearThree(user);

    expect(announcement()).toBe('Cleared 3 copies.');
  });

  it('keeps selecting with nothing selected', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await clearThree(user);

    expect(selectedCount()).toBe('0 selected');
  });

  it('returns focus to the pocket Delete was pressed on', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await clearThree(user);

    expect(document.activeElement).toBe(pocket('Page 2, slot 2, empty'));
  });

  it('moves focus to Done when Clear selected asked, now that it is disabled', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);
    await user.click(within(bar()).getByRole('button', { name: 'Clear selected' }));

    await user.click(within(confirmation()).getByRole('button', { name: 'Clear 3 copies' }));

    expect(document.activeElement).toBe(within(bar()).getByRole('button', { name: 'Done' }));
  });

  it('moves focus to Done when Delete was pressed with focus on no control', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await selectThree(user);
    (document.activeElement as HTMLElement).blur();
    await user.keyboard('{Delete}');

    await user.click(within(confirmation()).getByRole('button', { name: 'Clear 3 copies' }));

    expect(document.activeElement).toBe(within(bar()).getByRole('button', { name: 'Done' }));
  });

  it('shows 7 copies on page 1 when the app is opened again', async () => {
    saveElevenCopies();
    const first = openApp();
    await clearThree(first.user);
    first.close();

    openApp();

    expect(copiesOn(1)).toBe(7);
  });
});

describe('clearing one selected copy', () => {
  it('names its printing as a Remove would', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await modifierClick(user, page1Slot1());
    await user.keyboard('{Delete}');

    await user.click(
      within(confirmation('Clear 1 copy?')).getByRole('button', { name: 'Clear 1 copy' }),
    );

    expect(announcement()).toBe('Removed LOB-EN005 from page 1, slot 1.');
  });
});

describe('ending selecting after a clear empties the binder', () => {
  it("moves focus to the binder's name, since Select is disabled", async () => {
    saveBinderWith({ 0: savedDarkMagician, 4: savedPotOfGreed });
    const { user } = openApp();
    await modifierClick(user, pocket('Page 1, slot 1: Dark Magician'));
    await user.click(pocket('Page 1, slot 5: Pot of Greed'));
    await user.click(within(bar()).getByRole('button', { name: 'Clear selected' }));
    // Both copies are on page 1, so the confirmation names the page.
    await user.click(
      within(confirmation('Clear page 1?')).getByRole('button', { name: 'Clear 2 copies' }),
    );

    await user.click(within(bar()).getByRole('button', { name: 'Done' }));

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Binder 1' }));
  });
});
