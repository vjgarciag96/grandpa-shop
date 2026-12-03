import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  chooseSuperAndUltra,
  openApp,
  openFirstBinder,
  openLostMillennium,
  type User,
} from './test/app';
import { detailOf, saveBinderWith, savedDarkMagician, savedPotOfGreed } from './test/binder';
import { dragCopy, moveCopyWithMouse, pressAt } from './test/drag';
import { centreOf, stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

const undoButton = () => screen.getByRole('button', { name: 'Undo' });
const pocket = (name: string) => screen.getByRole('button', { name });
const pocketNamed = (name: string) => screen.queryByRole('button', { name });
const announcement = () => document.querySelector('.binder__announcement')?.textContent?.trim();
const pressCtrlZ = (user: User) => user.keyboard('{Control>}z{/Control}');

/** Targets page 1, slot 1 and places Dark Magician LOB-EN005 there from the catalogue. */
async function placeDarkMagician(user: User) {
  await user.click(pocket('Page 1, slot 1, empty'));
  await user.type(screen.getByRole('searchbox', { name: 'Search cards and sets' }), 'dark');
  await user.click(await screen.findByRole('button', { name: /Dark Magician/ }));
  await user.click(screen.getByRole('button', { name: /LOB-EN005/ }));
}

/** Opens page 1, slot 1's detail and sets its condition to Lightly Played, leaving the detail open. */
async function setLightlyPlayed(user: User) {
  await user.click(pocket('Page 1, slot 1: Dark Magician'));
  await user.selectOptions(screen.getByRole('combobox', { name: 'Condition' }), 'Lightly Played');
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('the Undo control', () => {
  it('is unavailable when the binder opens', () => {
    openApp();

    expect(undoButton().getAttribute('aria-disabled')).toBe('true');
  });

  it('empties the pocket a placement filled', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);

    await user.click(undoButton());

    expect(pocketNamed('Page 1, slot 1, empty')).not.toBeNull();
  });

  it('announces the placement it took back', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);

    await user.click(undoButton());

    expect(announcement()).toBe('Undid: Placed LOB-EN005 in page 1, slot 1.');
  });

  it('is unavailable again once the only change is taken back', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);

    await user.click(undoButton());

    expect(undoButton().getAttribute('aria-disabled')).toBe('true');
  });

  it('empties every pocket of a Place all run at once', async () => {
    const user = await openLostMillennium();
    await chooseSuperAndUltra(user);
    await user.click(screen.getByRole('button', { name: 'Place all 2' }));

    await user.click(undoButton());

    expect(pocketNamed('Page 1, slot 1, empty')).not.toBeNull();
    expect(pocketNamed('Page 1, slot 2, empty')).not.toBeNull();
  });

  it('puts each swapped copy back in its own pocket', async () => {
    saveBinderWith({ 0: savedDarkMagician, 1: savedPotOfGreed });
    const { user } = openApp();
    moveCopyWithMouse(
      pocket('Page 1, slot 1: Dark Magician'),
      pocket('Page 1, slot 2: Pot of Greed'),
    );

    await user.click(undoButton());

    expect([
      pocketNamed('Page 1, slot 1: Dark Magician'),
      pocketNamed('Page 1, slot 2: Pot of Greed'),
    ]).toEqual([pocket('Page 1, slot 1: Dark Magician'), pocket('Page 1, slot 2: Pot of Greed')]);
  });

  it('changes neither the binder nor the announcement when there is nothing to undo', async () => {
    saveBinderWith({ 0: savedDarkMagician });
    const { user } = openApp();

    await user.click(undoButton());

    expect([pocketNamed('Page 1, slot 1: Dark Magician') !== null, announcement()]).toEqual([
      true,
      '',
    ]);
  });

  it('is unavailable after going back to the shelf and opening the binder again, which keeps the copy', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);
    await user.click(screen.getByRole('button', { name: 'Back to shelf' }));

    openFirstBinder();

    expect([
      undoButton().getAttribute('aria-disabled'),
      pocketNamed('Page 1, slot 1: Dark Magician') !== null,
    ]).toEqual(['true', true]);
  });
});

