/** This browser's local storage, or undefined when the browser blocks site data: reading it then throws. */
export function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
