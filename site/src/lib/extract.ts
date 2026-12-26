import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, posix, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { REPO_URL } from '../config';
import { isKebabCase } from './commands';
import { htmlToText, renderMarkdown } from './markdown';
import type { Artifact, Catalog, Hook, McpServer, Mod, Part, Plugin, TextComponent } from './types';

type Json = Record<string, unknown>;

/** Component keys the site can't read yet. Skipping one silently would leave the panel incomplete. */
const UNSUPPORTED_IN_MANIFEST = [
  'commands', 'agents', 'skills', 'lspServers', 'outputStyles', 'workflows', 'themes', 'monitors',
  'experimental.themes', 'experimental.monitors',
];
const UNSUPPORTED_IN_ENTRY = [...UNSUPPORTED_IN_MANIFEST, 'hooks', 'mcpServers'];

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
const list = (v: unknown) => (Array.isArray(v) ? v.map(text).filter(Boolean) : []);
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const authorName = (v: unknown) => text(isObject(v) ? v.name : v);

function readJson(file: string, label: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${label}: ${(error as Error).message}`);
  }
}

/** Every file under `dir`, as sorted POSIX paths relative to it. */
function walk(dir: string, label: string, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((entry) => {
      const path = posix.join(prefix, entry.name);
      // A link could pull a file from outside the plugin into a public page.
      if (entry.isSymbolicLink()) throw new Error(`${label}: symbolic links are not supported: ${path}`);
      if (entry.isDirectory()) {
        return entry.name === 'node_modules' || entry.name === '.git' ? [] : walk(join(dir, entry.name), label, path);
      }
      return entry.name === '.DS_Store' ? [] : [path];
    });
}

function splitFrontmatter(source: string, label: string): { data: Json; body: string } {
  const match = /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n?---[ \t]*(?:\r?\n|$)/.exec(source);
  if (!match) return { data: {}, body: source };
  let data: unknown;
  try {
    data = parseYaml(match[1] ?? '');
  } catch (error) {
    throw new Error(`${label}: invalid frontmatter: ${(error as Error).message}`);
  }
  return { data: isObject(data) ? data : {}, body: source.slice(match[0].length) };
}

const firstLine = (body: string) =>
  body.split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).find(Boolean) ?? '';

/** Commands that run while a skill or command loads: !`cmd` and ```! blocks. */
function embeddedShell(body: string): string[] {
  const found: string[] = [];
  const rest = body.replace(/^[ \t]*```![^\n]*\n([\s\S]*?)^[ \t]*```/gm, (_, block: string) => {
    found.push(block.trim());
    return '';
  });
  for (const match of rest.matchAll(/!`([^`\n]+)`/g)) found.push((match[1] ?? '').trim());
  return found.filter(Boolean);
}

function hookAction(hook: Json): string {
  const type = text(hook.type);
  switch (type) {
    case 'command': return [text(hook.command), ...list(hook.args)].join(' ');
    case 'http': return `POST ${maskUrl(text(hook.url))}`;
    case 'mcp_tool': return `MCP tool: ${text(hook.server)} / ${text(hook.tool)}`;
    case 'prompt': return `Prompt: ${text(hook.prompt)}`;
    case 'agent': return `Agent: ${text(hook.prompt)}`;
    default: return `Unknown action: ${type || 'no type'}`;
  }
}

/** A URL can carry a secret in its credentials or query. Keep the names and hide the values. */
const maskUrl = (url: string) =>
  url.replace(/^([a-z][a-z0-9+.-]*:\/\/)[^/@\s]+@/i, '$1').replace(/([?&][^=&#\s]+)=[^&#\s]*/g, '$1=…');

function externalSource(source: Json): { kind: string; url: string } {
  const kind = text(source.source) || 'unknown';
  const web = (url: string) => (/^https:\/\//.test(url) ? maskUrl(url).replace(/\.git$/, '') : '');
  switch (kind) {
    case 'github': return { kind: 'GitHub', url: /^[\w.-]+\/[\w.-]+$/.test(text(source.repo)) ? `https://github.com/${text(source.repo)}` : '' };
    case 'npm': {
      const name = text(source.package);
      const isPublic = !source.registry && /^(@[\w.-]+\/)?[\w.-]+$/.test(name);
      return { kind: 'npm', url: isPublic ? `https://www.npmjs.com/package/${name}` : '' };
    }
    case 'url':
    case 'git-subdir': return { kind: 'Git repository', url: web(text(source.url)) };
    case 'archive': return { kind: 'Archive', url: web(text(source.url)) };
    default: return { kind, url: '' };
  }
}

function currentCommit(root: string): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'main';
  }
}