describe('Ctrl+Z', () => {
  it('puts back a copy removed from its detail in the condition it had', async () => {
    saveBinderWith({ 0: savedDarkMagician });
    const { user } = openApp();
    await setLightlyPlayed(user);
    await user.click(screen.getByRole('button', { name: 'Remove from slot' }));

    await pressCtrlZ(user);

    expect(await detailOf(user, pocket('Page 1, slot 1: Dark Magician'))).toEqual({
      printing: 'LOB-EN005',
      condition: 'Lightly Played',
    });
  });

  it('takes back a condition change on a second press and announces it', async () => {
    saveBinderWith({ 0: savedDarkMagician });
    const { user } = openApp();
    await setLightlyPlayed(user);
    await user.click(screen.getByRole('button', { name: 'Remove from slot' }));
    await pressCtrlZ(user);

    await pressCtrlZ(user);

    expect(announcement()).toBe('Undid: Changed LOB-EN005 in page 1, slot 1 to Lightly Played.');
    expect((await detailOf(user, pocket('Page 1, slot 1: Dark Magician'))).condition).toBe(
      'Near Mint',
    );
  });

  it('puts back a cleared page and keeps selecting', async () => {
    saveBinderWith(
      Object.fromEntries(Array.from({ length: 9 }, (_, index) => [index, savedDarkMagician])),
    );
    const { user } = openApp();
    await user.click(screen.getByRole('button', { name: 'Select' }));
    const bar = screen.getByRole('group', { name: 'Selecting copies' });
    await user.click(within(bar).getByRole('button', { name: 'Select page 1' }));
    await user.click(within(bar).getByRole('button', { name: 'Clear selected' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Clear page 1?' })).getByRole('button', {
        name: 'Clear 9 copies',
      }),
    );

    await pressCtrlZ(user);

    expect([
      within(screen.getByRole('region', { name: 'Page 1' })).queryAllByRole('button', {
        name: /: Dark Magician$/,
      }).length,
      screen.queryByRole('group', { name: 'Selecting copies' }) !== null,
    ]).toEqual([9, true]);
  });

  it('moves focus to Done when it empties the page whose Select page button had focus', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);
    await user.click(screen.getByRole('button', { name: 'Select' }));
    const bar = screen.getByRole('group', { name: 'Selecting copies' });
    within(bar).getByRole('button', { name: 'Select page 1' }).focus();

    await pressCtrlZ(user);

    expect(document.activeElement).toBe(within(bar).getByRole('button', { name: 'Done' }));
  });

  it('moves focus to Add cards when it empties the binder while Select had focus', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);
    await user.click(screen.getByRole('button', { name: 'Close catalogue' }));
    screen.getByRole('button', { name: 'Select' }).focus();

    await pressCtrlZ(user);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Add cards/ }));
  });

  it('leaves focus on a control that is still there to use', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);
    await user.click(screen.getByRole('button', { name: 'Close catalogue' }));
    screen.getByRole('button', { name: 'Next spread' }).focus();

    await pressCtrlZ(user);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next spread' }));
  });

  it('changes neither the binder nor the announcement when there is nothing to undo', async () => {
    saveBinderWith({ 0: savedDarkMagician });
    const { user } = openApp();

    await pressCtrlZ(user);

    expect([pocketNamed('Page 1, slot 1: Dark Magician') !== null, announcement()]).toEqual([
      true,
      '',
    ]);
  });

  it('is left to the catalogue search field, and the binder is unchanged', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);
    await user.click(screen.getByRole('button', { name: 'Back to results' }));
    const search = screen.getByRole('searchbox', { name: 'Search cards and sets' });

    const notPrevented = fireEvent.keyDown(search, { key: 'z', ctrlKey: true });

    expect([notPrevented, pocketNamed('Page 1, slot 1: Dark Magician') !== null]).toEqual([
      true,
      true,
    ]);
  });

  it("does nothing while a copy's detail is open", async () => {
    saveBinderWith({ 0: savedDarkMagician });
    const { user } = openApp();
    await setLightlyPlayed(user);
    // Away from the Condition field, whose own Ctrl+Z the workspace leaves alone anyway.
    screen.getByRole('button', { name: 'Close' }).focus();

    await pressCtrlZ(user);

    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Condition' }).value).toBe(
      'Lightly Played',
    );
  });

  it('does nothing while the clear confirmation is open', async () => {
    saveBinderWith({ 0: savedDarkMagician });
    const { user } = openApp();
    await setLightlyPlayed(user);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: 'Select' }));
    await user.click(pocket('Page 1, slot 1: Dark Magician'));
    await user.click(screen.getByRole('button', { name: 'Clear selected' }));

    await pressCtrlZ(user);

    expect(announcement()).toBe('Changed LOB-EN005 in page 1, slot 1 to Lightly Played.');
  });

  it('does nothing while a copy is being dragged', async () => {
    saveBinderWith({ 0: savedDarkMagician, 1: savedPotOfGreed });
    const { user } = openApp();
    moveCopyWithMouse(
      pocket('Page 1, slot 1: Dark Magician'),
      pocket('Page 1, slot 2: Pot of Greed'),
    );
    dragCopy(pocket('Page 1, slot 1: Pot of Greed'), pocket('Page 1, slot 3, empty'));

    await pressCtrlZ(user);

    expect(announcement()).toBe(
      'Swapped LOB-EN005 to page 1, slot 2 and LOB-EN119 to page 1, slot 1.',
    );
  });

  it('does nothing while a dragged copy is held across a turn', () => {
    saveBinderWith({ 0: savedDarkMagician, 1: savedPotOfGreed });
    openApp();
    moveCopyWithMouse(
      pocket('Page 1, slot 1: Dark Magician'),
      pocket('Page 1, slot 2: Pot of Greed'),
    );
    dragCopy(pocket('Page 1, slot 1: Pot of Greed'), pocket('Page 1, slot 3, empty'));
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });

    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });

    expect(announcement()).toBe(
      'Swapped LOB-EN005 to page 1, slot 2 and LOB-EN119 to page 1, slot 1.',
    );
  });

  it('does nothing while a copy is pressed but not yet dragged', () => {
    saveBinderWith({ 0: savedDarkMagician, 1: savedPotOfGreed });
    openApp();
    moveCopyWithMouse(
      pocket('Page 1, slot 1: Dark Magician'),
      pocket('Page 1, slot 2: Pot of Greed'),
    );
    const pressed = pocket('Page 1, slot 1: Pot of Greed');
    const { x, y } = centreOf(pressed);
    pressAt(pressed, x, y);

    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });

    expect(announcement()).toBe(
      'Swapped LOB-EN005 to page 1, slot 2 and LOB-EN119 to page 1, slot 1.',
    );
  });

  it('does nothing while the binder is turning', () => {
    prefersReducedMotion(false);
    saveBinderWith({ 0: savedDarkMagician, 1: savedPotOfGreed });
    openApp();
    moveCopyWithMouse(
      pocket('Page 1, slot 1: Dark Magician'),
      pocket('Page 1, slot 2: Pot of Greed'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next spread' }));

    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });

    expect(announcement()).toBe(
      'Swapped LOB-EN005 to page 1, slot 2 and LOB-EN119 to page 1, slot 1.',
    );
  });

  it('does nothing with Shift held', async () => {
    const { user } = openApp();
    await placeDarkMagician(user);

    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');

    expect(pocketNamed('Page 1, slot 1: Dark Magician')).not.toBeNull();
  });
});
