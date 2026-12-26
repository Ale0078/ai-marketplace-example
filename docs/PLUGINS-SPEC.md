# Plugins specification

> **Status:** built as version 1.0.0, not released yet.

Four plugins extracted from [`Ale0078/dev-digest`](https://github.com/Ale0078/dev-digest) (commit `ed9dbd4`). `sdd-engineering` is the product: a spec-driven development workflow. The other three are its dependencies, and each one can also be installed alone.

## Plugins

| Plugin | Job | Agents | Skills | Depends on |
| :- | :- | :- | :- | :- |
| `engineering-paved-path` | Reusable engineering knowledge | none | 14, listed [below](#where-each-skill-goes) | none |
| `research-tools` | Read-only research in a repo or on the web | `researcher` | none | none |
| `architecture-review` | Read-only review of layers and boundaries | `architecture-reviewer` | none | `engineering-paved-path` |
| `sdd-engineering` | Spec → plan → code → verification → retro | `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier` | `implement`, `workflow-retro`, `spec-authoring`, `engineering-insights` | all three |

```mermaid
flowchart TD
  SDD[sdd-engineering] -->|^1.0.0| PP[engineering-paved-path]
  SDD -->|^1.0.0| RT[research-tools]
  SDD -->|^1.0.0| AR[architecture-review]
  AR -->|^1.0.0| PP
```

`architecture-review` needs its own dependency because `architecture-reviewer` preloads `onion-architecture` and `frontend-ui-architecture`. Without it, the agent would work only when `sdd-engineering` is also installed.

## How the workflow runs

| Step | Who | Result |
| :- | :- | :- |
| 1. Specify | `spec-creator` asks questions, then writes. It starts `research-tools:researcher` for missing facts | `specs/SPEC-NN-<slug>.md`, approved by the user |
| 2. Plan | `implementation-planner` reviews the requirements, then plans | `specs/plans/<slug>.md`, approved by the user |
| 3. Build | The user runs `/sdd-engineering:implement <plan>`, which starts `implementer` agents in waves | Code and tests |
| 4. Check | `implement` starts `plan-verifier`, `architecture-review:architecture-reviewer`, and the built-in `code-review` in parallel, then runs at most 3 fix rounds | `specs/plans/<slug>.run.md` |
| 5. Learn | The user runs `/sdd-engineering:workflow-retro` | An entry in `docs/retro/ledger.md` |

The user approves the spec and the plan, and makes every commit. `implement` and `workflow-retro` start only when the user types them.

## Where each skill goes

**Rule:** a skill that is useful without SDD goes to `engineering-paved-path`. A skill that describes the SDD process goes to `sdd-engineering`. Each skill exists in one plugin only; other plugins call it by its namespace, such as `engineering-paved-path:react-best-practices`.

| Skill | Plugin | Used by | Work needed |
| :- | :- | :- | :- |
| `react-best-practices`, `react-testing-library`, `fastify-best-practices`, `drizzle-orm-patterns`, `postgresql-table-design`, `zod`, `typescript-expert` | paved path | planner, implementer | Copy |
| `next-best-practices` | paved path | planner, implementer | Written from the Next.js docs, because the [original has no license](#decisions) |
| `frontend-ui-architecture` | paved path | planner, implementer, architecture-reviewer | Copy |
| `onion-architecture` | paved path | planner, implementer, architecture-reviewer | Generalize: describe rings by role instead of `server/src` paths |
| `unit-testing` | paved path | implementer | Generalize: remove `MockLLMProvider` paths and package names |
| `security` | paved path | spec-creator, planner, implementer | Copy, and remove the `curl` install command from `references.md` |
| `mermaid-diagram` | paved path | spec-creator | Copy, and fix the link to a missing `references.md` |
| `skill-routing` (new) | paved path | planner, implementer | Create from `pr-self-review/references/routing.md`: file role and content → skill |
| `spec-authoring` | sdd | spec-creator, planner | Generalize the template, corner cases, and linter |
| `engineering-insights` | sdd | spec-creator, planner, implementer, `implement` | Generalize module routing |
| `implement` | sdd | user | Generalize. This is `run-plan` in the course slides |
| `workflow-retro` | sdd | user | Rename from `retro`, and generalize |

`skill-routing` is a skill, not a plain file, because a plugin can't read files from another plugin by path.

**Not carried over:** `pr-self-review` with its hook, `test-writer`, `doc-writer`, product specs, `INSIGHTS.md` files, existing retro entries, secrets, and caches. The severity scale from `pr-self-review` moves into `architecture-reviewer`.

## Removing DevDigest specifics

| In DevDigest | In the plugins |
| :- | :- |
| Fixed `specs/`, `specs/plans/`, and `docs/retro/` | Inputs in the command or brief: specs folder, plans folder, ledger path. The old paths are the defaults |
| Fixed modules, commands, and protected paths | `implementation-planner` finds them in the project's `CLAUDE.md` and package files, and writes them into the plan. The other agents take them from the plan |
| `pr-self-review/scripts/checks.mjs` | The Verification section of the plan |
| Module list and `DevDigest` as a system name in `lint-spec.mjs` | `--specs-dir` and `--system-part` options |
| Bare agent and skill names | Namespaced names, such as `research-tools:researcher` |
| `.claude/skills/...` in a skill | `"${CLAUDE_SKILL_DIR}/scripts/..."` |
| `.claude/skills/...` in an agent | `"${CLAUDE_PLUGIN_ROOT}/skills/<skill>/scripts/..."`, because `${CLAUDE_SKILL_DIR}` isn't replaced in agent files |

A missing `INSIGHTS.md` or `CLAUDE.md` in the user's project is normal and must not stop an agent.

## Files

```text
plugins/
├── engineering-paved-path/
│   ├── .claude-plugin/plugin.json
│   ├── skills/                      # 14 skills
│   ├── evals/                       # unit-testing cases
│   ├── THIRD-PARTY-NOTICES.md
│   └── README.md, CHANGELOG.md, LICENSE
├── research-tools/
│   ├── .claude-plugin/plugin.json
│   ├── agents/researcher.md
│   └── README.md, CHANGELOG.md, LICENSE
├── architecture-review/
│   ├── .claude-plugin/plugin.json
│   ├── agents/architecture-reviewer.md
│   ├── evals/
│   └── README.md, CHANGELOG.md, LICENSE
└── sdd-engineering/
    ├── .claude-plugin/plugin.json
    ├── agents/                      # 4 agents
    ├── skills/                      # 4 skills
    ├── evals/
    └── README.md, CHANGELOG.md, LICENSE
```

- **`sdd-engineering/README.md`** explains how everything works together: the workflow diagram, each agent and skill with its input and output, what the user approves, the inputs and their defaults, the dependencies, installation, and one full example from idea to retro.
- **`CHANGELOG.md`** is the release file: one section per version with the date and what changed for users. For `sdd-engineering`, it also names the dependency versions the release was tested with.
- **`LICENSE`** keeps the copyright line of the source repository (MIT, Ivan Lapa). `THIRD-PARTY-NOTICES.md` lists the source and license of each third-party skill.

## Manifests

`plugins/sdd-engineering/.claude-plugin/plugin.json`:

```json
{
  "name": "sdd-engineering",
  "version": "1.0.0",
  "description": "Spec-driven development: write a spec, plan it, build it, and verify the result",
  "author": { "name": "Oleksii Dytiuk" },
  "license": "MIT",
  "dependencies": [
    { "name": "engineering-paved-path", "version": "^1.0.0" },
    { "name": "research-tools", "version": "^1.0.0" },
    { "name": "architecture-review", "version": "^1.0.0" }
  ]
}
```

`marketplace.json` gets four entries with `name`, `source`, `description`, and `author`. This differs from the slides in two ways:

- **`author`, not `owner`:** `owner` belongs to the marketplace. In a plugin entry it's an unknown field, and `claude plugin validate --strict` fails, which breaks CI.
- **`version` only in `plugin.json`:** this is the rule in [Releases](RELEASES.md#versions).

## Releases

- All four plugins start at `1.0.0`, so that `^1.0.0` matches.
- Tag dependencies first: `engineering-paved-path` and `research-tools`, then `architecture-review`, then `sdd-engineering`.
- Tag every release of a dependency. Claude Code resolves `^1.0.0` to the highest matching `<plugin>--v<version>` tag, so an untagged release may not reach `sdd-engineering` users.
- Renaming or removing a skill or agent is a major release, because other plugins call it by name.

## Evals

Evals use the `claude plugin eval` format. That command doesn't load dependencies, so Claude Code disables `architecture-review` and `sdd-engineering` in it: run their cases with `node scripts/eval.mjs <plugin>`. The `unit-testing` cases already do, but they depend on DevDigest code. The agent evals run on a custom Vitest harness and need rewriting.

| Plugin | First cases | Source |
| :- | :- | :- |
| `architecture-review` | Finds both violations in `checkout-service.diff`; reports nothing for `benign-refactor.diff` | Reuse the diffs, rewrite the graders: the old ones expect rule IDs and a PASS/FAIL verdict that the agent doesn't return |
| `engineering-paved-path` | The 4 `unit-testing` cases | Adapt to a project without DevDigest |
| `sdd-engineering` | Planner asks for an execution mode; verifier reports a missing step; `implement` stops on an incomplete plan | New: the source has no evals for these agents |

Evals cost tokens, so they run by hand before a release and not in CI.

## Acceptance criteria

- [x] `claude plugin validate --strict` passes for the marketplace and all four plugins
- [x] In a clean configuration, installing `sdd-engineering` also installs the three dependencies
- [x] `architecture-review` works when installed without `sdd-engineering`
- [x] A search in `plugins/` for `devdigest`, `dev-digest`, `reviewer-core`, `agent-runner`, and `.claude/skills/` finds matches only in license notices and changelogs
- [x] Every relative link and script path in a skill or agent exists
- [x] The linter tests in `spec-authoring` pass
- [x] The full workflow finishes on a small project that isn't DevDigest
- [x] Every plugin has a README, a changelog, and a license

## Order of work

1. `engineering-paved-path`
2. `research-tools`
3. `architecture-review`
4. `sdd-engineering`: agents and skills, then evals, then the README
5. Marketplace entries, a clean install, and the full workflow test
6. Merge, then tag in the order above

Each plugin can be its own pull request, together with its marketplace entry, because CI requires every directory in `plugins/` to be listed.

## Decisions

1. **`next-best-practices` is our own text.** The source of the original, `vercel-labs/next-skills`, declares no license, so we may not have the right to publish a copy.
2. **Four skills without a recorded source** (`react-best-practices`, `react-testing-library`, `security`, `mermaid-diagram`) are treated as part of the MIT-licensed `dev-digest`. **To confirm before the first release:** the course team wrote them.

## Checked for this specification

- **Tested with Claude Code 2.1.332:** a dependency is installed automatically from a local marketplace; a subagent can preload a skill from another plugin; `owner` in a plugin entry fails strict validation; `${CLAUDE_PLUGIN_ROOT}` is replaced in agent files.
- **Known limit:** the skill from another plugin wasn't preloaded when the agent ran as the main session (`claude --agent`). The workflow runs agents as subagents, so it isn't affected.
- **Tested on a small project that isn't DevDigest:** the workflow from a spec to a finished, checked change. `workflow-retro` was tested only for its statistics script.
- **From the docs, not tested:** [how version ranges use tags](https://code.claude.com/docs/en/plugins/dependencies).
