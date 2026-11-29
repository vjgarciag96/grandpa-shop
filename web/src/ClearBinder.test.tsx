import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { openApp, type User } from './test/app';
import { saveBinderWith, savedDarkMagician, saveElevenCopies } from './test/binder';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';

const emptyPocketsOn = (page: number) =>
  within(screen.getByRole('region', { name: `Page ${page}` })).queryAllByRole('button', {
    name: /, empty$/,
  }).length;

const copiesShown = () => screen.queryAllByRole('button', { name: /^Page \d+, slot \d+: / }).length;

const settingsDialog = () => screen.getByRole('dialog', { name: 'Binder settings' });

const confirmation = () => screen.getByRole('dialog', { name: 'Clear Binder 1?' });

const announcement = () => document.querySelector('.binder__announcement')?.textContent?.trim();

async function askToClear(user: User) {
  await user.click(screen.getByRole('button', { name: 'Binder settings' }));
  await user.click(within(settingsDialog()).getByRole('button', { name: 'Clear binder' }));
}

async function clearElevenCopies(user: User) {
  await askToClear(user);
  await user.click(within(confirmation()).getByRole('button', { name: 'Clear 11 copies' }));
}

async function turnToPages2And3(user: User) {
  await user.click(screen.getByRole('button', { name: 'Next spread' }));
}

beforeEach(() => {
  stubLayout();
  prefersReducedMotion(true);
});

describe('opening the settings of a binder with copies', () => {
  it('starts on the settings close button', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await user.click(screen.getByRole('button', { name: 'Binder settings' }));

    expect(document.activeElement).toBe(
      within(settingsDialog()).getByRole('button', { name: 'Close' }),
    );
  });
});

describe('asking to clear a binder of eleven copies', () => {
  it('says how many copies leave the binder for good', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await askToClear(user);

    expect(
      within(confirmation()).getByText("11 copies leave the binder. This can't be undone."),
    ).toBeTruthy();
  });

  it('starts on the confirmation’s close button', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await askToClear(user);

    expect(document.activeElement).toBe(
      within(confirmation()).getByRole('button', { name: 'Close' }),
    );
  });

  it('puts the settings out of reach while it asks', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await askToClear(user);

    expect(settingsDialog().closest('[inert]')).not.toBeNull();
  });
});

describe('asking to clear a binder of one copy', () => {
  it('speaks of 1 copy', async () => {
    saveBinderWith({ 0: savedDarkMagician });
    const { user } = openApp();

    await askToClear(user);

    expect([
      within(confirmation()).getByText(/leaves? the binder/).textContent,
      within(confirmation()).getByRole('button', { name: /^Clear \d/ }).textContent,
    ]).toEqual(["1 copy leaves the binder. This can't be undone.", 'Clear 1 copy']);
  });
});

describe('clearing a binder of eleven copies', () => {
  it('leaves page 1 with 9 empty pockets', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await clearElevenCopies(user);

    expect(emptyPocketsOn(1)).toBe(9);
  });

  it('leaves page 2 with 9 empty pockets', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await clearElevenCopies(user);

    await turnToPages2And3(user);

    expect(emptyPocketsOn(2)).toBe(9);
  });

  it('announces the 11 cleared copies', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await clearElevenCopies(user);

    expect(announcement()).toBe('Cleared 11 copies from the binder.');
  });

  it('closes both dialogs and returns focus to Binder settings', async () => {
    saveElevenCopies();
    const { user } = openApp();

    await clearElevenCopies(user);

    expect(screen.queryAllByRole('dialog')).toEqual([]);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Binder settings' }));
  });

  it('keeps the spread it was cleared from', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await turnToPages2And3(user);

    await clearElevenCopies(user);

    expect(screen.getByText('Pages 2–3')).toBeTruthy();
  });

  it('shows page 1 with no copies when the app is opened again', async () => {
    saveElevenCopies();
    const first = openApp();
    await clearElevenCopies(first.user);
    first.close();

    openApp();

    expect(copiesShown()).toBe(0);
  });
});

describe('cancelling a clear', () => {
  it('keeps the 9 copies on page 1', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await askToClear(user);

    await user.click(within(confirmation()).getByRole('button', { name: 'Cancel' }));

    expect(copiesShown()).toBe(9);
  });

  it('returns to the settings with focus on Clear binder', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await askToClear(user);

    await user.click(within(confirmation()).getByRole('button', { name: 'Cancel' }));

    expect(document.activeElement).toBe(
      within(settingsDialog()).getByRole('button', { name: 'Clear binder' }),
    );
  });

  it('closes only the confirmation on Escape', async () => {
    saveElevenCopies();
    const { user } = openApp();
    await askToClear(user);

    await user.keyboard('{Escape}');

    expect(
      screen.getAllByRole('dialog').map((dialog) => dialog.getAttribute('aria-label')),
    ).toEqual(['Binder settings']);
  });
});

describe('an empty binder', () => {
  it('offers no clear', async () => {
    const { user } = openApp();

    await user.click(screen.getByRole('button', { name: 'Binder settings' }));

    expect(
      within(settingsDialog()).getByRole<HTMLButtonElement>('button', { name: 'Clear binder' })
        .disabled,
    ).toBe(true);
  });
});
