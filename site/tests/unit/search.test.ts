import MiniSearch from 'minisearch';
import { describe, expect, it } from 'vitest';
import { extractCatalog } from '../../src/lib/extract';
import { excerpt, indexOptions, isCyrillic, parseQuery, search, stem, type StoredArtifact } from '../../src/lib/search';

const { artifacts } = extractCatalog('tests/fixtures/full', 'abc123');
const index = new MiniSearch(indexOptions);
index.addAll(artifacts);
const find = (query: string, type = '', category = '') =>
  search(index, artifacts as StoredArtifact[], query, { type, category }).map((m) => `${m.item.type}:${m.item.name}`);

describe('search', () => {
  it.each([
    ['I need a skill for code review', 'skill:review-code'],
    ['a skill for reviewing code', 'skill:review-code'],
    ['agent that reviews code', 'agent:reviewer'],
    ['code review', 'plugin:code-review'],
    ['code reveiw plugin', 'plugin:code-review'],
    ['release notes', 'plugin:release-notes'],
    ['changelog', 'plugin:release-notes'],
    ['openapi', 'plugin:api-docs'],
    ['run tests', 'plugin:test-runner'],
    ['issue tracker', 'mcp:issue-tracker'],
  ])('%s → %s', (query, first) => {
    expect(find(query)[0]).toBe(first);
  });

  it('lists all plugins when there is no query', () => {
    expect(find('')).toHaveLength(5);
    expect(find('').every((r) => r.startsWith('plugin:'))).toBe(true);
  });
  it('lists one type when only a type word is left', () => {
    expect(find('I need some agents')).toEqual(['agent:reviewer', 'agent:flaky-finder']);
  });
  it('finds nothing for an unknown word', () => expect(find('kubernetes')).toEqual([]));
  it('filters by type and category', () => {
    expect(find('review', 'agent')).toEqual(['agent:reviewer']);
    expect(find('', '', 'writing')).toEqual(['plugin:release-notes', 'plugin:hostile-readme', 'plugin:api-docs']);
  });
});

describe('query processing', () => {
  it('drops filler words and takes out the type', () => {
    expect(parseQuery('I need a skill for reviewing code')).toEqual({ words: ['reviewing', 'code'], wanted: 'skill', isBlank: false });
  });
  it('does not read object properties as types', () => {
    expect(parseQuery('constructor')).toMatchObject({ words: ['constructor'], wanted: '' });
  });
  it.each([['reviewing', 'review'], ['reviewers', 'review'], ['files', 'file'], ['running', 'run'], ['changes', 'changed']])(
    'gives %s and %s the same stem', (a, b) => expect(stem(a)).toBe(stem(b)));
  it('recognizes Cyrillic', () => {
    expect(isCyrillic('рев’ю коду')).toBe(true);
    expect(isCyrillic('code review')).toBe(false);
  });
});

describe('excerpt', () => {
  it('marks matches and keeps the words around them', () => {
    const parts = excerpt(`${'Some words before. '.repeat(20)}Then review the code. ${'After. '.repeat(40)}`, ['review']);
    expect(parts.find((p) => p.match)?.text).toBe('review');
    expect(parts[0]?.text.startsWith('…')).toBe(true);
    expect(parts.map((p) => p.text).join('').length).toBeLessThan(180);
  });
  it('is empty when the match is not in the body', () => expect(excerpt('Nothing here', ['review'])).toEqual([]));
});
