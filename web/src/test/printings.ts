import { screen, within } from '@testing-library/react';

/** The opened card or set's printing rows, in the listed order. */
export const printingRows = () =>
  within(screen.getByRole('list', { name: 'Printings' })).getAllByRole('button');

/** The set code in a printing row's accessible name, "<title> <set code> · <rarity>". */
const setCodeIn = (name: string | null) => /(\S+) · [^·]+$/.exec(name ?? '')?.[1];

/** Each listed printing's set code, read from its row's accessible name, in the listed order. */
export const shownSetCodes = () =>
  printingRows().map((row) => setCodeIn(row.getAttribute('aria-label')));
