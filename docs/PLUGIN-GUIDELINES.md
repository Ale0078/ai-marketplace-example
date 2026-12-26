# Plugin guidelines

## Scope

Build each plugin around one job, so that people install only what they need. Every enabled plugin adds the names and descriptions of its skills and agents to Claude's context in each session.

## Structure

```text
plugins/my-plugin/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   └── my-skill/
│       └── SKILL.md
├── agents/
├── hooks/
│   └── hooks.json
├── scripts/
└── .mcp.json
```

Include only what the plugin uses. Only the manifest goes inside `.claude-plugin/`; everything else sits at the plugin root.

## Naming

- Use kebab-case.
- Use the same `name` in `plugin.json`, in the marketplace entry, and for the directory.
- Don't start a name with `claude-`, `anthropic-`, `anthropics-`, or `cc-plugin-`. These are reserved.
- Choose the name carefully, because changing it later breaks existing installs. To change only the label, set `displayName`.

## Skills

- In `description`, say what the skill does and when to use it. Claude relies on it to decide when to load the skill.
- Keep descriptions short. The skill body loads only when it's used, but the description is always in context.
- Prefer `skills/` to `commands/` for new plugins.

## Paths

Installed plugins are copied to a cache, so paths from this repository don't exist on a user's machine.

| Use | For |
| :- | :- |
| `${CLAUDE_PLUGIN_ROOT}` | Files bundled with the plugin. The path changes on update |
| `${CLAUDE_PLUGIN_DATA}` | Files that must survive updates, such as caches and dependencies |

Put double quotes around these variables in shell commands.

## Common mistakes

- **`CLAUDE.md` in a plugin:** it isn't loaded. Put the instructions in a skill.
- **`..` in a path:** it fails validation. Write `source` from the repository root, starting with `./`.
- **Git LFS:** users receive pointer files instead of the content.
- **A top-level `bin/` directory:** claude.ai and Cowork don't install plugins that have one. Use `scripts/`.

## Reference

- [Plugin manifest](https://code.claude.com/docs/en/plugins-reference)
- [Marketplace file](https://code.claude.com/docs/en/plugins/marketplace-reference)
