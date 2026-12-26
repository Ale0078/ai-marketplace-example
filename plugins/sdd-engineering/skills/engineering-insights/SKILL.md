---
name: engineering-insights
description: "Reads and records non-obvious engineering lessons in a project's INSIGHTS.md files. Use at the start of a task in a project that has an INSIGHTS.md, at the end of such a task to record new lessons, and when the user asks to record a lesson. The sdd-engineering agents use it in every run. Not for project rules (CLAUDE.md) or retrospectives of a workflow (workflow-retro)."
---

# Engineering insights

An `INSIGHTS.md` holds lessons that the code alone doesn't make obvious: traps, dead ends, and quirks. A project has one at
its root for cross-module lessons, and each module can have its own.

**A project without `INSIGHTS.md` is normal.** Skip phase 1. In phase 3, don't create a file on your own: list the lessons in
your report, and offer to start an `INSIGHTS.md`. Create it only after the user agrees.

## 1. Read: at the start of the task
- Pick the modules from the paths and topic of the request. Read their `INSIGHTS.md` and the root one.
- Apply what is relevant, and cite it briefly (`api/INSIGHTS.md → <title>`). If the module is unclear, read the root file now
  and the module file when you touch its first file.

## 2. Notice: during the task
When a trigger below fires, note the candidate and keep working. Don't write yet: the fix isn't verified.

| Trigger | Section |
|---|---|
| A non-obvious approach worked (verified by a test, build, or run) | What Works |
| An approach failed or was a dead end, or the user corrected you | What Doesn't Work |
| A convention or design decision the code alone doesn't reveal | Codebase Patterns |
| A dependency, tooling, or CI quirk | Tool & Library Notes |
| An error that needed real debugging (exact text → cause → fix) | Recurring Errors & Fixes |
| The session produced at least one insight above → a dated summary of 1–3 bullets | Session Notes |
| Unresolved, or seen but not verified | Open Questions |

## 3. Write: at the end of the task
Only an agent with write access does this. A read-only agent returns its candidates in its report.

1. **Quality gate.** Every check must pass, or drop the candidate:
   - it isn't obvious to someone who reads the code, README, or `CLAUDE.md`;
   - it can be used without more context: it names a file, symbol, command, or error text, and says what to do;
   - you verified it in this session (otherwise it goes to Open Questions);
   - it saves at least 5 minutes next time.
2. **Read the target file again right before you write.** If the lesson is already there in other words, skip it. A real
   refinement is a new entry with `Supersedes: <date · title>`.
3. **If nothing is both new and useful, write nothing**, and say `Insights: nothing new`.
4. Otherwise insert each entry at the top of its section, and report it:
   `Insights: +2 → api/INSIGHTS.md (Recurring Errors & Fixes, Codebase Patterns)`.

Entry format (examples: `references/examples.md`):
```
### YYYY-MM-DD · short title
**What:** … **Why it matters:** … **Where:** `path` (`symbol`)
```

## Append-only
- Never use `Write` on an existing `INSIGHTS.md`, and never rewrite, reorder, or tidy it.
- Use `Edit` only to insert: `old_string` is the section heading with its comment line, and `new_string` is the same text plus
  a blank line and the new entry.
- Never change or delete an existing entry.
- A new file, once the user agreed to it, starts from `references/template.md`.
- After writing, run `git diff -U0 -- '*INSIGHTS.md' | grep '^-[^-]'`. It must print nothing. If it prints lines, restore them.

## Where a lesson goes
The file of the module that the lesson is about. A lesson that spans modules, or that is about scripts, docs, or CI, goes to
the root file.

## Gotchas
- No secrets. No line numbers, because they go stale: cite a path and a symbol.
- Don't repeat the project's `CLAUDE.md`, and never write to it. If a lesson looks like a standing rule, suggest that the user
  adds it there.
- If a file has more than about 40 entries (`grep -c '^### '`), tell the user that it's time to prune it. Pruning is a job for
  a person.
