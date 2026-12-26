import MiniSearch, { type Options, type SearchResult } from 'minisearch';
import type { Artifact, ArtifactType } from './types';

const FILLER = new Set(
  'i a an the need want for to of my me with in on and or that which can you please some help is it do'.split(' '),
);
const TYPE_WORDS = new Map<string, ArtifactType>(Object.entries<ArtifactType>({
  plugin: 'plugin', skill: 'skill', agent: 'agent', subagent: 'agent', command: 'command',
  hook: 'hook', mod: 'mod', mcp: 'mcp', server: 'mcp',
}));
const EXACT_NAME_BOOST = 1.5;
/** Between a plugin and a part of it, show the plugin first: that is what gets installed. */
const PLUGIN_BOOST = 1.5;

export const tokenize = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** A light stemmer. It only has to map the index and the query to the same form. */
export function stem(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && /(x|ch|sh|ss)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && /[^sui]s$/.test(w)) w = w.slice(0, -1);
  const cut = w.replace(/(ing|ed|er)$/, '');
  if (cut !== w && cut.length >= 3 && /[aeiouy]/.test(cut)) w = cut.replace(/([^aeioulsz])\1$/, '$1');
  return w.length > 3 ? w.replace(/e$/, '') : w;
}

export const indexOptions: Options<Artifact> = {
  fields: ['name', 'labels', 'description', 'body'],
  storeFields: ['type', 'name', 'description', 'body', 'plugin', 'version', 'category', 'sourceUrl', 'anchor', 'runs'],
  extractField: (item, field) =>
    field === 'labels' ? [...item.tags, item.category].join(' ') : (item[field as keyof Artifact] as string),
  tokenize,
  processTerm: stem,
};

export type StoredArtifact = Pick<
  Artifact, 'id' | 'type' | 'name' | 'description' | 'body' | 'plugin' | 'version' | 'category' | 'sourceUrl' | 'anchor' | 'runs'
>;
export interface Match {
  item: StoredArtifact;
  /** Index terms that matched, for highlighting. */
  terms: string[];
}
export interface Filters {
  type: string;
  category: string;
}

export interface ParsedQuery {
  words: string[];
  wanted: ArtifactType | '';
  isBlank: boolean;
}

export function parseQuery(query: string): ParsedQuery {
  const words: string[] = [];
  let wanted: ArtifactType | '' = '';
  for (const word of tokenize(query)) {
    if (FILLER.has(word)) continue;
    const type = TYPE_WORDS.get(word) ?? TYPE_WORDS.get(word.replace(/s$/, ''));
    if (type) wanted = type;
    else words.push(word);
  }
  return { words, wanted, isBlank: !query.trim() };
}

export const isCyrillic = (query: string) => /\p{Script=Cyrillic}/u.test(query);

export function search(index: MiniSearch<Artifact>, all: StoredArtifact[], query: string, filters: Filters): Match[] {
  const { words, wanted, isBlank } = parseQuery(query);
  const keep = (item: StoredArtifact) =>
    (!filters.type || item.type === filters.type) && (!filters.category || item.category === filters.category);

  if (!words.length) {
    // "skills" on its own lists every skill. An empty box lists plugins, or whatever the filter asks for.
    const type = wanted || (isBlank ? filters.type || 'plugin' : '');
    return all.filter((item) => item.type === type && keep(item)).map((item) => ({ item, terms: [] }));
  }
  const stems = (list: string[]) => [...new Set(list.map(stem))].sort().join(' ');
  const wordStems = stems(words);
  const rank = (r: SearchResult) =>
    r.score * (r.type === 'plugin' ? PLUGIN_BOOST : 1) * (stems(tokenize(r.name)) === wordStems ? EXACT_NAME_BOOST : 1);
  return index
    .search(words.join(' '), {
      boost: { name: 5, labels: 3, description: 3, body: 1 },
      prefix: true,
      fuzzy: (term) => (term.length >= 4 ? 1 : false),
      weights: { prefix: 0.6, fuzzy: 0.3 },
    })
    // More matched words first, then the type named in the query, then the score.
    .sort((a, b) =>
      b.queryTerms.length - a.queryTerms.length ||
      Number(b.type === wanted) - Number(a.type === wanted) ||
      rank(b) - rank(a))
    .map((r) => ({ item: r as unknown as StoredArtifact, terms: r.terms }))
    .filter(({ item }) => keep(item));
}

/** A short piece of `body` around the first match, split so that matches can be marked. */
export function excerpt(body: string, terms: string[], length = 170): { text: string; match: boolean }[] {
  if (!terms.length) return [];
  const matched = new Set(terms);
  const pieces = [...body.matchAll(/[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu)].map((m) => ({
    text: m[0], start: m.index, match: matched.has(stem(m[0].toLowerCase())),
  }));
  const first = pieces.find((p) => p.match);
  if (!first) return [];
  const from = first.start < length * 0.6 ? 0 : first.start - length * 0.3;
  const shown = pieces.filter((p) => p.start >= from && p.start + p.text.length <= from + length);
  const last = shown.at(-1);
  if (!last) return [];
  const merged: { text: string; match: boolean }[] = [];
  for (const { text, match } of shown) {
    const previous = merged.at(-1);
    if (previous && previous.match === match) previous.text += text;
    else merged.push({ text, match });
  }
  if (from > 0) merged.unshift({ text: '… ', match: false });
  if (last.start + last.text.length < body.length) merged.push({ text: ' …', match: false });
  return merged;
}
