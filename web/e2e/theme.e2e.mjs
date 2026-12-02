import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { openLostMillennium, serveLostMillennium } from './lostMillennium.mjs';

const laptop = { width: 1440, height: 900 };
const tokens = JSON.parse(await readFile(new URL('../../design/tokens.json', import.meta.url)));

/** `#224B87` as a browser reports a computed colour: `rgb(34, 75, 135)`. */
function computed(hex) {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgb(${red}, ${green}, ${blue})`;
}

/** The page colour of each scheme, pinned here so a wrong value in tokens.json is caught. */
const pageColour = { light: 'rgb(252, 248, 240)', dark: 'rgb(37, 32, 26)' };

const background = (locator) =>
  locator.evaluate((element) => getComputedStyle(element).backgroundColor);

for (const colorScheme of ['light', 'dark']) {
  const colours = tokens.color[colorScheme];

  test(`paints the page, the binder page, and a filled action in the ${colorScheme} colours when the OS asks for ${colorScheme}`, async () => {
    await withBuiltApp(
      laptop,
      serveLostMillennium,
      async (page) => {
        const body = await background(page.locator('body'));
        await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
        const binderPage = await background(page.locator('.page').first());
        await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
        const save = await background(
          page
            .getByRole('dialog', { name: 'Binder settings' })
            .getByRole('button', { name: 'Save binder', exact: true }),
        );

        assert.equal(body, pageColour[colorScheme], `the ${colorScheme} page is the pinned colour`);
        assert.deepEqual(
          { body, binderPage, save },
          {
            body: computed(colours.surface),
            binderPage: computed(colours.binderPage),
            save: computed(colours.primary),
          },
        );
      },
      { colorScheme },
    );
  });

  test(`paints a pressed rarity toggle apart from a tonal action in ${colorScheme}`, async () => {
    await withBuiltApp(
      laptop,
      serveLostMillennium,
      async (page) => {
        const panel = await openLostMillennium(page);
        const common = panel
          .getByRole('group', { name: 'Rarity' })
          .getByRole('button', { name: 'Common 35', exact: true });
        await common.click();
        await page.mouse.move(0, 0);

        const toggle = await background(common);
        const tonal = await background(
          page.getByRole('button', { name: 'Next spread', exact: true }),
        );

        assert.equal(await common.getAttribute('aria-pressed'), 'true');
        assert.deepEqual(
          { toggle, tonal },
          {
            toggle: computed(colours.selectedContainer),
            tonal: computed(colours.neutralContainer),
          },
        );
        assert.notEqual(toggle, tonal);
      },
      { colorScheme },
    );
  });

  test(`keeps the shape of disabled controls in an empty binder in ${colorScheme}`, async () => {
    await withBuiltApp(
      laptop,
      serveLostMillennium,
      async (page) => {
        await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
        const previous = page.getByRole('button', { name: 'Previous spread', exact: true });
        const tonal = {
          disabled: await background(previous),
          enabled: await background(page.getByRole('button', { name: 'Next spread', exact: true })),
        };
        const select = page.getByRole('button', { name: 'Select', exact: true });
        const pill = await select.evaluate((element) => ({
          disabled: element.disabled,
          radius: parseFloat(getComputedStyle(element).borderTopLeftRadius),
          height: element.getBoundingClientRect().height,
        }));
        await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
        const move = page
          .getByRole('dialog', { name: 'Binder settings' })
          .getByRole('button', { name: 'Move empty pages to the back', exact: true });

        assert.equal(await move.isDisabled(), true, 'an empty binder has no empty pages to move');
        assert.equal(await background(move), 'rgba(0, 0, 0, 0)', 'a text action gains no fill');
        assert.equal(await previous.isDisabled(), true, 'page 1 has no spread before it');
        assert.deepEqual(tonal, {
          disabled: computed(colours.disabledContainer),
          enabled: computed(colours.neutralContainer),
        });
        assert.notEqual(tonal.disabled, tonal.enabled, 'a disabled tonal action looks disabled');
        assert.equal(pill.disabled, true, 'an empty binder has no copies to select');
        assert.ok(
          pill.radius >= pill.height / 2,
          `Select stays a pill: radius ${pill.radius}px on a ${pill.height}px height`,
        );
      },
      { colorScheme },
    );
  });
}
