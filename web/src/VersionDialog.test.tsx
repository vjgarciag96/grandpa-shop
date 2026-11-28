import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import type { Deployment } from './deployment';
import { openFirstBinder } from './test/app';
import { fakeCatalogue } from './test/fakeCatalogue';
import {
  BUILT_AT,
  development,
  fakeDeployment,
  NEWER_COMMIT,
  RUNNING_COMMIT,
} from './test/fakeDeployment';

const latest = { commit: RUNNING_COMMIT, builtAt: BUILT_AT };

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

/** Opens the version dialog on the shelf of a site described by `deployment`. */
function openVersionDialog(deployment: Deployment) {
  showShelf(deployment);
  tapMarkAt(tenQuickTaps);
  return within(screen.getByRole('dialog', { name: 'App version' }));
}

describe('opening the version dialog from the logo mark', () => {
  it('opens nothing after 9 quick taps on the shelf', () => {
    showShelf(fakeDeployment({ served: latest }).deployment);

    tapMarkAt([0, 100, 200, 300, 400, 500, 600, 700, 800]);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the version dialog on the 10th quick tap on the shelf', () => {
    showShelf(fakeDeployment({ served: latest }).deployment);

    tapMarkAt(tenQuickTaps);

    expect(screen.getByRole('dialog', { name: 'App version' })).toBeDefined();
  });

  it('opens nothing after 5 taps, a pause over 1.5 s, and 5 more', () => {
    showShelf(fakeDeployment({ served: latest }).deployment);

    tapMarkAt([0, 100, 200, 300, 400, 1901, 2000, 2100, 2200, 2300]);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens on 5 more quick taps after the pause', () => {
    showShelf(fakeDeployment({ served: latest }).deployment);
    tapMarkAt([0, 100, 200, 300, 400, 1901, 2000, 2100, 2200, 2300]);

    tapMarkAt([2400, 2500, 2600, 2700, 2800]);

    expect(screen.getByRole('dialog', { name: 'App version' })).toBeDefined();
  });

  it('opens the version dialog on the 10th quick tap at the head of an open binder', () => {
    showShelf(fakeDeployment({ served: latest }).deployment);
    openFirstBinder();

    tapMarkAt(tenQuickTaps);

    expect(screen.getByRole('dialog', { name: 'App version' })).toBeDefined();
  });

  it('opens nothing after 10 quick taps on the app name', () => {
    showShelf(fakeDeployment({ served: latest }).deployment);

    clickAt(() => screen.getByRole('heading', { name: 'Grandpa Shop' }), tenQuickTaps);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on Escape', () => {
    openVersionDialog(fakeDeployment({ served: latest }).deployment);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the version dialog', () => {
  it('shows the running commit’s first 7 characters as the version', () => {
    const dialog = openVersionDialog(fakeDeployment({ served: latest }).deployment);

    expect(dialog.getByText('0123456')).toBeDefined();
  });

  it('shows when the running build was built', () => {
    const dialog = openVersionDialog(fakeDeployment({ served: latest }).deployment);

    expect(dialog.getByText(/2026/).getAttribute('datetime')).toBe(BUILT_AT);
  });

  it('says it is checking while the site has not answered', () => {
    const dialog = openVersionDialog(fakeDeployment({ served: 'pending' }).deployment);

    expect(dialog.getByRole('status').textContent).toBe('Checking for a newer version…');
  });

  it('says the version is the latest when the site serves the running commit', async () => {
    const dialog = openVersionDialog(fakeDeployment({ served: latest }).deployment);

    expect(await dialog.findByText("You're on the latest version")).toBeDefined();
  });

  it('says a newer version is available, with its short commit, when the site serves another commit', async () => {
    const dialog = openVersionDialog(
      fakeDeployment({ served: { commit: NEWER_COMMIT, builtAt: BUILT_AT } }).deployment,
    );

    expect(await dialog.findByText('A newer version is available (fedcba9)')).toBeDefined();
  });

  it('offers no Reload while the version is the latest', async () => {
    const dialog = openVersionDialog(fakeDeployment({ served: latest }).deployment);
    await dialog.findByText("You're on the latest version");

    expect(dialog.queryByRole('button', { name: 'Reload' })).toBeNull();
  });

  it('asks for a page reload from Reload when a newer version is available', async () => {
    const { deployment, reloads } = fakeDeployment({
      served: { commit: NEWER_COMMIT, builtAt: BUILT_AT },
    });
    const dialog = openVersionDialog(deployment);

    fireEvent.click(await dialog.findByRole('button', { name: 'Reload' }));

    expect(reloads).toHaveBeenCalledOnce();
  });

  it('says it couldn’t check when the site does not answer', async () => {
    const dialog = openVersionDialog(fakeDeployment({ served: 'fails' }).deployment);

    expect(await dialog.findByText("Couldn't check for a newer version")).toBeDefined();
  });

  it('says it couldn’t check when the site answers without a commit', async () => {
    const dialog = openVersionDialog(fakeDeployment({ served: { builtAt: BUILT_AT } }).deployment);

    expect(await dialog.findByText("Couldn't check for a newer version")).toBeDefined();
  });

  it('shows a development build as development, with no freshness line', () => {
    const dialog = openVersionDialog(
      fakeDeployment({ running: development, served: latest }).deployment,
    );

    expect(dialog.getByText('development')).toBeDefined();
    expect(dialog.queryByRole('status')).toBeNull();
  });

  it('does not ask the site for its version from a development build', () => {
    const { deployment, checks } = fakeDeployment({ running: development, served: latest });

    openVersionDialog(deployment);

    expect(checks).not.toHaveBeenCalled();
  });
});
