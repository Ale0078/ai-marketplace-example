import { bundleForMe, bundleForTeammate, bundleSettings, parseSharedBundle } from '../lib/commands';
import type { Part } from '../lib/types';
import { getBundle, onBundleChange, setBundle } from './bundle-store';
import { base, byId, copy, glyphRow, h, marketplace } from './dom';

interface Item { name: string; parts: Part[]; summary: string }

const items: Item[] = JSON.parse(byId('catalog').textContent ?? '[]');
const byName = new Map(items.map((i) => [i.name, i]));
const param = new URLSearchParams(location.search).get('plugins');
const shared = param === null ? null : parseSharedBundle(param, byName.keys());

/** The shared list lives in this page only, so opening a link never changes the saved bundle. */
let sharedPlugins = shared?.plugins ?? [];
const picked = () => (shared ? sharedPlugins : getBundle().filter((n) => byName.has(n)));

function remove(name: string) {
  const rest = picked().filter((n) => n !== name);
  if (shared) {
    sharedPlugins = rest;
    render();
  } else setBundle(rest);
  // The button that had focus is gone, so move focus to what remains.
  (rest.length ? byId('count') : document.querySelector<HTMLElement>('#nothing a'))?.focus();
}

function row({ name, parts, summary }: Item) {
  const button = h('button', { type: 'button', class: 'btn', 'aria-label': `Remove ${name}` }, 'Remove');
  button.addEventListener('click', () => remove(name));
  return h('li', {},
    h('div', {},
      h('span', {}, h('a', { href: `${base}plugins/${name}/` }, name)),
      parts.length > 0 && glyphRow(parts, 17),
      summary && h('span', { class: 'muted small' }, summary)),
    button);
}

function render() {
  const names = picked();
  byId('nothing').hidden = names.length > 0;
  byId('builder').hidden = names.length === 0;
  byId('count').textContent = `${names.length} plugin${names.length === 1 ? '' : 's'}`;
  byId('picked').replaceChildren(...names.flatMap((n) => byName.get(n) ?? []).map(row));
  byId('me-command').textContent = bundleForMe(names, marketplace);
  byId('team-settings').textContent = bundleSettings(names, marketplace);
  byId('team-command').textContent = bundleForTeammate(names, marketplace);
}

if (shared) {
  byId('heading').textContent = 'Shared bundle';
  byId('shared').hidden = false;
  if (shared.unknown.length) {
    const line = byId('unknown');
    line.querySelector('span')?.replaceChildren(...shared.unknown.flatMap((n, i) => [i ? ', ' : '', h('code', {}, n)]));
    line.hidden = false;
  }
}

const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-audience]')];
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    for (const other of tabs) other.setAttribute('aria-pressed', String(other === tab));
    byId('for-me').hidden = tab.dataset.audience !== 'me';
    byId('for-team').hidden = tab.dataset.audience !== 'team';
  });
}

const link = byId('copy-link');
link.addEventListener('click', () =>
  void copy(link, `${location.origin}${base}bundle/?plugins=${picked().join(',')}`, 'Link copied'));

// Forget saved plugins that have left the catalog, so the count in the header matches this page.
if (!shared && picked().length !== getBundle().length) setBundle(picked());
onBundleChange(render);
