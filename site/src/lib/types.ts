export type ArtifactType = 'plugin' | 'skill' | 'agent' | 'command' | 'hook' | 'mod' | 'mcp';

/** One mark in a plugin's row of glyphs. `runs` marks are drawn filled. */
export interface Part {
  type: ArtifactType;
  runs: boolean;
}

/** A searchable item. This is what search-index.json stores. */
export interface Artifact {
  id: string;
  type: ArtifactType;
  name: string;
  description: string;
  /** Plain text, for search and excerpts. */
  body: string;
  plugin: string;
  version: string;
  category: string;
  tags: string[];
  sourcePath: string;
  sourceUrl: string;
  /** Page anchor on the plugin page. Empty for plugins. */
  anchor: string;
  runs: boolean;
}

export interface Hook {
  event: string;
  matcher: string;
  action: string;
  declaredIn: string;
  sourceUrl: string;
  anchor: string;
}

export interface McpServer {
  name: string;
  target: string;
  /** Names only. Values are never read into the catalog. */
  env: string[];
  headers: string[];
  sourceUrl: string;
  anchor: string;
}

export interface Mod {
  path: string;
  sourceUrl: string;
  anchor: string;
}

export interface TextComponent {
  type: 'skill' | 'agent' | 'command';
  name: string;
  description: string;
  html: string;
  text: string;
  allowedTools: string;
  shell: string[];
  runs: boolean;
  sourcePath: string;
  sourceUrl: string;
  anchor: string;
}

export interface Executable {
  name: string;
  kind: string;
  sourceUrl: string;
}

export interface Plugin {
  name: string;
  description: string;
  version: string;
  author: string;
  license: string;
  category: string;
  tags: string[];
  sourceUrl: string;
  /** Set when the plugin lives outside this repository. Its contents are never read. */
  external: { kind: string; url: string } | null;
  readmeHtml: string;
  readmeText: string;
  components: TextComponent[];
  hooks: Hook[];
  mcp: McpServer[];
  mods: Mod[];
  executables: Executable[];
  /** Output styles and themes: listed, but not searchable. */
  extras: { kind: string; name: string; sourceUrl: string }[];
  parts: Part[];
}

export interface Catalog {
  marketplace: string;
  plugins: Plugin[];
  artifacts: Artifact[];
}
