/** Steps on an open binder's desk that several e2e files share. */

/** Opens Binder 1 from the shelf the app starts on and waits for its first page. */
export async function openBinder1(page) {
  await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
  await page
    .locator('.binder__position')
    .filter({ hasText: /^Page 1$/ })
    .waitFor();
}

/** Gives the open binder `pages` pages in Binder settings. */
export async function resizeOpenBinder(page, pages) {
  await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'Binder settings' });
  await settings.getByRole('spinbutton', { name: 'Pages' }).fill(String(pages));
  await settings.getByRole('button', { name: 'Save binder', exact: true }).click();
  await settings.waitFor({ state: 'detached' });
}

/** Presses Next spread until the spread shows page `last` on its right. */
export async function turnUntil(page, last) {
  const right = page.getByRole('region', { name: `Page ${last}`, exact: true });
  while (!(await right.isVisible())) {
    await page.getByRole('button', { name: 'Next spread', exact: true }).click();
  }
}

/** Let a resize, an opened panel, or a swapped head reach the layout before measuring it. */
export const nextFrames = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
