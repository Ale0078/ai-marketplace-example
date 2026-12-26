import { isKebabCase } from '../lib/commands';

const KEY = 'bundle';
const EVENT = 'bundle-change';
// Used when the browser blocks storage. The selection then lasts until the page is closed.
let fallback: string[] = [];

export function getBundle(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((n): n is string => typeof n === 'string' && isKebabCase(n)) : [];
  } catch {
    return fallback;
  }
}

export function setBundle(names: string[]) {
  fallback = names;
  try {
    localStorage.setItem(KEY, JSON.stringify(names));
  } catch { /* The fallback above still holds the selection. */ }
  dispatchEvent(new Event(EVENT));
}

export function toggleInBundle(name: string) {
  const names = getBundle();
  setBundle(names.includes(name) ? names.filter((n) => n !== name) : [...names, name]);
}

/** Runs now, and again on every change in this tab or another one. */
export function onBundleChange(listener: () => void) {
  addEventListener(EVENT, listener);
  addEventListener('storage', (event) => { if (event.key === KEY || event.key === null) listener(); });
  // A page restored with the back button missed the changes made after it was left.
  addEventListener('pageshow', (event) => { if (event.persisted) listener(); });
  listener();
}
