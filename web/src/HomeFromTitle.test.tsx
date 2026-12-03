import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';
import { openApp, openFirstBinder, shelfList, shownPages } from './test/app';
import { saveBinderWith, savedPlayedSdyDarkMagician } from './test/binder';
import { fakeCatalogue } from './test/fakeCatalogue';

const homeButton = () => screen.getByRole('button', { name: 'Grandpa Shop' });
const binder1Spine = () => within(shelfList()!).getByRole('button', { name: 'Binder 1' });

/** Clicks the logo mark once. The mark is hidden from assistive technology, so it has no role. */
const tapMark = () => fireEvent.click(document.querySelector('.app-mark')!);

describe('going home by the app name in an open binder', () => {
  it('shows the binder shelf', async () => {
    const { user } = openApp();

    await user.click(homeButton());

    expect(shelfList()).not.toBeNull();
  });

  it('shows no binder spread', async () => {
    const { user } = openApp();

    await user.click(homeButton());

    expect(shownPages()).toEqual([]);
  });

  it('puts focus on the spine of the binder just left', async () => {
    const { user } = openApp();

    await user.click(homeButton());

    expect(document.activeElement).toBe(binder1Spine());
  });

  it('goes home on Enter', async () => {
    const { user } = openApp();
    homeButton().focus();

    await user.keyboard('{Enter}');

    expect(document.activeElement).toBe(binder1Spine());
  });

  it('goes home on Space', async () => {
    const { user } = openApp();
    homeButton().focus();

    await user.keyboard(' ');

    expect(document.activeElement).toBe(binder1Spine());
  });

  it('keeps the name as the level-1 heading around the button', () => {
    openApp();

    const heading = screen.getByRole('heading', { level: 1, name: 'Grandpa Shop' });

    expect(heading.contains(homeButton())).toBe(true);
  });

  it('keeps the Grandpa Shop heading out of the binder’s main region', () => {
    openApp();

    const heading = screen.getByRole('heading', { level: 1, name: 'Grandpa Shop' });

    expect(screen.getByRole('main').contains(heading)).toBe(false);
  });

  it('leaves the Grandpa Shop button inert while Binder settings is open', async () => {
    const { user } = openApp();

    await user.click(screen.getByRole('button', { name: 'Binder settings' }));

    const home = screen.getByRole('button', { name: 'Grandpa Shop', hidden: true });
    expect(home.closest('[inert]')).not.toBeNull();
  });

  it('lets the Grandpa Shop button be used again once Binder settings is closed', async () => {
    const { user } = openApp();
    await user.click(screen.getByRole('button', { name: 'Binder settings' }));

    await user.keyboard('{Escape}');

    expect(homeButton().closest('[inert]')).toBeNull();
  });

  it('goes home while copies are being selected, leaving the selection behind', async () => {
    saveBinderWith({ 0: savedPlayedSdyDarkMagician });
    const { user } = openApp();
    await user.click(screen.getByRole('button', { name: 'Select' }));
    await user.click(screen.getByRole('button', { name: 'Page 1, slot 1: Dark Magician' }));

    await user.click(homeButton());
    openFirstBinder();

    expect(screen.queryByRole('group', { name: 'Selecting copies' })).toBeNull();
  });
});

describe('going home by the logo mark in an open binder', () => {
  it('shows the binder shelf with focus on the spine of the binder just left', () => {
    openApp();

    tapMark();

    expect(document.activeElement).toBe(binder1Spine());
  });
});

describe('the app name on the shelf', () => {
  it('is a heading with no button', () => {
    render(<App catalogue={fakeCatalogue().catalogue} />);

    expect(screen.queryByRole('button', { name: 'Grandpa Shop' })).toBeNull();
  });
});
