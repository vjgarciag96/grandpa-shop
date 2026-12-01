import tokens from '../../design/tokens.json';
import type { PocketGrid } from './binder';

/** The viewport width below which a spread's pages stack. CSS media queries cannot read a custom property. */
export const STACK_BELOW_PX = tokens.layout.stackBelowPx;

/** Leave room for each pocket's minimum target width before putting the catalogue beside it. */
export function panelBesideFrom(grid: PocketGrid): number {
  const layout = tokens.layout;
  const pageWidth =
    grid * layout.minTargetPx + (grid - 1) * layout.pocketGapPx + 2 * layout.pagePaddingPx;
  // The desk has up to three spacing units of padding on each side and three between the columns.
  const deskSpacing = 9 * tokens.space.slot;
  const deskWidth =
    deskSpacing + layout.panelWidthPx + 2 * layout.boardPaddingPx + layout.spinePx + 2 * pageWidth;
  return Math.max(layout.panelBesideFromPx, deskWidth);
}

/** How long a page-turn plays. Timers need it as a number, not as a custom property. */
export const PAGE_FLIP_MS = tokens.motion.pageFlipMs;

/** How far a horizontal swipe on the spread travels before it turns the binder. */
export const SWIPE_THRESHOLD_PX = tokens.motion.swipeThresholdPx;

/** The least share of the dragged card's area a pocket must cover, where you can see it, to be a drop target. */
export const DROP_MIN_COVER_SHARE = tokens.layout.dropMinCoverShare;

/** How far a press on a printing moves before it becomes a drag rather than a tap. */
export const DRAG_START_PX = tokens.motion.dragStartPx;
