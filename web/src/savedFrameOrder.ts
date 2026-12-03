import { FRAMES, frameOrderFrom, type Frame } from './cardFrame';

// A preference of this browser for every binder, kept apart from the shelf, which holds the collection.
const FRAME_ORDER_KEY = 'grandpa-shop.frame-order.v1';

/** The saved frame order, or the default when none is saved or storage refuses. */
export function loadFrameOrder(): readonly Frame[] {
  try {
    return frameOrderFrom(JSON.parse(storage()?.getItem(FRAME_ORDER_KEY) ?? 'null'));
  } catch {
    return FRAMES;
  }
}

/** Keeps `order` for every binder; a refused or full storage is ignored. */
export function saveFrameOrder(order: readonly Frame[]): void {
  try {
    storage()?.setItem(FRAME_ORDER_KEY, JSON.stringify(order));
  } catch {
    // The sort still happens; the order is only forgotten on the next reload.
  }
}

// Reading window.localStorage itself throws when the browser blocks site data.
function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
