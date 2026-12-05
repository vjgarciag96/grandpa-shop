import type { Aim } from './aim';
import type { Copy, SlotAddress } from './binder';
import type { Frame } from './cardFrame';
import type { MonsterStats, Price } from './catalogue';
import type { NameProblem } from './shelf';

export function catalogueHeading(
  aim: Aim | null,
  replacing: Copy | null,
): { title: string; hint?: string } {
  if (aim?.kind === 'holding') {
    return { title: `Holding ${aim.printing.setCode}`, hint: 'Choose an empty slot' };
  }
  if (aim?.kind === 'target') {
    return replacing
      ? { title: `Replacing ${replacing.card.name}`, hint: slotName(aim.address) }
      : { title: `Adding to ${slotNameInSentence(aim.address)}` };
  }
  return {
    title: text.catalogue.addCards,
    hint: 'Pick up a printing, then choose an empty slot',
  };
}

function countOf(count: number, noun: string, plural = `${noun}s`): string {
  return `${count} ${count === 1 ? noun : plural}`;
}

const printingCount = (count: number) => countOf(count, 'printing');

/** "TLM-EN001 · Common": a printing's set code and rarity. */
const printingDetail = (setCode: string, rarity: string) => `${setCode} · ${rarity}`;

const copies = (count: number) => countOf(count, 'copy', 'copies');

/** How a slot is named to the person using the binder, such as "Page 1, slot 3". */
export function slotName({ page, position }: SlotAddress): string {
  return `Page ${page}, slot ${position + 1}`;
}

/** A slot's name inside a sentence, such as "page 1, slot 3". */
function slotNameInSentence(address: SlotAddress): string {
  return `page ${address.page}, slot ${address.position + 1}`;
}

export function pagesLabel(left: number | null, right: number | null): string {
  return left && right ? `Pages ${left}–${right}` : `Page ${left ?? right}`;
}

// The guide date parses as UTC midnight, so a viewer west of Greenwich would otherwise see the day before.
const guideDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** 40.06 € · Cardmarket, 23 Nov 2026: the euros keep their sign on the same line. */
export function priceLine({ cents, guideDate }: Price): string {
  const euros = (cents / 100).toFixed(2);
  const day = guideDateFormat.format(new Date(guideDate));
  return `${euros}\u00a0€ · Cardmarket, ${day}`;
}

export function statsLine(monster: MonsterStats): string {
  const rating =
    monster.rank !== undefined
      ? `Rank ${monster.rank}`
      : monster.linkRating !== undefined
        ? `Link ${monster.linkRating}`
        : `Level ${monster.level}`;
  const attack = `ATK ${monster.atk ?? '?'}`;
  const defense = monster.def !== undefined ? ` / DEF ${monster.def}` : '';
  return `${monster.attribute} · ${monster.race} · ${rating} · ${attack}${defense}`;
}

export function pocketLabel(address: SlotAddress, copy: Copy | null): string {
  const label = slotName(address);
  return copy ? `${label}: ${copy.card.name}` : `${label}, empty`;
}

export function placedPrinting(setCode: string, to: SlotAddress, replaced?: string): string {
  const placed = `Placed ${setCode} in ${slotNameInSentence(to)}`;
  return replaced !== undefined ? `${placed}, replacing ${replaced}.` : `${placed}.`;
}

/** "Placed 11 printings from page 1, slot 1 to page 2, slot 2." One slot falls back to placedPrinting. */
export function placedRun(firstSetCode: string, filled: readonly SlotAddress[]): string {
  const [from] = filled;
  const to = filled[filled.length - 1];
  if (filled.length === 1) return placedPrinting(firstSetCode, from);
  return `Placed ${countOf(filled.length, 'printing')} from ${slotNameInSentence(from)} to ${slotNameInSentence(to)}.`;
}

/** "Only 4 empty slots from page 1, slot 1 to the end of the binder; 11 printings are listed." */
export function refusedRun(emptySlots: number, from: SlotAddress, listed: number): string {
  const room = emptySlots === 0 ? 'No empty slots' : `Only ${countOf(emptySlots, 'empty slot')}`;
  const verb = listed === 1 ? 'is' : 'are';
  return `${room} from ${slotNameInSentence(from)} to the end of the binder; ${countOf(listed, 'printing')} ${verb} listed.`;
}

export function movedPrinting(
  setCode: string,
  to: SlotAddress,
  from: SlotAddress,
  displaced?: string,
): string {
  const moved = `${setCode} to ${slotNameInSentence(to)}`;
  return displaced !== undefined
    ? `Swapped ${moved} and ${displaced} to ${slotNameInSentence(from)}.`
    : `Moved ${moved}.`;
}

export function removedPrinting(setCode: string, from: SlotAddress): string {
  return `Removed ${setCode} from ${slotNameInSentence(from)}.`;
}

