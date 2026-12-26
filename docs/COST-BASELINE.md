# Cost baseline

What one successful `sdd-engineering` workflow costs, before and after one optimization.

**Result:** running `plan-verifier` on Haiku instead of Sonnet lowers the cost of a successful workflow by **7.5%**, from $0.3445 to $0.3188, and every quality check still passes. Release 1.1.0 also adds a usage table that costs about $0.016 per run, so its net saving is **2.8%**.

Measured on 2026-12-26 with Claude Code 2.1.332.

## What is measured

| | |
| :- | :- |
| Workflow | `/sdd-engineering:implement` on an approved plan: build, test, three reviews, run log |
| Task | The eval case [`implement-finishes-small-plan`](../plugins/sdd-engineering/evals/implement-finishes-small-plan/): one function and two tests |
| Successful | All graders pass: hidden tests, the project's tests, both review agents ran, and `plan-verifier` says ALL MET |
| Cost per successful workflow | Cost of **all** runs ÷ number of successful runs, so failed runs make it higher |
| Price | List price in USD, as Claude Code reports it for the session and all its agents |
| Models | Sonnet 5.5 for the main session and the agents, Haiku 5.5 for `plan-verifier` after the change |

Writing the spec and the plan isn't included: both need answers from a person.

## Baseline and results

Five runs of each version, one after another:

| Version | Successful | Cost per successful workflow | Lowest to highest run | Change | Average time |
| :- | :- | :- | :- | :- | :- |
| 1.0.0 (baseline) | 5 of 5 | **$0.3445** | $0.3379 to $0.3617 | | 50 s |
| 1.0.0 + Haiku for `plan-verifier` | 5 of 5 | **$0.3188** | $0.3031 to $0.3320 | −7.5% | 59 s |
| 1.1.0 (the same + usage table) | 5 of 5 | **$0.3348** | $0.3316 to $0.3426 | −2.8% | 61 s |

Average cost by agent:

| Agent | 1.0.0 | + Haiku | 1.1.0 |
| :- | :- | :- | :- |
| Main session | $0.1733 | $0.1711 | $0.1859 |
| Code review (built into Claude Code) | $0.0545 | $0.0560 | $0.0541 |
| `implementer` | $0.0514 | $0.0506 | $0.0523 |
| `architecture-reviewer` | $0.0372 | $0.0384 | $0.0398 |
| **`plan-verifier`** | **$0.0280** | **$0.0028** | **$0.0028** |

## The optimization

**Change:** `model: sonnet` → `model: haiku` in [`plan-verifier.md`](../plugins/sdd-engineering/agents/plan-verifier.md). The agent now costs 90% less.

**Why this agent:** it compares code with a checklist and runs commands, and an eval tests its judgment directly. `implementer` costs more, but a mistake there ends up in the user's code.

## Quality gate

The optimization is accepted only if all of these hold:

| Check | Needed | 1.0.0 | 1.1.0 |
| :- | :- | :- | :- |
| Full workflow: `implement-finishes-small-plan` | No fewer successes than the baseline | 5 of 5 | 5 of 5 |
| Finds a planted gap: `verifier-finds-missing-step` | 5 of 5 | 5 of 5 | 5 of 5 |
| `planner-asks-for-execution-mode` | Pass | Pass | Pass |
| `implement-stops-on-incomplete-plan` | Pass | Pass | Pass |
| New in 1.1.0: `implement-reports-usage` | Pass on 1.1.0, fail on 1.0.0 | Fails, as expected | Pass |
| Cost per successful workflow | Below the baseline | $0.3445 | $0.3348 |

**Verdict: accepted.** If a later check fails, set `plan-verifier` back to `sonnet` and release a patch.

## Limits

- **Small sample:** five runs show that the agent itself became cheaper. The 2.8% for the whole of 1.1.0 is close to the normal difference between runs.
- **Small task:** on a longer plan, the share of each agent will differ.
- **Slower:** the workflow took about 10 seconds longer. Some runs overlapped with other evals, so the times are rough.
- **Warm cache:** a first run after a pause costs more. One separate run of 1.0.0 cost $0.4185.

## Measure again

This costs about $1.70 per version:

```bash
# The version in this checkout
node scripts/eval.mjs sdd-engineering implement-finishes-small-plan --runs 5

# An older version, on the same cases
git worktree add ../marketplace-1.0.0 sdd-engineering--v1.0.0
node scripts/eval.mjs sdd-engineering implement-finishes-small-plan --runs 5 --plugins ../marketplace-1.0.0/plugins
```

For the cost by agent, use the usage table that 1.1.0 adds to the run log. It shows tokens, not dollars.
