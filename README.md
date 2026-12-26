# AI Marketplace Example

An example [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces). It shows how to structure a marketplace repository, validate it in CI, and release plugins from it.

> **Status:** the catalog is empty. You can add the marketplace, but there are no plugins to install yet.

## Use the marketplace

In a Claude Code session, add the marketplace:

```text
/plugin marketplace add Ale0078/ai-marketplace-example
```

Once plugins are listed, install one by name:

```text
/plugin install <plugin>@ai-marketplace-example
```

Plugins run with your user privileges. Review a plugin before you install it.

## Repository layout

| Path | Purpose |
| :- | :- |
| `.claude-plugin/marketplace.json` | The catalog: marketplace name, owner, and one entry per plugin |
| `plugins/` | One directory per plugin |
| `.github/workflows/validate.yml` | Checks the catalog and every plugin on each pull request |
| `site/` | The catalog site, published on GitHub Pages |
| `scripts/` | Prepare a plugin release or a rollback |
| `docs/` | Rules for writing, reviewing, and releasing plugins |

## Documentation

- [Contributing](CONTRIBUTING.md): add a plugin, step by step
- [Plugin guidelines](docs/PLUGIN-GUIDELINES.md): structure, naming, and common mistakes
- [Security](docs/SECURITY.md): review checklist and vulnerability reports
- [Releases](docs/RELEASES.md): versions, rollbacks, updates, renames, and removals
- [Site specification](docs/SITE-SPEC.md): how the catalog site works

## License

[MIT](LICENSE)
