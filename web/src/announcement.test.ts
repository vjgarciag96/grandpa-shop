// @vitest-environment node
import { expect, it } from 'vitest';
import { announced, announcedSince, silence, silenced } from './announcement';

it('counts a message announced since as new', () => {
  const before = announced(silence, 'Placed LOB-EN005 in page 1, slot 1.');

  const since = announcedSince(before, announced(before, 'Placed LOB-EN005 in page 1, slot 1.'));

  expect(since).toBe(true);
});

it('counts an unchanged announcement as not new', () => {
  const before = announced(silence, 'Placed LOB-EN005 in page 1, slot 1.');

  const since = announcedSince(before, before);

  expect(since).toBe(false);
});

it('counts a silenced announcement as not new', () => {
  const before = announced(silence, 'Placed LOB-EN005 in page 1, slot 1.');

  const since = announcedSince(before, silenced(before));

  expect(since).toBe(false);
});
