import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import type { Deployment } from './deployment';
import { openFirstBinder } from './test/app';
import { fakeCatalogue } from './test/fakeCatalogue';
import {
  BUILT_AT,
  development,
  failing,
  fakeDeployment,
  NEWER_COMMIT,
  RUNNING_COMMIT,
  serving,
  stalling,
} from './test/fakeDeployment';

const latest = serving({ commit: RUNNING_COMMIT, builtAt: BUILT_AT });
const newer = serving({ commit: NEWER_COMMIT, builtAt: BUILT_AT });

/** Renders the app on the shelf, on a site described by `deployment`. */
function showShelf(deployment: Deployment) {
  render(<App catalogue={fakeCatalogue().catalogue} deployment={deployment} />);
}

/** Clicks `target` once at each of `times`, in milliseconds on the page's clock. */
function clickAt(target: () => Element, times: number[]) {
  const clock = vi.spyOn(performance, 'now');
  for (const at of times) {
    clock.mockReturnValue(at);
    fireEvent.click(target());
  }
}

/** Clicks the logo mark once at each of `times`. The mark is hidden from assistive technology, so it has no role. */
const tapMarkAt = (times: number[]) => clickAt(() => document.querySelector('.app-mark')!, times);

const tenQuickTaps = [0, 100, 200, 300, 400, 500, 600, 700, 800, 900];

const versionDialog = () => screen.getByRole('dialog', { name: 'App version' });

/** Opens the version dialog on the shelf of a site described by `deployment`. */
function openVersionDialog(deployment: Deployment) {
  showShelf(deployment);
  tapMarkAt(tenQuickTaps);
  return within(versionDialog());
}

/** Opens Binder 1, aims at its first pocket, and opens the version dialog over it. */
function openVersionDialogOverAimedBinder() {
  showShelf(fakeDeployment({ answer: latest }).deployment);
  openFirstBinder();
  fireEvent.click(pocket('Page 1, slot 1, empty'));
  tapMarkAt(tenQuickTaps);
}

const pocket = (name: string) => screen.getByRole('button', { name, hidden: true });
const shownPages = () =>
  screen
    .getAllByRole('region', { name: /^Page \d+$/, hidden: true })
    .map((page) => page.getAttribute('aria-label'));

describe('opening the version dialog from the logo mark', () => {
  it('opens nothing after 9 quick taps on the shelf', () => {
    showShelf(fakeDeployment({ answer: latest }).deployment);

    tapMarkAt([0, 100, 200, 300, 400, 500, 600, 700, 800]);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the version dialog on the 10th quick tap on the shelf', () => {
    showShelf(fakeDeployment({ answer: latest }).deployment);

    tapMarkAt(tenQuickTaps);

    versionDialog();
  });

  it('opens nothing after 5 taps, a pause over 1.5 s, and 5 more', () => {
    showShelf(fakeDeployment({ answer: latest }).deployment);

    tapMarkAt([0, 100, 200, 300, 400, 1901, 2000, 2100, 2200, 2300]);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens on 5 more quick taps after the pause', () => {
    showShelf(fakeDeployment({ answer: latest }).deployment);
    tapMarkAt([0, 100, 200, 300, 400, 1901, 2000, 2100, 2200, 2300]);

    tapMarkAt([2400, 2500, 2600, 2700, 2800]);

    versionDialog();
  });

  it('opens the version dialog on the 10th quick tap at the head of an open binder', () => {
    showShelf(fakeDeployment({ answer: latest }).deployment);
    openFirstBinder();

    tapMarkAt(tenQuickTaps);

    versionDialog();
  });

  it('opens nothing after 10 quick taps on the app name', () => {
    showShelf(fakeDeployment({ answer: latest }).deployment);

    clickAt(() => screen.getByRole('heading', { name: 'Grandpa Shop' }), tenQuickTaps);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on Escape', () => {
    openVersionDialog(fakeDeployment({ answer: latest }).deployment);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('leaves the shelf behind it inert', () => {
    openVersionDialog(fakeDeployment({ answer: latest }).deployment);

    const newBinder = screen.getByRole('button', { name: 'New binder', hidden: true });

    expect(newBinder.closest('[inert]')).not.toBeNull();
  });
});

describe('the version dialog over an open binder', () => {
  it('leaves the binder behind it inert', () => {
    openVersionDialogOverAimedBinder();

    const settings = screen.getByRole('button', { name: 'Binder settings', hidden: true });

    expect(settings.closest('[inert]')).not.toBeNull();
  });

  it('keeps the spread from turning with the right arrow key', () => {
    openVersionDialogOverAimedBinder();

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });

    expect(shownPages()).toEqual(['Page 1']);
  });

  it('closes on Escape', () => {
    openVersionDialogOverAimedBinder();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the aimed pocket aimed when Escape closes it', () => {
    openVersionDialogOverAimedBinder();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

    expect(pocket('Page 1, slot 1, empty').classList.contains('slot--aimed')).toBe(true);
  });
});