/** "Undid: Placed TLM-EN001 in page 1, slot 1." */
export function undid(message: string): string {
  return `Undid: ${message}`;
}

/** "Changed TLM-EN001 in page 1, slot 1 to Lightly Played." */
export function changedCondition(setCode: string, address: SlotAddress, condition: string): string {
  return `Changed ${setCode} in ${slotNameInSentence(address)} to ${condition}.`;
}

/** "Cleared 11 copies from the binder." */
export function clearedBinder(count: number): string {
  return `Cleared ${copies(count)} from the binder.`;
}

/** "Cleared 9 copies from page 1." */
export function clearedPage(count: number, page: number): string {
  return `Cleared ${copies(count)} from page ${page}.`;
}

/** "Cleared 3 copies." */
export function clearedCopies(count: number): string {
  return `Cleared ${copies(count)}.`;
}

/** What a sort that would move no copy says instead of "Sorted 12 copies.". */
export const alreadySorted = 'The selected copies are already in this order.';

/** "Sorted 12 copies." */
export function sortedCopies(count: number): string {
  return `Sorted ${copies(count)}.`;
}

/** "Moved 2 empty pages to the back. Pages with copies are now 1–38." */
export function movedEmptyPages(moved: number, filled: number): string {
  const now =
    filled === 1 ? 'The page with copies is now page 1.' : `Pages with copies are now 1–${filled}.`;
  return `Moved ${countOf(moved, 'empty page')} to the back. ${now}`;
}

/** "Moved 79 copies up to close the gaps. Copies now fill page 1, slot 1 to page 10, slot 2." */
export function compactedBinder(moved: number, count: number, last: SlotAddress): string {
  const now =
    count === 1
      ? 'The copy is now in page 1, slot 1.'
      : `Copies now fill page 1, slot 1 to ${slotNameInSentence(last)}.`;
  return `Moved ${copies(moved)} up to close the gaps. ${now}`;
}

/** How each frame is shown: the one place a frame's name is written. */
const frameNames = {
  Normal: 'Normal',
  Effect: 'Effect',
  Ritual: 'Ritual',
  Fusion: 'Fusion',
  Synchro: 'Synchro',
  Xyz: 'Xyz',
  Pendulum: 'Pendulum',
  Link: 'Link',
  Spell: 'Spell',
  Trap: 'Trap',
} satisfies Record<Frame, string>;

