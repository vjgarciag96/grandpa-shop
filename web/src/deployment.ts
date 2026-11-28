import { buildOf, type Build, type ServedAnswer } from './build';

/** How long the site gets to say which build it serves before the check gives up. */
const ASK_TIMEOUT_MS = 10_000;

/** The site this page was loaded from, as the version dialog sees it. */
export interface Deployment {
  /** The build this page was loaded from. */
  readonly running: Build;
  /**
   * The site's current /version.json, fetched past the browser cache. `failed` on a network error, a non-2xx answer,
   * an unreadable body, an abort through `signal`, or no answer within 10 s. Never rejects.
   */
  askServed(signal: AbortSignal): Promise<ServedAnswer>;
  /** Loads the page again. */
  reload(): void;
}

export const liveDeployment: Deployment = {
  running: buildOf(__GRANDPA_SHOP_BUILD__),
  async askServed(signal) {
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), ASK_TIMEOUT_MS);
    try {
      const response = await fetch('/version.json', {
        cache: 'no-store',
        signal: AbortSignal.any([signal, timeout.signal]),
      });
      if (!response.ok) return { kind: 'failed' };
      return { kind: 'answered', body: await response.json() };
    } catch {
      return { kind: 'failed' };
    } finally {
      clearTimeout(timer);
    }
  },
  reload() {
    location.reload();
  },
};
