import { browserStorage } from './browserStorage';
import { FRAMES, type Frame } from './cardFrame';

// A preference of this browser for every binder, kept apart from the shelf, which holds the collection.
const FRAME_ORDER_KEY = 'grandpa-shop.frame-order.v1';

/** The saved frame order, or the default when none is saved or storage refuses. */
export function loadFrameOrder(): readonly Frame[] {
  try {
    return frameOrderFrom(JSON.parse(browserStorage()?.getItem(FRAME_ORDER_KEY) ?? 'null'));
  } catch {
    return FRAMES;
  }
}

/** Keeps `order` for every binder; a refused or full storage is ignored. */
export function saveFrameOrder(order: readonly Frame[]): void {
  try {
    browserStorage()?.setItem(FRAME_ORDER_KEY, JSON.stringify(order));
  } catch {
    // The sort still happens; the order is only forgotten on the next reload.
  }
}

/**
 * A full frame order from a saved value: known frames in their saved order, unknown and repeated ones dropped, missing
 * ones added in default order; the default for anything that is not an array.
 */
export function frameOrderFrom(value: unknown): readonly Frame[] {
  if (!Array.isArray(value)) return FRAMES;
  const saved = new Set(value.filter(isFrame));
  return [...saved, ...FRAMES.filter((frame) => !saved.has(frame))];
}

function isFrame(value: unknown): value is Frame {
  return FRAMES.some((frame) => frame === value);
}
