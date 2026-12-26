# Marketplace site specification

> **Status:** draft for review. Nothing described here is built yet.

## Goal

A static site on GitHub Pages where a user can:

1. Describe a need in words and see matching plugins, skills, agents, and other artifacts as cards.
2. Check what a plugin contains and what it can run before installing it.
3. Pick several plugins and copy a ready-made setup for themselves or their team.

GitHub Pages serves only static files, so all processing happens at build time or in the browser.

**Version 1 covers** search, plugin pages, and the bundle builder. The interface and search are in English only. The site must also work while the catalog is empty.

## Architecture

- The code lives in `site/` and uses [Astro](https://astro.build) with TypeScript. Astro produces one static page per plugin and renders Markdown at build time.
- Search runs in the browser with [MiniSearch](https://github.com/lucaong/minisearch).
- The browser never calls the GitHub API or any third-party service. There are no keys and no analytics.
- The site is served from `https://ale0078.github.io/ai-marketplace-example/`, so every link must respect the `/ai-marketplace-example/` base path.

```text
marketplace.json + plugins/ + docs/
  → extractor
  → catalog.json (data) + search-index.json (index)
  → static pages
  → GitHub Pages
```

## Extractor

`marketplace.json` is the source of truth. A plugin directory without a catalog entry doesn't appear on the site.

### Artifacts

Searchable types: `plugin`, `skill`, `agent`, `command`, `hook`, `mod`, `mcp`, and `doc` (files in `docs/`). Other components, such as LSP servers, monitors, workflows, themes, output styles, and `bin/`, are only listed on the plugin page.

| Field | Notes |
| :- | :- |
| `id`, `type`, `name`, `description` | Always present. `description` may be empty |
| `body` | Full text, used for search and excerpts |
| `plugin` | Parent plugin. Empty for docs |
| `version` | From `plugin.json`, otherwise from the catalog entry |
| `category`, `tags` | From the catalog entry |
| `sourcePath`, `sourceUrl` | The URL points to the commit the site was built from |

### Rules

- **Missing names and descriptions** follow Claude Code. A skill falls back to its directory name and an agent to its file name. A skill without a description uses the first non-empty line of its body.
- **Hooks and MCP servers** are read from the default files and from `plugin.json` (path, inline object, or array), then merged.
- **Mods** are found through the `modules` array in the hooks configuration.
- **Unsupported declarations fail the build** with the plugin and field name. In version 1 these are custom paths for other components, and components declared in the catalog entry. Skipping them silently would make the security panel incomplete.
- **External sources** (`github`, `npm`, `archive`, and so on) show catalog metadata only, with the label "External source: contents not indexed" and a link when one can be built. The build never downloads or runs plugin code.

## Search

### Ranking

| Field | Starting weight |
| :- | :- |
| `name` | 5 |
| `tags`, `category` | 3 |
| `description` | 3 |
| `body` | 1 |

Tune the weights against the [query table](#tests).

- Match prefixes, and tolerate typos in words of four or more characters.
- A result must match at least one query word. Results that match more words rank higher.
- Drop filler words: "I need a skill for reviewing code" becomes `reviewing code`.
- Apply simple stemming to the index and the query, so that `reviewing` matches `review`.
- A type word, such as "skill" or "agent", ranks that type higher but doesn't hide the others. If nothing else is left in the query, show every artifact of that type.

Users can filter by type and category. The query and filters are kept in the URL (`?q=…&type=…&category=…`), so a search can be shared.

### States

| State | What the user sees |
| :- | :- |
| No query | All plugins |
| Empty catalog | "No plugins yet" and a link to `CONTRIBUTING.md` |
| No matches | Advice to try other words, and a button that clears the filters |
| Cyrillic in the query | A hint that search works in English |
| Index failed to load | An error message and a retry button |

## Cards

Each card shows the type, name, description, an excerpt with the match highlighted, the parent plugin, and its version.

Claude Code installs plugins, not single skills or agents. A card for a nested artifact therefore says "Installs with `<plugin>`" and links to that artifact's section on the plugin page.

Actions: open, copy the install command, and add the plugin to the bundle. A `doc` card only links to the file on GitHub.

## Plugin page

Path: `/plugins/<name>/`

- Description, version, author, license, and README
- Every component, with the full text of skills, agents, and commands, and links to the source
- Install steps with copy buttons:

  ```text
  /plugin marketplace add Ale0078/ai-marketplace-example
  /plugin install <plugin>@ai-marketplace-example
  ```

### "What this plugin can run" panel

| Item | Details shown |
| :- | :- |
| Mods | Module path, a source link, and the note "Runs inside Claude Code with your permissions and can approve tool calls" |
| Hooks | Event, matcher, and the exact command or other action, including hooks in skill frontmatter |
| MCP servers | Command or URL, and the **names** of environment variables and headers, never the values |
| Other executables | LSP servers, monitors, workflows, and files in `scripts/` and `bin/` |
| Skills and commands | `allowed-tools`, which are used without asking, and shell commands embedded in the text |

The panel states facts and gives no verdict. It carries the text "Listed from the plugin's files. This is not a security audit." and never uses words such as "safe" or "verified".

If nothing is found, it says "No executable components found". For an external source it says "Contents not checked" instead.

## Bundle builder

Path: `/bundle/`

"Add to bundle" appears on cards and plugin pages. The selection is stored in `localStorage`. A link such as `/bundle/?plugins=a,b` opens a shared bundle without overwriting the saved one. Unknown names are ignored, and the page says which.

### For me

The marketplace command, then one install command per plugin:

```bash
claude plugin marketplace add Ale0078/ai-marketplace-example
claude plugin install <plugin>@ai-marketplace-example
```

### For my team

A fragment for the project's `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "ai-marketplace-example": {
      "source": { "source": "github", "repo": "Ale0078/ai-marketplace-example" }
    }
  },
  "enabledPlugins": {
    "my-plugin@ai-marketplace-example": true
  }
}
```

The page must explain that:

- The fragment has to be **merged** into an existing file, not pasted over it.
- It turns the plugins on but **doesn't install them**. Each teammate trusts the folder, then runs the generated commands once:

  ```bash
  claude plugin install <plugin>@ai-marketplace-example --scope project
  ```

## Site security

Treat plugin content as untrusted:

- Sanitize Markdown at build time. Remove raw HTML and `javascript:` links.
- Insert queries and excerpts as text, never through `innerHTML`.
- Check that plugin names are kebab-case before putting them in a command.
- Replace external images in READMEs with links, so that a page view makes no third-party requests.

## Publishing

Add `.github/workflows/site.yml`:

- **Pull request:** run the tests and build the site.
- **Push to `main`:** also deploy with the official GitHub Pages actions.
- Only the deploy job gets `pages: write` and `id-token: write`.

`validate.yml` stays unchanged.

One-time setup by the maintainer: push the repository to GitHub, then set **Settings → Pages → Source** to **GitHub Actions**.

## Quality requirements

- Full keyboard control, visible focus, WCAG AA contrast, and a screen reader announcement of the result count
- Light and dark themes, and layouts from 360 px wide
- Results within 100 ms of typing on a catalog of 500 artifacts
- A build warning when the compressed index exceeds 1 MB
- Plugin pages readable without JavaScript. Search and the bundle builder require it

## Tests

Test plugins live in `site/tests/fixtures/`, outside `plugins/`, and never reach the public site. They cover a full plugin, missing frontmatter, inline hooks, a mod, an external source, hostile Markdown, an unsupported declaration, and an empty catalog.

- Unit tests for the extractor, query processing, and bundle output
- A table of queries with the expected first result
- Playwright tests for the path from search to plugin page to bundle

### Acceptance criteria

- [ ] With the fixtures, "I need a skill for code review" returns the matching skill first
- [ ] A plugin merged to `main` appears on the site with no manual step
- [ ] The copied commands install a plugin in a clean environment
- [ ] The panel lists every mod, hook, and MCP server in the fixtures
- [ ] An unsupported declaration fails the build and names the plugin and field
- [ ] A `<script>` tag in a README doesn't run
- [ ] An empty catalog builds and shows its explanation

## After version 1

In order of priority:

1. A "Can't find it?" button that opens a prefilled GitHub issue
2. `llms.txt` and a stable public `index.json`, so that Claude can search the catalog
3. A "What's new" page with an RSS feed
4. An estimate of the context each plugin adds to a session
5. Search in Ukrainian

Not planned: ratings and install counts, which have no reliable data source, and an AI chat, which would expose an API key in the browser.
