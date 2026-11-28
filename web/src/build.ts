/**
 * The web bundle a browser is running or the site is serving. A release was built from a known commit; a development
 * build was given none. `builtAt` is an ISO 8601 time.
 */
export type Build =
  | { readonly kind: 'release'; readonly commit: string; readonly builtAt: string }
  | { readonly kind: 'development'; readonly builtAt: string };

/** How the running build relates to the one the site serves now. */
export type Freshness =
  | { readonly kind: 'latest' }
  | { readonly kind: 'newer'; readonly commit: string }
  | { readonly kind: 'unknown' }
  | { readonly kind: 'not checked' };

/** What asking the site for its current build gave: a body still to be judged, or no answer. */
export type ServedAnswer =
  { readonly kind: 'answered'; readonly body: unknown } | { readonly kind: 'failed' };

/** Compares commits only. `not checked` for a development build, `unknown` for a failed or malformed answer. */
export function freshness(running: Build, served: ServedAnswer): Freshness {
  if (running.kind === 'development') return { kind: 'not checked' };
  if (served.kind === 'failed') return { kind: 'unknown' };
  const commit = servedCommit(served.body);
  if (commit === null) return { kind: 'unknown' };
  return commit === running.commit ? { kind: 'latest' } : { kind: 'newer', commit };
}

function servedCommit(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('commit' in body)) return null;
  const { commit } = body;
  return typeof commit === 'string' && commit !== '' ? commit : null;
}

/** The build record fixed into the bundle, read as a Build: a null or empty commit is development. */
export function buildOf({ commit, builtAt }: { commit: string | null; builtAt: string }): Build {
  return commit ? { kind: 'release', commit, builtAt } : { kind: 'development', builtAt };
}

/** The first 7 characters of a commit. */
export function shortCommit(commit: string): string {
  return commit.slice(0, 7);
}
