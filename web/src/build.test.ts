// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildOf, freshness, shortCommit, type Build } from './build';

const COMMIT = '0123456789abcdef0123456789abcdef01234567';
const OTHER_COMMIT = 'fedcba9876543210fedcba9876543210fedcba98';
const BUILT_AT = '2026-11-28T10:00:00.000Z';
const release: Build = { kind: 'release', commit: COMMIT, builtAt: BUILT_AT };
const development: Build = { kind: 'development', builtAt: BUILT_AT };

describe('freshness of the running build', () => {
  it('is latest when the site serves the running commit', () => {
    const result = freshness(release, { kind: 'answered', body: { commit: COMMIT } });

    expect(result).toEqual({ kind: 'latest' });
  });

  it('is newer, with the served commit, when the site serves another commit', () => {
    const result = freshness(release, {
      kind: 'answered',
      body: { commit: OTHER_COMMIT, builtAt: BUILT_AT },
    });

    expect(result).toEqual({ kind: 'newer', commit: OTHER_COMMIT });
  });

  it('is unknown when the site did not answer', () => {
    const result = freshness(release, { kind: 'failed' });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served body is not an object', () => {
    const result = freshness(release, { kind: 'answered', body: COMMIT });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served body is null', () => {
    const result = freshness(release, { kind: 'answered', body: null });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served body has no commit', () => {
    const result = freshness(release, { kind: 'answered', body: { builtAt: BUILT_AT } });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served commit is empty', () => {
    const result = freshness(release, { kind: 'answered', body: { commit: '' } });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served commit is not a string', () => {
    const result = freshness(release, { kind: 'answered', body: { commit: 42 } });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is not checked for a development build, whatever the site serves', () => {
    const result = freshness(development, { kind: 'answered', body: { commit: OTHER_COMMIT } });

    expect(result).toEqual({ kind: 'not checked' });
  });
});

describe('build read from the bundle record', () => {
  it('is a release when the record has a commit', () => {
    const build = buildOf({ commit: COMMIT, builtAt: BUILT_AT });

    expect(build).toEqual(release);
  });

  it('is development when the record has no commit', () => {
    const build = buildOf({ commit: null, builtAt: BUILT_AT });

    expect(build).toEqual(development);
  });

  it('is development when the record has an empty commit', () => {
    const build = buildOf({ commit: '', builtAt: BUILT_AT });

    expect(build).toEqual(development);
  });
});

describe('short commit', () => {
  it('keeps the first 7 characters', () => {
    const short = shortCommit(COMMIT);

    expect(short).toBe('0123456');
  });
});
