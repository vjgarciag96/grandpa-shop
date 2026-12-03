import type { SlotAddress } from './binder';
import { visiblePart, type Pocket, type Rect, type Size } from './pocketGeometry';

const pocketAttribute = 'data-pocket';
const filledAttribute = 'data-filled';
const binderAttribute = 'data-binder';
const boardAttribute = 'data-board';

/** Attributes that let a drag find this pocket. */
export function pocketMarker(
  { page, position }: SlotAddress,
  filled: boolean,
): Record<string, string> {
  return {
    [pocketAttribute]: `${page}:${position}`,
    ...(filled ? { [filledAttribute]: '' } : {}),
  };
}

/** Every marked pocket you can see now, with the part of it that shows. A hidden pocket is left out. */
export function pocketsOnScreen(): Pocket[] {
  const area = visibleArea();
  return Array.from(document.querySelectorAll(`[${pocketAttribute}]`)).flatMap((element) => {
    const rect = visiblePart(element.getBoundingClientRect(), area);
    if (!rect) return [];
    const [page, position] = (element.getAttribute(pocketAttribute) ?? '').split(':').map(Number);
    return [
      {
        address: { page, position },
        filled: element.hasAttribute(filledAttribute),
        rect,
      },
    ];
  });
}

/** A pocket's whole size, hidden or not. Every pocket on a spread is one size; null when none is marked. */
export function pocketSizeOnScreen(): Size | null {
  const pocket = document.querySelector(`[${pocketAttribute}]`);
  if (!pocket) return null;
  const { width, height } = pocket.getBoundingClientRect();
  return { width, height };
}

/** Attributes that let a drag find an open page or the spine. An inside cover is not binder. */
export function binderMarker(): Record<string, string> {
  return { [binderAttribute]: '' };
}

/** The parts of the open pages and the spine you can see now. A hidden part is left out. */
export function binderOnScreen(): Rect[] {
  const area = visibleArea();
  return Array.from(document.querySelectorAll(`[${binderAttribute}]`)).flatMap(
    (element) => visiblePart(element.getBoundingClientRect(), area) ?? [],
  );
}

/** Attributes that let a drag find the binder's board, the pages and the spine with the board around them. */
export function boardMarker(): Record<string, string> {
  return { [boardAttribute]: '' };
}

/**
 * The board as laid out, as wide as it is even where the window hides a side, and only as tall as shows above the
 * bottom sheet. Null when no board is marked or none of its height shows.
 */
export function boardOnScreen(): Rect | null {
  const board = document.querySelector(`[${boardAttribute}]`);
  if (!board) return null;
  const { left, top, width, height } = board.getBoundingClientRect();
  const area = visibleArea();
  const shownTop = Math.max(top, area.top);
  const shownBottom = Math.min(top + height, area.top + area.height);
  return shownBottom > shownTop
    ? { left, top: shownTop, width, height: shownBottom - shownTop }
    : null;
}

/** The window, above the catalogue's bottom sheet when it is open. */
function visibleArea(): Rect {
  const sheet = document.querySelector('.catalogue--sheet');
  const bottom = sheet
    ? Math.min(window.innerHeight, sheet.getBoundingClientRect().top)
    : window.innerHeight;
  return { left: 0, top: 0, width: window.innerWidth, height: bottom };
}
