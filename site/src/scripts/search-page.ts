import MiniSearch from 'minisearch';
import { installInSession } from '../lib/commands';
import { LABELS, pluralInSentence } from '../lib/glyphs';
import { excerpt, indexOptions, isCyrillic, parseQuery, search, type Match, type StoredArtifact } from '../lib/search';
import type { Artifact, Part } from '../lib/types';
import { getBundle, onBundleChange, toggleInBundle } from './bundle-store';
import { base, byId, copy, glyph, glyphRow, h, marketplace } from './dom';

interface PluginInfo {
  parts: Part[];
  summary: string;
  external: { kind: string; url: string } | null;
}

const input = byId<HTMLInputElement>('q');
const category = byId<HTMLSelectElement>('category');
const status = byId('status');
const cards = byId('cards');
const chips = [...document.querySelectorAll<HTMLButtonElement>('.chip')];
const isEmptyCatalog = byId('main').hasAttribute('data-empty');

let index: MiniSearch<Artifact> | null = null;
let all: StoredArtifact[] = [];
let plugins: Record<string, PluginInfo> = {};
let failed = false;
let type = '';

function readUrl() {
  const params = new URLSearchParams(location.search);
  input.value = params.get('q') ?? '';
  const wantedType = params.get('type') ?? '';
  type = chips.some((c) => c.dataset.type === wantedType) ? wantedType : '';
  category.value = params.get('category') ?? '';
  if (category.selectedIndex < 0) category.value = '';
}

function writeUrl() {
  const params = new URLSearchParams();
  if (input.value.trim()) params.set('q', input.value);
  if (type) params.set('type', type);
  if (category.value) params.set('category', category.value);
  const query = params.toString();
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
}

async function load() {
  failed = false;
  status.textContent = isEmptyCatalog ? '' : 'Loading…';
  try {
    const response = await fetch(`${base}search-index.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    index = MiniSearch.loadJS<Artifact>(data.index, indexOptions);
    all = (data.ids as string[]).map((id) => ({ id, ...index?.getStoredFields(id) }) as StoredArtifact);
    plugins = data.plugins;
  } catch {
    failed = true;
  }
  render();
}

function render() {
  const query = input.value;
  for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.type === type));

  const { wanted, isBlank } = parseQuery(query);
  let notice = '';
  let matches: Match[] = [];
  if (failed) notice = 'failed';
  else if (!index) return;
  else if (isEmptyCatalog) notice = 'empty';
  else if (isCyrillic(query)) notice = 'cyrillic';
  else {
    matches = search(index, all, query, { type, category: category.value });
    if (!matches.length) notice = 'none';
  }

  document.querySelectorAll<HTMLElement>('[data-notice]').forEach((n) => { n.hidden = n.dataset.notice !== notice; });
  cards.replaceChildren(...matches.map(card));
  cards.hidden = !matches.length;
  byId('legend').hidden = !matches.length;
  updateBundleButtons();

  const count = matches.length;
  const noun = isBlank && !type ? 'plugin' : 'result';
  if (notice && notice !== 'none') status.textContent = '';
  else {
    const first = wanted && !type && matches[0]?.item.type === wanted ? `, ${pluralInSentence(wanted)} first` : '';
    status.textContent = `${count} ${noun}${count === 1 ? '' : 's'}${first}`;
  }
}

function card({ item, terms }: Match): HTMLElement {
  const isPlugin = item.type === 'plugin';
  const info = plugins[item.plugin];
  const href = `${base}plugins/${item.plugin}/${item.anchor ? `#${item.anchor}` : ''}`;
  const quote = excerpt(item.body, terms);

  return h('li', { class: 'card' },
    h('div', { class: 'card-type' },
      glyph(item.type, item.runs, 14), LABELS[item.type],
      item.version && h('span', { class: 'version' }, item.version)),
    h('div', {},
      h('h2', {}, h('a', { href }, item.name)),
      item.description && h('p', { class: 'about' }, item.description)),
    quote.length > 0 && h('p', { class: 'excerpt' }, ...quote.map((q) => (q.match ? h('mark', {}, q.text) : q.text))),
    isPlugin && info && !info.external && info.parts.length > 0 && h('div', { class: 'card-note stack', style: 'gap: 8px' },
      glyphRow(info.parts, 20), info.summary),
    isPlugin && info?.external && h('p', { class: 'card-note' },
      'External source: contents not indexed. ',
      info.external.url && h('a', { href: info.external.url }, 'View the source')),
    !isPlugin && h('p', { class: 'card-note' },
      'Installs with ', h('a', { href: `${base}plugins/${item.plugin}/` }, item.plugin)),
    actions(item.plugin));
}

function actions(plugin: string): HTMLElement {
  const install = h('button', { type: 'button', class: 'btn', 'aria-label': `Copy install command for ${plugin}` }, 'Copy install command');
  install.addEventListener('click', () => void copy(install, installInSession(plugin, marketplace)));
  const bundle = h('button', { type: 'button', class: 'btn', 'data-bundle': plugin });
  bundle.addEventListener('click', () => toggleInBundle(plugin));
  return h('div', { class: 'card-actions' }, install, bundle);
}

function updateBundleButtons() {
  const names = getBundle();
  cards.querySelectorAll<HTMLButtonElement>('[data-bundle]').forEach((button) => {
    const name = button.dataset.bundle ?? '';
    const isIn = names.includes(name);
    button.textContent = isIn ? 'In bundle' : 'Add to bundle';
    // The label changes with the state, so the name describes the action instead of using aria-pressed alone.
    button.setAttribute('aria-label', isIn ? `In bundle: remove ${name}` : `Add to bundle: ${name}`);
    button.classList.toggle('solid', isIn);
  });
}

function update() {
  writeUrl();
  render();
}

input.addEventListener('input', update);
category.addEventListener('change', update);
for (const chip of chips) {
  chip.addEventListener('click', () => {
    type = chip.dataset.type ?? '';
    update();
  });
}
byId('retry').addEventListener('click', () => void load());
byId('clear').addEventListener('click', () => {
  type = '';
  category.value = '';
  update();
  input.focus();
});
byId('try-english').addEventListener('click', () => {
  input.value = 'code review';
  update();
  input.focus();
});

readUrl();
onBundleChange(updateBundleButtons);
void load();