// The viewer's own locale and time zone, unlike the guide date.
const builtAtFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const text = {
  app: {
    title: 'Grandpa Shop',
  },
  binder: {
    turns: 'Turn the binder',
    previousSpread: 'Previous spread',
    nextSpread: 'Next spread',
    undo: 'Undo',
    filledPocket: (address: SlotAddress) => `${slotName(address)} is filled.`,
    page: (page: number) => `Page ${page}`,
  },
  shelf: {
    title: 'Binder shelf',
    count: (binders: number) => countOf(binders, 'binder'),
    storage: 'Cards you place are kept in this browser for now.',
    back: 'Back to shelf',
    newBinder: 'New binder',
    lastOpened: 'Last opened',
    defaultName: 'Binder 1',
    name: 'Binder name',
    create: 'Create binder',
    /** Why a binder's name was refused, for every way a name can be refused. */
    nameProblem: {
      'blank-name': 'Enter a binder name.',
      'duplicate-name': 'A binder already uses this name.',
    } satisfies Record<NameProblem, string>,
  },
  binderSettings: {
    title: 'Binder settings',
    save: 'Save binder',
    grid: 'Pockets per page',
    gridOption: (grid: number) => `${grid} × ${grid}`,
    pages: 'Pages',
    pageRange: (min: number, max: number) =>
      `${min}–${max} pages. Each page is one side of a sheet.`,
    invalidCapacity: 'Choose a pocket grid and enter a whole number of pages in the shown range.',
    blockedResize: (address: SlotAddress) =>
      `${slotName(address)} is occupied. Move or remove that copy before reducing capacity.`,
  },
  clear: {
    binder: 'Clear binder',
    binderTitle: (name: string) => `Clear ${name}?`,
    leave: (count: number) => `${copies(count)} ${count === 1 ? 'leaves' : 'leave'} the binder.`,
    copiesTitle: (count: number) => `Clear ${copies(count)}?`,
    pageTitle: (page: number) => `Clear page ${page}?`,
    confirm: (count: number) => `Clear ${copies(count)}`,
  },
  confirmation: {
    cancel: 'Cancel',
  },
  duplicate: {
    action: 'Duplicate binder',
    title: (name: string) => `Duplicate ${name}`,
    confirm: 'Duplicate binder',
  },
  emptyPages: {
    action: 'Move empty pages to the back',
    title: (moved: number) => `Move ${countOf(moved, 'empty page')} to the back?`,
    body: (filled: number) =>
      filled === 1
        ? 'The page with copies becomes page 1.'
        : `The ${filled} pages with copies become pages 1–${filled}, in the same order.`,
    confirm: (moved: number) => `Move ${countOf(moved, 'page')}`,
  },
  compact: {
    action: 'Compact binder',
    title: (moved: number) => `Move ${copies(moved)} up to close the gaps?`,
    body: (count: number, last: SlotAddress) =>
      count === 1
        ? 'The copy moves to page 1, slot 1.'
        : `The ${count} copies fill page 1, slot 1 to ${slotNameInSentence(last)}, in the same order.`,
    confirm: (moved: number) => `Move ${copies(moved)}`,
  },
  selection: {
    start: 'Select',
    bar: 'Selecting copies',
    selected: (count: number) => `${count} selected`,
    all: 'Select all copies',
    /** What the Select all button shows, short like the page buttons. */
    allShown: 'All',
    page: (page: number) => `Select page ${page}`,
    /** What a Select page button shows, short so the bar fits the head beside the spread turns. */
    pageShown: (page: number) => `Page ${page}`,
    clear: 'Clear selected',
    clearShown: 'Clear',
    done: 'Done',
  },
  sort: {
    /** The Sort button's name and the title of the dialog it opens. */
    action: 'Sort selected copies',
    /** What the Sort button shows, short like the page buttons. */
    shown: 'Sort',
    hint: 'Copies are sorted by frame in this order. Copies of the same frame keep their order.',
    order: 'Frame order',
    frames: frameNames,
    moveUp: (frame: Frame) => `Move ${frameNames[frame]} up`,
    moveDown: (frame: Frame) => `Move ${frameNames[frame]} down`,
    /** "Spell is now 3 of 10." */
    moved: (frame: Frame, position: number, total: number) =>
      `${frameNames[frame]} is now ${position} of ${total}.`,
    confirm: (count: number) => `Sort ${copies(count)}`,
  },
  catalogue: {
    name: 'Catalogue',
    /** The panel's title while nothing is aimed. */
    addCards: 'Add cards',
    /** Drops a target, so the next printing chosen is held instead. */
    stopAdding: 'Stop adding',
    /** Puts a held printing back. */
    putDown: 'Put down',
    search: 'Search cards and sets',
    placeholder: 'Card, set, or set code',
    clear: 'Clear search',
    start: 'Find a card or a set in the catalogue',
    searchHint: (minimum: number) =>
      `Enter at least ${minimum} characters, such as Dark Magician, The Lost Millennium, or LOB-EN005.`,
    noMatches: (query: string) => `Nothing matches “${query}”.`,
    tryAnother: 'Try another card or set name, or check the set code.',
    catalogueFailed: 'The card catalogue did not answer.',
    cardSearchFailed: 'Card search did not answer.',
    setSearchFailed: 'Set search did not answer.',
    cataloguePending: 'Searching the catalogue…',
    cardsPending: 'Searching for cards…',
    setsPending: 'Searching for sets…',
    found: (counts: string[]) => `${counts.join(' and ')} found`,
    sets: 'Sets',
    matchingSets: 'Matching sets',
    cards: 'Cards',
    matchingCards: 'Matching cards',
    printings: 'Printings',
    openingSet: 'Opening the set…',
    setFailed: 'The set did not load.',
    retry: 'Try again',
    backToResults: 'Back to results',
    setCount: (count: number) => countOf(count, 'set'),
    cardCount: (count: number) => countOf(count, 'card'),
    /** "TLM · 85 printings", under a set's name. */
    setDetail: (prefix: string, printings: number) => `${prefix} · ${printingCount(printings)}`,
    /** "Monster · 3 printings", under a card's name. */
    cardDetail: (kind: string, printings: number) => `${kind} · ${printingCount(printings)}`,
    printingDetail,
    /** A printing row's accessible name: its title, the card's name or the set's, then its set code and rarity. */
    printingName: (title: string, setCode: string, rarity: string) =>
      `${title} ${printingDetail(setCode, rarity)}`,
    filters: 'Filters',
    rarity: 'Rarity',
    printRun: 'Print run',
    clearFilter: 'Clear',
    filteredCount: (shown: number, total: number) => `${shown} of ${countOf(total, 'printing')}`,
    placeAll: (count: number) => `Place all ${count}`,
  },
  detail: {
    printing: 'Printing',
    condition: 'Condition',
    replace: 'Replace',
    remove: 'Remove from slot',
    close: 'Close',
  },
  version: {
    title: 'App version',
    version: 'Version',
    built: 'Built',
    development: 'development',
    builtAt: (iso: string) => builtAtFormat.format(new Date(iso)),
    checking: 'Checking for a newer version…',
    latest: "You're on the latest version",
    newer: (commit: string) => `A newer version is available (${commit})`,
    unknown: "Couldn't check for a newer version",
    reload: 'Reload',
  },
};
