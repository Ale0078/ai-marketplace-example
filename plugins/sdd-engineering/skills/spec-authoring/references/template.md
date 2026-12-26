# Spec template (SPEC-NN)

The single source of truth for the spec file format. `scripts/lint-spec.mjs` checks it. Every section is required, in
this order; write `None` in a section that has nothing.

````markdown
# Spec: <feature name>
Spec ID: SPEC-NN
Status: draft
Supersedes: <SPEC-NN (path) | none>
Modules: <the parts of the project that change, for example api, web>
Milestone: <M<n> | none>
Related: <SPEC-NN, docs/adr/NNNN-…, specs/plans/… | none>
Approved: <YYYY-MM-DD by <who> | —>

## Problem and user
<who has the problem, what it costs them today, what changes for them; 3–8 lines>

## Goals / Non-goals
### Goals
- G1 <outcome, not a feature list>
### Non-goals
- <explicitly out of scope, and rejected UX proposals worth stating>

## Glossary
- **<term>** — <the one meaning used in this spec>

## User stories
- US1 As a <role>, I want <capability>, so that <benefit>.

## Acceptance criteria (EARS)
- AC-1 [event] (US1) WHEN <trigger>, the <system part> shall <response>.
  Verify: test · <unit | integration | e2e> — <observable result>
- AC-2 [unwanted] (US1) IF <unwanted condition>, THEN the <system part> shall <response>.
  Verify: test · integration — <observable result>

## Edge cases
- EC-1 <case> → AC-2
- EC-2 <case> → non-goal
- EC-3 <case> → OQ-1

## Non-functional requirements
- NFR-1 [performance] The <system part> shall <measurable requirement>.
  Verify: analysis — <how it is measured>

## Interfaces
- <existing or new API route / contract / table / event / CLI command / i18n namespace> — new | changed | unchanged — <what the
  feature needs from it, at contract level, no implementation>

## Inputs and provenance
| Input | Comes from | Produced by | Trust | Notes |
|-------|------------|-------------|-------|-------|
| Uploaded CSV | upload form | end user | untrusted | |
| Design: <name> | `specs/designs/<slug>/<file>` | user | trusted (as a source) | |

## Untrusted inputs
- <input> — <threat> — <required handling, or "see AC-n">

## Traceability
| Source | Acceptance criteria | Edge cases | Verify methods |
|--------|---------------------|------------|----------------|
| US1 | AC-1, AC-2 | EC-1 | test |
| NFR-1 | NFR-1 | — | analysis |

## Decisions
- D1 <question or UX proposal> → <answer | accepted | rejected> — <who, date>

## Open questions
- OQ-1 <question> — status: open | assumed: <default applied>
````

## Field rules

- **Spec ID** is global across every specs folder of the project. File name: `SPEC-NN-<kebab-slug>.md`; the ID in the file equals the one in the name.
- **Status**: `draft` → `approved` → `implemented`. An approved or implemented spec is not edited; a change is a new spec
  with `Supersedes`. `Approved:` is filled when the status becomes `approved`.
- **Stable IDs.** `US#`, `AC-n`, `EC-n`, `NFR-n`, `D#`, `OQ-n` are never renumbered once the spec has been shown to the
  user. A removed criterion stays as `- AC-3 [withdrawn] — <reason>`. Plans and verification reports cite them as
  `SPEC-NN/AC-n`.
- **System part** names who acts, with "the": `the web app`, `the API`, `the worker`. Use the same few names in every spec of the
  project. For end-to-end behaviour, name the product. `the system` is too vague, and the linter rejects it.
- **Glossary** is required when a term has more than one meaning in the project (e.g. "account": a login or a
  billing account).
- **Interfaces** names contracts, not files. "`POST /orders/:id/refunds` — changed — accepts an optional `reason`" is
  fine; "add a method to `RefundService`" is not.
- **Decisions** keeps the answers to discovery questions and the fate of each UX proposal, so the reason for a
  requirement survives the conversation.

## Verify line

`Verify: <method> · <level> — <observable result>`, under every AC and NFR.

| Method | Use when | Level |
|--------|----------|-------|
| `test` | an automated test can observe the result | `unit`, `integration`, `e2e` |
| `demonstration` | a person runs the feature and sees the result; no automated test is practical | `manual` |
| `inspection` | the result is visible in code, config, or a document (e.g. "every string is in i18n") | `review` |
| `analysis` | the result is measured or calculated (latency, cost, token budget) | `measurement` |

The observable result says what the check sees ("the order row shows `—`", "the response is 422 with code
`INVALID_REASON`"), not how the code works. `unit` is a test without I/O, `integration` crosses a real
boundary such as HTTP or a database, and `e2e` is a full user journey. Match them to the test kinds the project has.
