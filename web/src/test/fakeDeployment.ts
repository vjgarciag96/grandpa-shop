import { vi } from 'vitest';
import type { Build } from '../build';
import type { Deployment } from '../deployment';

export const RUNNING_COMMIT = '0123456789abcdef0123456789abcdef01234567';
export const NEWER_COMMIT = 'fedcba9876543210fedcba9876543210fedcba98';
export const BUILT_AT = '2026-11-28T10:00:00.000Z';

export const release: Build = { kind: 'release', commit: RUNNING_COMMIT, builtAt: BUILT_AT };
export const development: Build = { kind: 'development', builtAt: BUILT_AT };

/**
 * A site running `running` (a release of RUNNING_COMMIT unless given) whose /version.json answers `served`: a body,
 * `'fails'` for no answer, or `'pending'` for an answer that never arrives. `checks` records each request for
 * /version.json and `reloads` each page reload.
 */
export function fakeDeployment({
  running = release,
  served,
}: {
  running?: Build;
  served: unknown;
}): {
  deployment: Deployment;
  checks: ReturnType<typeof vi.fn>;
  reloads: ReturnType<typeof vi.fn>;
} {
  const reloads = vi.fn();
  const checks = vi.fn(() => {
    if (served === 'fails') return Promise.reject(new Error('The site answered 500'));
    if (served === 'pending') return new Promise<never>(() => {});
    return Promise.resolve(served);
  });
  return { deployment: { running, served: checks, reload: reloads }, checks, reloads };
}
