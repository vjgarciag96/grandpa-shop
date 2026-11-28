import { buildOf, type Build } from './build';

/** The site this page was loaded from, as the version dialog sees it. */
export interface Deployment {
  /** The build this page was loaded from. */
  readonly running: Build;
  /** The body of the site's current /version.json, fetched past the browser cache. Rejects on a network error or a non-2xx answer. */
  served(signal?: AbortSignal): Promise<unknown>;
  /** Loads the page again. */
  reload(): void;
}

export const liveDeployment: Deployment = {
  running: buildOf(__GRANDPA_SHOP_BUILD__),
  async served(signal) {
    const response = await fetch('/version.json', { cache: 'no-store', signal });
    if (!response.ok) {
      throw new Error(`The site answered ${response.status} for its version`);
    }
    return response.json();
  },
  reload() {
    location.reload();
  },
};
