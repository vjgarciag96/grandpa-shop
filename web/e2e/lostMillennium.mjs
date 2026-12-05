/** The Lost Millennium as the server would serve it, and the steps the e2e checks take through it. */

const SET_NAME = 'The Lost Millennium';

/**
 * The Lost Millennium's mix of 85 printings in set-code order: 35 Common, 14 Rare, 7 Super Rare, 4 Ultra Rare,
 * and 25 Ultimate Rare, each printing a card of its own.
 */
const rarities = [
  ...Array(35).fill('Common'),
  ...Array(14).fill('Rare'),
  ...Array(7).fill('Super Rare'),
  ...Array(4).fill('Ultra Rare'),
  ...Array(25).fill('Ultimate Rare'),
];
const printings = rarities.map((rarity, index) => ({
  setCode: `TLM-EN${String(index + 1).padStart(3, '0')}`,
  rarity,
  passcode: 20000001 + index,
}));
/**
 * The kind and type of each card, cycling by set code from TLM-EN001 so every frame holds some: Normal, Effect, Ritual,
 * Fusion and Synchro 9 cards each, and Xyz, Pendulum, Link, Spell and Trap 8 each. TLM-EN010, 020, … 080 are Traps.
 */
const kinds = [
  ['Monster', 'Normal Tuner Monster'],
  ['Monster', 'Flip Effect Monster'],
  ['Monster', 'Ritual Monster'],
  ['Monster', 'Fusion Monster'],
  ['Monster', 'Synchro Monster'],
  ['Monster', 'XYZ Monster'],
  ['Monster', 'Pendulum Normal Monster'],
  ['Monster', 'Link Monster'],
  ['Spell', 'Spell Card'],
  ['Trap', 'Trap Card'],
];
const cards = printings.map(({ setCode, rarity, passcode }, index) => ({
  passcode,
  name: `Card ${setCode}`,
  kind: kinds[index % kinds.length][0],
  type: kinds[index % kinds.length][1],
  text: 'A card from The Lost Millennium.',
  printings: [{ setCode, setName: SET_NAME, rarity }],
}));

/** The count of printings the chosen filters leave, in the Filters group. */
export const filterCount = (panel) =>
  panel.getByRole('group', { name: 'Filters', exact: true }).getByRole('status');

export const printingRows = (panel) =>
  panel.getByRole('list', { name: 'Printings' }).getByRole('button');

/** The set code in each of `rows`' accessible names, "<title> <set code> · <rarity>". */
export const shownSetCodes = (rows) =>
  rows.evaluateAll((buttons) =>
    buttons.map((button) => /(\S+) · [^·]+$/.exec(button.getAttribute('aria-label'))?.[1]),
  );

export async function chooseSuperAndUltra(panel) {
  const rarity = panel.getByRole('group', { name: 'Rarity' });
  await rarity.getByRole('button', { name: 'Super Rare 7', exact: true }).click();
  await rarity.getByRole('button', { name: 'Ultra Rare 4', exact: true }).click();
  await filterCount(panel).filter({ hasText: '11 of 85 printings' }).waitFor();
}

export const pocketNamed = (page, number, slot, card) =>
  page.getByRole('button', { name: `Page ${number}, slot ${slot}: ${card}`, exact: true });

/** The names of the pockets on page `number`, in slot order. */
export const pocketNames = (page, number) =>
  page
    .getByRole('region', { name: `Page ${number}`, exact: true })
    .getByRole('button')
    .evaluateAll((pockets) => pockets.map((pocket) => pocket.getAttribute('aria-label')));

/** Turns to page 1, then through every spread of the 40-page binder, counting the copies on each page. */
export async function everyPage(page) {
  const previous = page.getByRole('button', { name: 'Previous spread', exact: true });
  while (await previous.isEnabled()) await previous.click();
  await page.getByRole('region', { name: 'Page 1', exact: true }).waitFor();
  const first = (await pocketNames(page, 1))[0];
  const filled = [await filledOn(page, 1)];
  for (let left = 2; left <= 40; left += 2) {
    await page.getByRole('button', { name: 'Next spread', exact: true }).click();
    await page.getByRole('region', { name: `Page ${left}`, exact: true }).waitFor();
    filled.push(await filledOn(page, left));
    if (left + 1 <= 40) filled.push(await filledOn(page, left + 1));
  }
  return { first, filled };
}

/** How many pockets on page `number` hold a Lost Millennium card. */
export const filledOn = (page, number) =>
  page
    .getByRole('region', { name: `Page ${number}`, exact: true })
    .getByRole('button', { name: /: Card TLM-EN\d+$/ })
    .count();

export const sum = (counts) => counts.reduce((total, count) => total + count, 0);

export async function turnToPages2And3(page) {
  await page.getByRole('button', { name: 'Next spread', exact: true }).click();
  await page.getByRole('region', { name: 'Page 3', exact: true }).waitFor();
}

export async function openLostMillennium(page) {
  await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
  return findLostMillennium(page);
}

/** Searches the open binder's catalogue for "lost" and opens The Lost Millennium. */
export async function findLostMillennium(page) {
  const panel = page.getByRole('complementary', { name: 'Catalogue' });
  await panel.getByRole('searchbox', { name: 'Search cards and sets' }).fill('lost');
  await panel.getByRole('button', { name: /The Lost Millennium/ }).click();
  await panel.getByRole('group', { name: 'Rarity' }).waitFor();
  return panel;
}

export function serveLostMillennium(route, origin) {
  const url = new URL(route.request().url());
  if (url.origin !== origin.origin) return route.abort();
  if (url.pathname === '/api/sets') {
    const sets = url.searchParams.get('q')?.toLowerCase().includes('lost')
      ? [{ name: SET_NAME, prefix: 'TLM', printings: 85 }]
      : [];
    return route.fulfill({ json: { sets } });
  }
  if (url.pathname === '/api/sets/printings') {
    return route.fulfill({ json: { name: SET_NAME, cards, printings } });
  }
  if (url.pathname === '/api/cards') return route.fulfill({ json: { cards: [] } });
  if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 404 });
  return route.continue();
}

/** Opens Binder 1 and places the 11 Super and Ultra Rares of The Lost Millennium in it, as `placeElevenRaresInOpenBinder`. */
export async function placeElevenRares(page) {
  await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
  await placeElevenRaresInOpenBinder(page);
}

/** Places the 11 Super and Ultra Rares of The Lost Millennium in the open binder from page 1, slot 1: TLM-EN050–058 on
 * page 1, slots 1–9, and TLM-EN059–060 on page 2, slots 1–2. */
export async function placeElevenRaresInOpenBinder(page) {
  const panel = await findLostMillennium(page);
  await chooseSuperAndUltra(panel);
  await panel.getByRole('button', { name: 'Place all 11', exact: true }).click();
  await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();
}

/** Opens Binder 1 and places all 85 printings of The Lost Millennium from page 1, slot 1: TLM-EN001–081 fill pages 1–9,
 * and TLM-EN082–085 fill page 10, slots 1–4. */
export async function placeAllLostMillennium(page) {
  const panel = await openLostMillennium(page);
  await panel.getByRole('button', { name: 'Place all 85', exact: true }).click();
  await pocketNamed(page, 1, 9, 'Card TLM-EN009').waitFor();
}