describe('the version dialog', () => {
  it('shows the running commit’s first 7 characters as the version', () => {
    const dialog = openVersionDialog(fakeDeployment({ answer: latest }).deployment);

    dialog.getByText('0123456');
  });

  it('shows when the running build was built, in the viewer’s locale and zone', () => {
    const dialog = openVersionDialog(fakeDeployment({ answer: latest }).deployment);

    const built = dialog.getByText('Nov 28, 2026, 2:00 AM');

    expect(built.getAttribute('datetime')).toBe(BUILT_AT);
  });

  it('says it is checking while the site has not answered', () => {
    const dialog = openVersionDialog(fakeDeployment({ answer: stalling }).deployment);

    expect(dialog.getByRole('status').textContent).toBe('Checking for a newer version…');
  });

  it('stops asking the site when it closes before the answer', () => {
    const { deployment, asks } = fakeDeployment({ answer: stalling });
    const dialog = openVersionDialog(deployment);

    fireEvent.click(dialog.getByRole('button', { name: 'Close' }));

    expect(asks.mock.calls[0][0].aborted).toBe(true);
  });

  it('says the version is the latest when the site serves the running commit', async () => {
    const dialog = openVersionDialog(fakeDeployment({ answer: latest }).deployment);

    await dialog.findByText("You're on the latest version");
  });

  it('says a newer version is available, with its short commit, when the site serves another commit', async () => {
    const dialog = openVersionDialog(fakeDeployment({ answer: newer }).deployment);

    await dialog.findByText('A newer version is available (fedcba9)');
  });

  it('offers no Reload while the version is the latest', async () => {
    const dialog = openVersionDialog(fakeDeployment({ answer: latest }).deployment);
    await dialog.findByText("You're on the latest version");

    expect(dialog.queryByRole('button', { name: 'Reload' })).toBeNull();
  });

  it('asks for a page reload from Reload when a newer version is available', async () => {
    const { deployment, reloads } = fakeDeployment({ answer: newer });
    const dialog = openVersionDialog(deployment);

    fireEvent.click(await dialog.findByRole('button', { name: 'Reload' }));

    expect(reloads).toHaveBeenCalledOnce();
  });

  it('says it couldn’t check when the site does not answer', async () => {
    const dialog = openVersionDialog(fakeDeployment({ answer: failing }).deployment);

    await dialog.findByText("Couldn't check for a newer version");
  });

  it('offers no Reload when the site does not answer', async () => {
    const dialog = openVersionDialog(fakeDeployment({ answer: failing }).deployment);
    await dialog.findByText("Couldn't check for a newer version");

    expect(dialog.queryByRole('button', { name: 'Reload' })).toBeNull();
  });

  it('says it couldn’t check when the site answers without a commit', async () => {
    const dialog = openVersionDialog(
      fakeDeployment({ answer: serving({ builtAt: BUILT_AT }) }).deployment,
    );

    await dialog.findByText("Couldn't check for a newer version");
  });

  it('offers no Reload when the site answers without a commit', async () => {
    const dialog = openVersionDialog(
      fakeDeployment({ answer: serving({ builtAt: BUILT_AT }) }).deployment,
    );
    await dialog.findByText("Couldn't check for a newer version");

    expect(dialog.queryByRole('button', { name: 'Reload' })).toBeNull();
  });

  it('shows a development build as development, with no freshness line', () => {
    const dialog = openVersionDialog(
      fakeDeployment({ running: development, answer: latest }).deployment,
    );

    dialog.getByText('development');
    expect(dialog.queryByRole('status')).toBeNull();
  });

  it('does not ask the site for its version from a development build', () => {
    const { deployment, asks } = fakeDeployment({ running: development, answer: latest });

    openVersionDialog(deployment);

    expect(asks).not.toHaveBeenCalled();
  });
});