export function extractCatalog(rootPath: string, commit = currentCommit(rootPath)): Catalog {
  const root = resolve(rootPath);
  const sourceUrl = (path: string, kind: 'blob' | 'tree' = 'blob') =>
    `${REPO_URL}/${kind}/${commit}/${path.split('/').map(encodeURIComponent).join('/')}`;
  const linkResolver = (file: string) => (href: string) => {
    const [path = '', hash] = href.split('#');
    const target = path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(file), path);
    // Links that climb out of the repository have nowhere to go.
    if (target.startsWith('..')) return REPO_URL;
    return `${REPO_URL}/blob/${commit}/${encodeURI(target)}${hash ? `#${hash}` : ''}`;
  };

  const manifest = readJson(join(root, '.claude-plugin/marketplace.json'), 'marketplace.json');
  if (!isObject(manifest) || !Array.isArray(manifest.plugins)) throw new Error('marketplace.json: "plugins" must be an array');
  const marketplace = text(manifest.name);
  if (!isKebabCase(marketplace)) throw new Error('marketplace.json: "name" must be kebab-case');

  const plugins = manifest.plugins.map((entry) => readPlugin(entry));
  const seen = new Set<string>();
  for (const { name } of plugins) {
    if (seen.has(name)) throw new Error(`${name}: listed twice in marketplace.json`);
    seen.add(name);
  }
  return { marketplace, plugins, artifacts: plugins.flatMap(pluginArtifacts) };

  function readPlugin(entry: unknown): Plugin {
    if (!isObject(entry)) throw new Error('marketplace.json: every plugin entry must be an object');
    const name = text(entry.name);
    if (!isKebabCase(name)) throw new Error(`marketplace.json: plugin name must be kebab-case: ${JSON.stringify(entry.name)}`);
    rejectUnsupported(entry, UNSUPPORTED_IN_ENTRY, `${name}: marketplace.json`);

    const base: Plugin = {
      name,
      description: text(entry.description),
      version: text(entry.version),
      author: authorName(entry.author),
      license: text(entry.license),
      category: text(entry.category),
      tags: [...list(entry.tags), ...list(entry.keywords)],
      sourceUrl: '',
      external: null,
      readmeHtml: '',
      readmeText: '',
      components: [],
      hooks: [],
      mcp: [],
      mods: [],
      executables: [],
      extras: [],
      parts: [],
    };
    if (isObject(entry.source)) {
      const external = externalSource(entry.source);
      return { ...base, external, sourceUrl: external.url };
    }
    const source = text(entry.source);
    if (!source.startsWith('./') || source.split('/').includes('..') || posix.normalize(source) === './') {
      throw new Error(`${name}: unsupported "source": ${JSON.stringify(entry.source)}`);
    }
    return readLocalPlugin(base, posix.normalize(source).replace(/\/$/, ''));
  }

  function rejectUnsupported(data: Json, keys: string[], label: string) {
    for (const key of keys) {
      const value = key.split('.').reduce<unknown>((v, k) => (isObject(v) ? v[k] : undefined), data);
      if (value !== undefined) throw new Error(`${label}: the site doesn't support the "${key}" field yet`);
    }
  }

  function readLocalPlugin(plugin: Plugin, dir: string): Plugin {
    const { name } = plugin;
    const absolute = join(root, dir);
    if (!existsSync(absolute) || !statSync(absolute).isDirectory()) throw new Error(`${name}: source directory does not exist: ${dir}`);
    const files = walk(absolute, name);
    const has = new Set(files);
    const repoPath = (file: string) => posix.join(dir, file);
    const url = (file: string) => sourceUrl(repoPath(file));
    const read = (file: string) => readFileSync(join(absolute, file), 'utf8');
    const json = (file: string) => readJson(join(absolute, file), `${name}: ${file}`);

    const manifestFile = '.claude-plugin/plugin.json';
    const own = has.has(manifestFile) ? json(manifestFile) : {};
    if (!isObject(own)) throw new Error(`${name}: plugin.json must be an object`);
    rejectUnsupported(own, UNSUPPORTED_IN_MANIFEST, `${name}: plugin.json`);

    /** Resolves a path from a config file, and fails if it is missing or leaves the plugin. */
    const pluginFile = (path: string, from: string, field: string) => {
      const file = posix.join(from, path);
      if (!has.has(file)) throw new Error(`${name}: "${field}" points to a missing file: ${path}`);
      return file;
    };

    const hooks: Hook[] = [];
    const mods: Mod[] = [];
    const addHooks = (events: unknown, declaredIn: string, file: string) => {
      if (events === undefined) return;
      const bad = () => new Error(`${name}: can't read the "hooks" field in ${file}`);
      if (!isObject(events)) throw bad();
      for (const [event, groups] of Object.entries(events)) {
        if (!Array.isArray(groups)) throw bad();
        for (const group of groups) {
          if (!isObject(group) || !Array.isArray(group.hooks)) throw bad();
          for (const hook of group.hooks) {
            if (!isObject(hook)) throw bad();
            hooks.push({
              event,
              matcher: text(group.matcher),
              action: hookAction(hook),
              declaredIn,
              sourceUrl: url(file),
              anchor: `hook-${hooks.length + 1}`,
            });
          }
        }
      }
    };
    const addHookConfig = (config: unknown, declaredIn: string, file: string, from: string) => {
      if (!isObject(config)) throw new Error(`${name}: can't read the "hooks" field in ${file}`);
      addHooks(config.hooks, declaredIn, file);
      if (config.modules === undefined) return;
      if (!Array.isArray(config.modules)) throw new Error(`${name}: can't read the "modules" field in ${file}`);
      for (const module of config.modules) {
        const path = pluginFile(text(module), from, 'modules');
        if (!mods.some((m) => m.path === path)) mods.push({ path, sourceUrl: url(path), anchor: `mod-${slug(path)}` });
      }
    };
    const hookFiles = new Set<string>();
    const addHookFile = (file: string) => {
      if (hookFiles.has(file)) return;
      hookFiles.add(file);
      addHookConfig(json(file), basename(file), file, posix.dirname(file));
    };
    if (has.has('hooks/hooks.json')) addHookFile('hooks/hooks.json');
    for (const item of own.hooks === undefined ? [] : [own.hooks].flat()) {
      if (typeof item === 'string') addHookFile(pluginFile(item, '.', 'hooks'));
      // Inline hooks are the event map itself. Accept the file shape too, instead of missing a hook.
      else if (isObject(item) && ('modules' in item || isObject(item.hooks))) addHookConfig(item, 'plugin.json', manifestFile, '.');
      else addHooks(item, 'plugin.json', manifestFile);
    }

    const servers = new Map<string, McpServer>();
    const addServers = (config: unknown, file: string) => {
      const map = isObject(config) && isObject(config.mcpServers) ? config.mcpServers : config;
      if (!isObject(map)) throw new Error(`${name}: can't read the "mcpServers" field in ${file}`);
      for (const [server, value] of Object.entries(map)) {
        if (!isObject(value)) throw new Error(`${name}: can't read the MCP server "${server}" in ${file}`);
        const target = value.url === undefined
          ? [text(value.command), ...list(value.args)].join(' ')
          : maskUrl(text(value.url));
        servers.set(server, {
          name: server,
          target: target || 'Not declared',
          env: isObject(value.env) ? Object.keys(value.env) : [],
          headers: [
            ...(isObject(value.headers) ? Object.keys(value.headers) : []),
            ...(value.headersHelper === undefined ? [] : [`from ${text(value.headersHelper)}`]),
          ],
          sourceUrl: url(file),
          anchor: `mcp-${slug(server)}`,
        });
      }
    };
    if (has.has('.mcp.json')) addServers(json('.mcp.json'), '.mcp.json');
    for (const item of own.mcpServers === undefined ? [] : [own.mcpServers].flat()) {
      if (typeof item !== 'string') addServers(item, manifestFile);
      else if (/\.(mcpb|dxt)$/.test(item)) {
        const bundle = basename(item);
        servers.set(bundle, { name: bundle, target: maskUrl(item), env: [], headers: [], sourceUrl: url(manifestFile), anchor: `mcp-${slug(bundle)}` });
      } else {
        const file = pluginFile(item, '.', 'mcpServers');
        addServers(json(file), file);
      }
    }

    const components: TextComponent[] = [];
    const addComponent = (type: TextComponent['type'], file: string, fallback: string, prefix = '') => {
      const { data, body } = splitFrontmatter(read(file), `${name}: ${file}`);
      const ownName = prefix + (text(data.name) || fallback);
      const isAgent = type === 'agent';
      const tools = data['allowed-tools'];
      const allowedTools = isAgent ? '' : Array.isArray(tools) ? list(tools).join(', ') : text(tools);
      const shell = isAgent ? [] : embeddedShell(body);
      const before = hooks.length;
      // Claude Code ignores hooks in a plugin agent's frontmatter.
      if (!isAgent) addHooks(data.hooks, `${ownName} ${type}`, file);
      const html = renderMarkdown(body, { resolveUrl: linkResolver(repoPath(file)), rawHtml: 'show', topHeading: 4 });
      components.push({
        type,
        name: ownName,
        description: text(data.description) || (isAgent ? '' : firstLine(body)),
        html,
        text: htmlToText(html),
        allowedTools,
        shell,
        runs: Boolean(allowedTools) || shell.length > 0 || hooks.length > before,
        sourcePath: repoPath(file),
        sourceUrl: url(file),
        anchor: `${type}-${slug(ownName)}`,
      });
    };
    const skills = files.filter((f) => /^skills\/[^/]+\/SKILL\.md$/.test(f));
    for (const file of skills) addComponent('skill', file, basename(dirname(file)));
    if (has.has('SKILL.md') && !files.some((f) => f.startsWith('skills/'))) addComponent('skill', 'SKILL.md', name);
    for (const type of ['agent', 'command'] as const) {
      for (const file of files.filter((f) => f.startsWith(`${type}s/`) && f.endsWith('.md'))) {
        const folders = posix.dirname(file).split('/').slice(1);
        addComponent(type, file, basename(file, '.md'), folders.map((f) => `${f}:`).join(''));
      }
    }

    const executables: Plugin['executables'] = [];
    for (const file of files) {
      if (/(^|\/)scripts\//.test(file)) executables.push({ name: file, kind: 'Script', sourceUrl: url(file) });
      else if (file.startsWith('bin/')) executables.push({ name: file, kind: 'Executable', sourceUrl: url(file) });
      else if (file.startsWith('workflows/')) executables.push({ name: file, kind: 'Workflow', sourceUrl: url(file) });
    }
    if (has.has('.lsp.json')) {
      const config = json('.lsp.json');
      if (!isObject(config)) throw new Error(`${name}: .lsp.json must be an object`);
      for (const [server, value] of Object.entries(config)) {
        const command = isObject(value) ? [text(value.command), ...list(value.args)].join(' ') : '';
        executables.push({ name: command || server, kind: 'LSP server', sourceUrl: url('.lsp.json') });
      }
    }
    if (has.has('monitors/monitors.json')) {
      const monitors = json('monitors/monitors.json');
      if (!Array.isArray(monitors)) throw new Error(`${name}: monitors/monitors.json must be an array`);
      for (const monitor of monitors) {
        const label = isObject(monitor) ? text(monitor.command) || text(monitor.name) : '';
        executables.push({ name: label || 'Not declared', kind: 'Monitor', sourceUrl: url('monitors/monitors.json') });
      }
    }

    const extras: Plugin['extras'] = files
      .filter((f) => /^(output-styles\/.*\.md|themes\/.*\.json)$/.test(f))
      .map((f) => ({
        kind: f.startsWith('themes/') ? 'Theme' : 'Output style',
        name: basename(f).replace(/\.\w+$/, ''),
        sourceUrl: url(f),
      }));

    const readme = files.find((f) => /^readme\.md$/i.test(f));
    const readmeHtml = readme
      ? renderMarkdown(read(readme).replace(/^\s*# .*\r?\n/, ''), { resolveUrl: linkResolver(repoPath(readme)), rawHtml: 'drop', topHeading: 2 })
      : '';

    return {
      ...plugin,
      description: plugin.description || text(own.description),
      version: text(own.version) || plugin.version,
      author: plugin.author || authorName(own.author),
      license: plugin.license || text(own.license),
      tags: [...new Set([...plugin.tags, ...list(own.keywords)])],
      sourceUrl: sourceUrl(dir, 'tree'),
      readmeHtml,
      readmeText: htmlToText(readmeHtml),
      components,
      hooks,
      mcp: [...servers.values()],
      mods,
      executables,
      extras,
      parts: [
        ...components.map(({ type, runs }): Part => ({ type, runs })),
        ...hooks.map((): Part => ({ type: 'hook', runs: true })),
        ...mods.map((): Part => ({ type: 'mod', runs: true })),
        ...[...servers].map((): Part => ({ type: 'mcp', runs: true })),
      ],
    };
  }

  function pluginArtifacts(plugin: Plugin): Artifact[] {
    const shared = { plugin: plugin.name, version: plugin.version, category: plugin.category, tags: plugin.tags };
    const nested = (type: Artifact['type'], name: string, item: { anchor: string; sourceUrl: string }, more: Partial<Artifact> = {}): Artifact => ({
      ...shared, id: `${plugin.name}/${item.anchor}`, type, name, description: '', body: '', runs: true,
      sourcePath: '', sourceUrl: item.sourceUrl, anchor: item.anchor, ...more,
    });
    return [
      {
        ...shared, id: plugin.name, type: 'plugin', name: plugin.name, description: plugin.description,
        body: plugin.readmeText, sourcePath: '', sourceUrl: plugin.sourceUrl, anchor: '', runs: false,
      },
      ...plugin.components.map((c) =>
        nested(c.type, c.name, c, { description: c.description, body: c.text, runs: c.runs, sourcePath: c.sourcePath })),
      ...plugin.hooks.map((h) => nested('hook', h.matcher ? `${h.event}: ${h.matcher}` : h.event, h, { body: h.action })),
      ...plugin.mods.map((m) => nested('mod', basename(m.path).replace(/\.\w+$/, ''), m, { sourcePath: m.path })),
      ...plugin.mcp.map((s) => nested('mcp', s.name, s, { body: s.target })),
    ];
  }
}
