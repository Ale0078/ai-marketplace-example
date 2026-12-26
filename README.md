# AI Marketplace Example

An example [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces). It shows how to structure a marketplace repository, validate it in CI, and release plugins from it.

## Plugins

| Plugin | What it does | Needs |
| :- | :- | :- |
| [`sdd-engineering`](plugins/sdd-engineering/README.md) | Spec-driven development: write a spec, plan it, build it, and verify the result | The three plugins below |
| [`architecture-review`](plugins/architecture-review/README.md) | Checks changed code for broken layers and module boundaries | `engineering-paved-path` |
| [`research-tools`](plugins/research-tools/README.md) | Answers questions about a codebase or from the web, with evidence | Nothing |
| [`engineering-paved-path`](plugins/engineering-paved-path/README.md) | Skills for React, Next.js, Fastify, Drizzle, Postgres, testing, and security | Nothing |

Claude Code installs the plugins that another one needs.

## Use the marketplace

In a Claude Code session, add the marketplace:

```text
/plugin marketplace add Ale0078/ai-marketplace-example
```

This follows `main`, which has the newest releases. For proven releases only, add `Ale0078/ai-marketplace-example#stable` instead. See [channels](docs/RELEASES.md#channels-main-and-stable).

Then install a plugin by name:

```text
/plugin install sdd-engineering@ai-marketplace-example
```

Plugins run with your user privileges. Review a plugin before you install it.

## Repository layout

| Path | Purpose |
| :- | :- |
| `.claude-plugin/marketplace.json` | The catalog: marketplace name, owner, and one entry per plugin |
| `plugins/` | One directory per plugin |
| `.github/workflows/validate.yml` | Checks the catalog and every plugin on each pull request |
| `site/` | The catalog site, published on GitHub Pages |
| `scripts/` | Prepare a plugin release or a rollback, and run evals |
| `docs/` | Rules for writing, reviewing, and releasing plugins |

## Documentation

- [Contributing](CONTRIBUTING.md): add a plugin, step by step
- [Plugin guidelines](docs/PLUGIN-GUIDELINES.md): structure, naming, and common mistakes
- [Security](docs/SECURITY.md): review checklist and vulnerability reports
- [Releases](docs/RELEASES.md): versions, channels, rollbacks, updates, renames, and removals
- [Cost baseline](docs/COST-BASELINE.md): what one workflow costs, and how a cheaper version was checked
- [Site specification](docs/SITE-SPEC.md): how the catalog site works

## License

[MIT](LICENSE)
