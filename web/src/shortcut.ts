/** The keys a shortcut press is read from. */
export type ShortcutPress = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'
>;

/** Ctrl or Cmd with `letter`, without Shift or Alt, whether or not Caps Lock is on. */
export function isShortcut(event: ShortcutPress, letter: string): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    event.key.toLowerCase() === letter
  );
}
