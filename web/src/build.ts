/** The build record vite.config.ts fixes into the bundle and writes to version.json: a null commit is a development build. */
export type BuildRecord = { readonly commit: string | null; readonly builtAt: string };

/**
 * The web bundle a browser is running or the site is serving. A release was built from a known commit; a development
 * build was given none. `builtAt` is an ISO 8601 time.
 */
export type Build = Release | { readonly kind: 'development'; readonly builtAt: string };

export type Release = {
  readonly kind: 'release';
  readonly commit: string;
  readonly builtAt: string;
};

/** How a running release relates to the build the site serves now. */
export type Freshness =
  | { readonly kind: 'latest' }
  | { readonly kind: 'newer'; readonly commit: string }
  | { readonly kind: 'unknown' };

/** What the version dialog says about freshness: `checking` until the site answers, then the Freshness. */
export type VersionCheck = { readonly kind: 'checking' } | Freshness;

/** What asking the site for its current build gave: a body still to be judged, or no answer. */
export type ServedAnswer =
  { readonly kind: 'answered'; readonly body: unknown } | { readonly kind: 'failed' };

/** The check the version dialog starts with. A development build has none: it never asks the site. */
export function firstCheck(running: Build): VersionCheck | null {
  return running.kind === 'release' ? { kind: 'checking' } : null;
}

/**
 * Asks the site with `ask` and settles a release's check from the answer. A development build never asks, so it
 * settles nothing.
 */
export function settleCheck(
  running: Build,
  ask: () => Promise<ServedAnswer>,
): Promise<Freshness> | null {
  if (running.kind !== 'release') return null;
  return ask().then((answer) => freshness(running, answer));
}

/** Compares commits only. `unknown` for a failed or malformed answer. */
export function freshness(running: Release, answer: ServedAnswer): Freshness {
  if (answer.kind === 'failed') return { kind: 'unknown' };
  const commit = servedCommit(answer.body);
  if (commit === null) return { kind: 'unknown' };
  return commit === running.commit ? { kind: 'latest' } : { kind: 'newer', commit };
}

function servedCommit(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('commit' in body)) return null;
  const { commit } = body;
  return typeof commit === 'string' && commit !== '' ? commit : null;
}

/** The build record fixed into the bundle, read as a Build: a null or empty commit is development. */
export function buildOf({ commit, builtAt }: BuildRecord): Build {
  return commit ? { kind: 'release', commit, builtAt } : { kind: 'development', builtAt };
}

/** The first 7 characters of a commit. */
export function shortCommit(commit: string): string {
  return commit.slice(0, 7);
}
