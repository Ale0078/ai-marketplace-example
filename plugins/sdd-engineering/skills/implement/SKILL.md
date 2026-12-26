---
name: implement
description: "Runs an approved Implementation Plan from the main session: precheck, implementer streams in waves, one integration run of the plan's Verification section, then plan-verifier, architecture-reviewer and a correctness review in parallel, and a review → fix loop of at most 3 rounds (critical and major fixed automatically, minors by the user's choice, plan amendments for fixes outside the plan) with delta re-verification and a run log next to the plan. Use when the user types /sdd-engineering:implement <plan path>. Orchestration only: the agents and skills it calls hold the rules. Not for writing specs or plans."
disable-model-invocation: true
argument-hint: "<plan path>"
---

# Implement a plan

You are the **main session**. You start agents, relay questions to the user, run the integration checks, and keep the
run log. You write no feature code yourself, except steps the plan assigns to the main session (`.claude/**`).
Never commit, push, or apply migrations. The project's own rules in `CLAUDE.md` win over this skill.

Input: a plan path (`$ARGUMENTS`). With no path, list the plans in the plans folder (from the project's `CLAUDE.md`,
default `specs/plans/`) and ask which one. The run log goes next to the plan.

Agents, always started by their full names:

| Short name below | `subagent_type` |
|---|---|
| `implementer` | `sdd-engineering:implementer` |
| `plan-verifier` | `sdd-engineering:plan-verifier` |
| `implementation-planner` | `sdd-engineering:implementation-planner` |
| `architecture-reviewer` | `architecture-review:architecture-reviewer` |

If an agent type is not available, stop and tell the user which plugin is missing or disabled. Never replace it with a
general agent.

## 1. Precheck
- Load the skill `sdd-engineering:engineering-insights` and run its phase 1 for the modules in the plan's "Modules touched".
- Read the plan. It needs: a Steps table, an Execution table, a Verification section and Acceptance criteria. If one
  is missing, stop and tell the user what is missing; they fix the plan with `implementation-planner`.
- Read the spec in "Requirements source". If its status is `draft`, ask the user whether to go on anyway.
- Record the baseline: `git status --short`, `git log -1 --oneline`, and the start time from `date -u +%FT%TZ`. Files already dirty are not part of this run;
  list them in the run log.
- Create the run log `<slug>.run.md` in the plan's folder, from the template at the end of this file.

## 2. Implement in waves
Read the Execution table. For each wave, in order:
- Start one `implementer` per stream of the wave, **all in one message**, so they run in parallel. Single-agent
  plans have one stream: run it without stream mode (the implementer then runs the full Verification itself, and you
  can skip step 3).
- Stream brief (keep it to this; the agent reads the plan itself):
  ```
  Plan: <plan path> · Stream mode: WS<n> (steps <list>)
  Files owned by other streams (do not edit, not deviations): <list>
  Already done by earlier waves: <stream → status, one line each>
  ```
- Main-session streams (`.claude/**` steps): do them yourself, after the agent streams of the same wave.
- After the wave, append each Implementation Report's Status, Steps table and "Not done / blocked" to the run log.
  If a stream is BLOCKED or PARTIAL on a step that a later wave depends on, stop and ask the user.

## 3. Integration
Run the plan's Verification section once, in order. Keep the full output in logs and read only the end:
`L="$(git rev-parse --git-dir)/implement-logs"; mkdir -p "$L"; <cmd> > "$L/<n>.log" 2>&1; echo "exit=$?"; tail -n 40 "$L/<n>.log"`.
If the changed files touch a package that no command covers, or that another package depends on, also run that package's
typecheck and tests from the plan's "Project facts".
A failure goes to the implementer as a gap (step 5). Do not fix it yourself.

## 4. Review in parallel
Collect `git status --short` and the changed-file list (minus the baseline from step 1). In **one message**, start:
- `plan-verifier`: the plan path and the spec path;
- `architecture-reviewer`: the changed files, `git diff` of them, and every stream's "Handoff to reviewers";
- the correctness review: run the `code-review` skill at `medium` on the working tree. If that skill is not available
  in this session, put "run `/code-review`" under the user actions instead.

