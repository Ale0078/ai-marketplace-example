# SDD engineering

Spec-driven development for Claude Code. You agree on **what** to build in a spec, then on **how** in a plan. Agents write the code, and other agents check it against both.

Use it for features that touch several files. For a small fix, just ask Claude.

## Install

```text
/plugin marketplace add Ale0078/ai-marketplace-example
/plugin install sdd-engineering@ai-marketplace-example
```

This also installs the three plugins it depends on:

| Plugin | What it adds here |
| :- | :- |
| [`engineering-paved-path`](../engineering-paved-path/README.md) | The engineering skills that the plan and the code follow |
| [`research-tools`](../research-tools/README.md) | The `researcher` agent, which finds missing facts for a spec |
| [`architecture-review`](../architecture-review/README.md) | The `architecture-reviewer` agent, which checks layers and boundaries |

## How it works

```text
your idea
   │  spec-creator ─── asks you questions, starts researcher for missing facts
   ▼
specs/SPEC-01-refunds.md ─────── you approve
   │  implementation-planner ─── reviews the requirements, asks you questions
   ▼
specs/plans/refunds.md ───────── you approve
   │  /sdd-engineering:implement
   ▼
implementer agents write code and tests
   │
   ▼
plan-verifier + architecture-reviewer + code review ──┐
   │                         ▲                        │ problems: up to 3 rounds of fixes
   │                         └──────── implementer ◄──┘
   ▼
you review and commit
   │  /sdd-engineering:workflow-retro (optional)
   ▼
docs/retro/ledger.md
```

**You stay in control.** You approve the spec and the plan. The agents never commit, push, or apply migrations.

## Example: from an idea to code

1. **Write the spec.** Describe the feature. Add mockups or links to existing screens if you have them.

   ```text
   Use the spec-creator agent: shop owners need to refund part of an order. Mockup: specs/designs/refunds/dialog.png
   ```

   The agent returns questions, gaps in the design, and suggestions. Answer them, and it writes `specs/SPEC-01-refunds.md`. Read it, then say "approve SPEC-01".

2. **Make the plan.**

   ```text
   Use the implementation-planner agent for specs/SPEC-01-refunds.md
   ```

   It returns questions and asks for an execution mode:

   | Mode | Choose it when |
   | :- | :- |
   | Single-agent | The change is small or its steps depend on each other. Costs less |
   | Multi-agent | Parts can be built in parallel. Faster, and uses more tokens |

   Answer, and ask Claude to save the plan to `specs/plans/refunds.md`. Read it before you go on: the agents build exactly what it says.

3. **Build it.** A new session keeps the context small.

   ```text
   /sdd-engineering:implement specs/plans/refunds.md
   ```

   Claude builds the plan, runs your checks, starts the reviews, and fixes critical and major problems. It asks you which minor ones to fix. The log is in `specs/plans/refunds.run.md`, with the tokens each agent used.

4. **Finish.** Review the diff, apply any migration, and commit. If you want to know where time and tokens went, run `/sdd-engineering:workflow-retro` in the same session.

## What's inside

**Agents**

| Agent | Job | Input | Output |
| :- | :- | :- | :- |
| `spec-creator` | Turns an idea into testable requirements | A feature request, mockups | A spec file |
| `implementation-planner` | Decides which files change, in which order, and by which rules | A spec or a clear brief | A plan |
| `implementer` | Writes the code and tests of the plan | A plan | Code and a report with evidence |
| `plan-verifier` | Checks every item of the plan and doesn't trust the implementer's report | A plan and the finished code | A verdict for each item |

**Skills**

| Skill | Started by | Job |
| :- | :- | :- |
| `implement` | You | Runs a plan from start to finish |
| `workflow-retro` | You | Shows tokens, time, and problems of the agents, and suggests improvements |
| `spec-authoring` | Agents, or Claude when you edit a spec | The spec format, its rules, and a linter |
| `engineering-insights` | Agents, or Claude in a project with an `INSIGHTS.md` | Reads and records lessons about your code |

`workflow-retro` accepts `deep`, which also reads the session's log files on your machine for exact token counts, and `since <time>`.

## Settings

Everything works without setup. To change a folder, write it in your project's `CLAUDE.md` or in your request:

| Setting | Default |
| :- | :- |
| Specs folder | `specs/` |
| Plans folder | `specs/plans/` |
| Retro ledger | `docs/retro/ledger.md` |

For example, in `CLAUDE.md`:

```markdown
Specs live in docs/specs/, and plans in docs/plans/.
Never edit src/generated/.
```

The planner finds your packages, test commands, and protected files, and writes them into the plan under "Project facts". Check that section: the other agents rely on it. Rules in your `CLAUDE.md` always win over the plugin's.

## Check a spec by hand

The linter has no dependencies. It checks the format, the wording of each requirement, and the links between them. Ask Claude to "lint the spec with spec-authoring", or run it from a clone of this repository:

```bash
node plugins/sdd-engineering/skills/spec-authoring/scripts/lint-spec.mjs <spec.md> --root <your project>
```

Options: `--specs-dir <dir>` sets the specs folder, and `--system-part "the API"` limits the names a requirement can use. You can repeat both.

## Good to know

- **Cost:** `spec-creator` and `implementation-planner` use Opus, `plan-verifier` uses Haiku, and the other agents use Sonnet. One `implement` run starts at least three agents. The tokens and time of each agent are at the end of the run log. See [measured costs](https://github.com/Ale0078/ai-marketplace-example/blob/main/docs/COST-BASELINE.md).
- **Something is missing:** if `implement` says that an agent isn't available, check in `/plugin` that all three dependencies are installed and enabled.
- **It stops:** `implement` stops when the plan lacks a section, when a step blocks a later one, or after three rounds of fixes. It tells you what it needs.

## Evals

Five cases check that the planner asks before it plans, that the verifier finds a missing step, that `implement` stops on an incomplete plan, that it finishes a small one, and that its run log shows the usage. They cost tokens, and the script prints how much. From a clone of this repository:

```bash
node scripts/eval.mjs sdd-engineering
```

`claude plugin eval` doesn't work here, because it doesn't load the plugins that this one depends on.

## License

[MIT](LICENSE). Releases are in the [changelog](CHANGELOG.md).
