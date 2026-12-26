# Changelog

What changed for users in each version. Versions follow [semantic versioning](https://semver.org).

## 1.1.0 - 2026-12-26

- `implement` ends its run log with a usage table: the model, tokens, and time of each agent.
- `plan-verifier` runs on Haiku instead of Sonnet, which lowers the cost of a workflow. The [measurements](https://github.com/Ale0078/ai-marketplace-example/blob/main/docs/COST-BASELINE.md) are in the marketplace repository.
- The `session-stats.mjs` script of `workflow-retro` accepts `--summary`.

Tested with 1.0.0 of all three dependencies.

## 1.0.0 - 2026-12-26

First release.

- Agents: `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier`.
- Skills: `implement`, `workflow-retro`, `spec-authoring`, `engineering-insights`.
- The linter in `spec-authoring` accepts `--specs-dir` and `--system-part`, and runs from paths that contain spaces.

| Dependency | Range | Tested with |
| :- | :- | :- |
| `engineering-paved-path` | `^1.0.0` | 1.0.0 |
| `research-tools` | `^1.0.0` | 1.0.0 |
| `architecture-review` | `^1.0.0` | 1.0.0 |