If any step's "Skills to apply" includes `engineering-paved-path:security`, or the spec's `## Untrusted inputs` is not `None`, also run the
`security-review` skill. If it is not available, list it as a user action.

Append the verdicts and counts to the run log.

## 5. Review → fix loop (at most 3 rounds)
Turn the findings into gaps:
- plan-verifier `Gaps → owner`, as given;
- architecture-reviewer findings → owner `implementer`;
- correctness and security findings that you confirmed by opening the cited line → owner `implementer`;
- integration failures from step 3 → owner `implementer`.

The built-in reviews use their own scale. Map it: `important` → major, or critical if the feature fails on its main path;
`nit` → minor; `pre_existing` → not a gap, list it in the run log. A finding that asks for behaviour the spec or plan
excludes on purpose is a question for the user, not a gap for the implementer.

Triage, then ask once per round:
- **critical and major** (and every plan-verifier gap and integration failure) are fixed without asking.
- **minor**: ask with one **AskUserQuestion** (`multiSelect`) which to fix. The rest are `won't fix`.
- Gaps with owner `user`, and findings you could not confirm: ask before fixing.
- `won't fix` items go to the run log with the reason, and every later reviewer brief carries them as
  "Known and accepted, do not report".

**Plan amendment.** A fix that needs a file outside the plan, or that contradicts the plan, cannot go to the
implementer: in fix mode it would come back BLOCKED. Architecture findings often look like this (move code to another
ring, add a port or repository). Send those findings to `implementation-planner` in amendment mode, with the plan path.
Show the addendum to the user. Once approved, append it to the plan under `## Amendment <n>` and treat its steps as gaps.

Then fix with one `implementer`: the brief `Plan: <path> · Fix mode: only these gaps` and the gap rows (ID, evidence,
expected result). Test gaps go to it too, as gap rows that name the test to add.

Re-review only what the fix touched:
- re-run step 3;
- `plan-verifier` in delta mode, with the previous report, the re-checked IDs and the files changed since;
- `architecture-reviewer` on the files the fix changed, if any of its findings were in the round;
- the correctness review on the fix diff.

The loop ends when there is no open critical or major, and plan-verifier says ALL MET. After 3 rounds with gaps
still open, stop and ask the user. Do not start a fourth round on your own.

## 6. Finish
- If plan-verifier says ALL MET, tell the user the spec is ready for `Status: implemented` (they run `spec-creator`
  for that themselves). This skill never starts `spec-creator`.
- Run `sdd-engineering:engineering-insights` phase 3 with the "Candidate insights" of every agent report, plus your own.
- Close the run log. Then add the usage table to its end with the start time from step 1, as the last command of the run:
  `node "${CLAUDE_SKILL_DIR}/../workflow-retro/scripts/session-stats.mjs" --summary --since <start time> | tee -a <run log>`.
  If it fails, write "Usage: not available" and the reason instead. Never estimate the numbers.
- Reply with: final verdicts, the usage total (tokens by type, and time), open gaps, files ready to commit (not committed), migrations to
  approve, and any check of the project that only the user can run.

## Run log template (`<slug>.run.md`)
```
# Run log — <feature>
Plan: <path> · Spec: <path> · Started: <start time> · Base: <git log -1 --oneline>
Pre-existing changes (not part of this run): <paths | None>

## Waves
| Wave | Stream | Status | Steps done | Blocked / notes |

## Integration
- `<command>` → exit <code> — <summary>

## Reviews (round <n>)
- plan-verifier: ALL MET | GAPS (met · partial · not met · not verifiable)
- architecture-reviewer: CLEAN | ISSUES (critical · major · minor)
- correctness: <counts | user action> · security: <counts | not needed | user action>

## Gaps
| ID | Source | Sev | Owner | Round | Status (fixed / won't fix: reason / amendment n / open) |

## Pending user actions
- <migrations to approve · checks to run · commit>

## Usage   (added by the script in step 6)
```
