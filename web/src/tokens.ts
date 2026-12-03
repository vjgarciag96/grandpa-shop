// Named imports, so the build leaves the palette and contrast pairs, which only styles and tests read, out of the bundle.
import { layout, motion, space } from '../../design/tokens.json';
import type { PocketGrid } from './binder';

/** The viewport width below which a spread's pages stack. CSS media queries cannot read a custom property. */
export const STACK_BELOW_PX = layout.stackBelowPx;

/** Leave room for each pocket's minimum target width before putting the catalogue beside it. */
export function panelBesideFrom(grid: PocketGrid): number {
  const pageWidth =
    grid * layout.minTargetPx + (grid - 1) * layout.pocketGapPx + 2 * layout.pagePaddingPx;
  // The desk has up to three spacing units of padding on each side and three between the columns.
  const deskSpacing = 9 * space.slot;
  const deskWidth =
    deskSpacing + layout.panelWidthPx + 2 * layout.boardPaddingPx + layout.spinePx + 2 * pageWidth;
  return Math.max(layout.panelBesideFromPx, deskWidth);
}

/** How long a page-turn plays. Timers need it as a number, not as a custom property. */
export const PAGE_FLIP_MS = motion.pageFlipMs;

/** How far a horizontal swipe on the spread travels before it turns the binder. */
export const SWIPE_THRESHOLD_PX = motion.swipeThresholdPx;

/** The least share of the dragged card's area a pocket must cover, where you can see it, to be a drop target. */
export const DROP_MIN_COVER_SHARE = layout.dropMinCoverShare;

/** How far a press on a printing moves before it becomes a drag rather than a tap. */
export const DRAG_START_PX = motion.dragStartPx;

/** How far in from each side of the binder's board a held card's pointer turns the spread. */
export const TURN_EDGE_PX = layout.turnEdgePx;

/** How long a held card's pointer stays at a turn edge before the spread turns. */
export const DRAG_TURN_DWELL_MS = motion.dragTurnDwellMs;
