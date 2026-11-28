import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';

const COMMIT = process.env.GRANDPA_SHOP_COMMIT;
const OTHER_COMMIT = 'fedcba9876543210fedcba9876543210fedcba98';
const desktop = { width: 1440, height: 900 };

if (!COMMIT) {
  throw new Error(
    'Set GRANDPA_SHOP_COMMIT to the commit the app was built with, for both npm run build and npm run test:e2e',
  );
}

test('writes the build commit to dist/version.json', async () => {
  const served = JSON.parse(await readFile(new URL('../dist/version.json', import.meta.url)));

  assert.equal(served.commit, COMMIT, 'version.json holds the commit the build was given');
});

test(`shows ${COMMIT.slice(0, 7)} and when it was built after ten taps on the logo mark`, async () => {
  const { builtAt } = JSON.parse(await readFile(new URL('../dist/version.json', import.meta.url)));

  await withBuiltApp(desktop, serveVersion(), async (page) => {
    const dialog = await openVersionDialog(page);

    await dialog.getByText(COMMIT.slice(0, 7), { exact: true }).waitFor();
    assert.equal(
      await dialog.locator('time').getAttribute('datetime'),
      builtAt,
      'the dialog shows the build time version.json holds',
    );
  });
});

test('says the version is the latest when the site serves the same build', async () => {
  await withBuiltApp(desktop, serveVersion(), async (page) => {
    const dialog = await openVersionDialog(page);

    await dialog.getByRole('status').filter({ hasText: "You're on the latest version" }).waitFor();
    assert.equal(await dialog.getByRole('button', { name: 'Reload' }).count(), 0, 'no Reload');
  });
});

test('says a newer version is available, with Reload, when the site serves another commit', async () => {
  const newer = (route) =>
    route.fulfill({ json: { commit: OTHER_COMMIT, builtAt: '2026-11-28T10:00:00.000Z' } });

  await withBuiltApp(desktop, serveVersion(newer), async (page) => {
    const dialog = await openVersionDialog(page);

    await dialog
      .getByRole('status')
      .filter({ hasText: 'A newer version is available (fedcba9)' })
      .waitFor();
    await dialog.getByRole('button', { name: 'Reload' }).waitFor();
  });
});

test("says it couldn't check when version.json answers 500", async () => {
  const failing = (route) => route.fulfill({ status: 500 });

  await withBuiltApp(desktop, serveVersion(failing), async (page) => {
    const dialog = await openVersionDialog(page);

    await dialog
      .getByRole('status')
      .filter({ hasText: "Couldn't check for a newer version" })
      .waitFor();
  });
});

test('keeps an open binder still behind the version dialog and closes on Escape', async () => {
  await withBuiltApp(desktop, serveVersion(), async (page) => {
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const position = page.locator('.binder__position');
    await position.filter({ hasText: /^Page 1$/ }).waitFor();
    const dialog = await openVersionDialog(page);

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');

    await dialog.waitFor({ state: 'detached' });
    assert.equal(await position.textContent(), 'Page 1', 'the binder stays on page 1');
  });
});

/** Clicks the logo mark ten times in a row, and returns the version dialog that opens. */
async function openVersionDialog(page) {
  const mark = page.locator('.app-mark');
  for (let tap = 0; tap < 10; tap++) await mark.click();
  const dialog = page.getByRole('dialog', { name: 'App version' });
  await dialog.waitFor();
  return dialog;
}

/** Serves the built site with an empty catalogue, answering /version.json with `version` when given. */
function serveVersion(version) {
  return (route, origin) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin.origin) return route.abort();
    if (url.pathname === '/version.json' && version) return version(route);
    if (url.pathname === '/api/cards') return route.fulfill({ json: { cards: [] } });
    if (url.pathname === '/api/sets') return route.fulfill({ json: { sets: [] } });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 404 });
    return route.continue();
  };
}
