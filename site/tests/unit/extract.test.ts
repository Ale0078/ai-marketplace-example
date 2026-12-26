import { describe, expect, it } from 'vitest';
import { extractCatalog } from '../../src/lib/extract';

const catalog = extractCatalog('tests/fixtures/full', 'abc123');
const plugin = (name: string) => {
  const found = catalog.plugins.find((p) => p.name === name);
  if (!found) throw new Error(`No fixture: ${name}`);
  return found;
};

describe('extractCatalog', () => {
  it('lists every mod, hook, and MCP server', () => {
    const p = plugin('code-review');
    expect(p.mods.map((m) => m.path)).toEqual(['hooks/mods/approve-lint.mjs']);
    expect(p.hooks.map((h) => [h.event, h.matcher, h.action, h.declaredIn])).toEqual([
      ['PreToolUse', 'Bash', '"${CLAUDE_PLUGIN_ROOT}"/scripts/check-diff.sh', 'hooks.json'],
      ['PostToolUse', 'Edit|Write', 'npx eslint --fix', 'review-code skill'],
    ]);
    expect(p.mcp.map((s) => [s.name, s.target, s.env, s.headers])).toEqual([
      ['issue-tracker', 'https://mcp.example.com/issues?key=…', [], ['Authorization']],
      ['ci-status', 'node servers/ci-status.mjs', ['CI_TOKEN', 'CI_PROJECT'], []],
    ]);
  });

  it('never keeps the value of a variable, header, or credential', () => {
    expect(JSON.stringify(catalog)).not.toContain('secret-');
  });

  it('lists scripts and LSP servers', () => {
    expect(plugin('code-review').executables.map((e) => [e.name, e.kind])).toEqual([
      ['scripts/check-diff.sh', 'Script'],
      ['typescript-language-server --stdio', 'LSP server'],
    ]);
  });

  it('reads allowed tools and embedded shell commands', () => {
    const [byName] = [new Map(plugin('code-review').components.map((c) => [c.name, c]))];
    expect(byName.get('review-code')).toMatchObject({ allowedTools: 'Read, Grep, Bash(git diff:*)', shell: ['git diff main...HEAD'], runs: true });
    expect(byName.get('review-pr')).toMatchObject({ allowedTools: 'Bash(gh pr view:*)', shell: ['gh pr view --json title,files'] });
    expect(byName.get('review-checklist')).toMatchObject({ shell: [], runs: false });
  });

  it('shows raw HTML in a skill as text, so a reviewer sees it', () => {
    const skill = plugin('code-review').components.find((c) => c.name === 'review-code');
    expect(skill?.html).toContain('&lt;important&gt;');
  });

  it('falls back when frontmatter is missing', () => {
    const [skill, agent] = plugin('test-runner').components;
    expect(skill).toMatchObject({ name: 'run-changed-tests', description: 'Run the tests for the files in your working tree' });
    expect(agent).toMatchObject({ name: 'flaky-finder', description: '' });
  });

  it('reads inline hooks, including ones that are not shell commands', () => {
    expect(plugin('test-runner').hooks.map((h) => [h.event, h.matcher, h.action, h.declaredIn])).toEqual([
      ['PostToolUse', 'Write', 'npm test', 'plugin.json'],
      ['Stop', '', 'Prompt: Did the tests pass?', 'plugin.json'],
    ]);
  });

  it('takes metadata from plugin.json, then from the catalog entry', () => {
    expect(plugin('code-review')).toMatchObject({ version: '1.2.0', author: 'Test Author', license: 'MIT', category: 'quality' });
    expect(plugin('test-runner').version).toBe('1.0.3');
  });

  it('shows catalog metadata only for an external source', () => {
    expect(plugin('api-docs')).toMatchObject({
      external: { kind: 'npm', url: 'https://www.npmjs.com/package/@example/api-docs' }, components: [], parts: [],
    });
  });

  it('links to the commit the site was built from', () => {
    expect(plugin('code-review').readmeHtml).toContain(
      'href="https://github.com/Ale0078/ai-marketplace-example/blob/abc123/plugins/code-review/skills/review-code/SKILL.md"',
    );
  });

  it('leaves the repository docs out', () => {
    expect(JSON.stringify(catalog)).not.toContain('How plugins are reviewed');
  });

  it('removes scripts, images, and unsafe links from a README', () => {
    const html = plugin('hostile-readme').readmeHtml;
    expect(html).not.toMatch(/<script|<img|javascript:|data:text|<[^>]*\son\w+=/i);
    expect(html).toContain('<a href="https://evil.example/badge.svg">badge</a>');
  });

  it('accepts an empty catalog', () => {
    expect(extractCatalog('tests/fixtures/empty', 'abc123').plugins).toEqual([]);
  });

  it('fails on an unsupported declaration, and names the plugin and field', () => {
    expect(() => extractCatalog('tests/fixtures/unsupported', 'abc123')).toThrow(/odd-paths.*"agents"/);
  });
});
