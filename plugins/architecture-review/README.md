# Architecture review

A read-only agent, `architecture-reviewer`, that checks changed code for broken layers and module boundaries. It reports only what it can prove with a quoted line.

## Install

```text
/plugin marketplace add Ale0078/ai-marketplace-example
/plugin install architecture-review@ai-marketplace-example
```

This also installs [`engineering-paved-path`](../engineering-paved-path/README.md). The agent takes its rules from two skills there: `onion-architecture` for the backend and `frontend-ui-architecture` for the frontend.

## Use it

Give it the changed files and the diff. It can't run Git itself:

```text
Run git status and git diff, then have the architecture-reviewer agent review the changes.
```

Its full name is `architecture-review:architecture-reviewer`.

## What it checks

- Dependencies between layers: for example, a route that queries the database
- Dependency injection: for example, a service that creates its own repository
- Business logic in routes or UI components
- Imports that reach into another module, feature, or package
- Contracts that exist in several copies, when only one of them changed
- The architecture rules in your own `CLAUDE.md` and docs, which win over the skills

It doesn't look for bugs, security problems, style, or missing tests. Use `/code-review` and `/security-review` for the first two.

## What you get

The result is `CLEAN` or `ISSUES`, with the file, the line, the rule, and a suggested fix for each finding.

| Severity | Meaning |
| :- | :- |
| Critical | New code breaks a hard rule, such as a service that uses the database directly |
| Major | A clear violation that will spread |
| Minor | A preferred practice not followed |
| Info | An observation |

Problems that were there before the change are listed separately as legacy. The report is advice and never blocks a merge.

## Evals

Two cases: one change with two violations, and one clean change. They cost tokens. From a clone of this repository:

```bash
node scripts/eval.mjs architecture-review
```

`claude plugin eval` doesn't work here, because it doesn't load the plugins that this one depends on.

## License

[MIT](LICENSE). Releases are in the [changelog](CHANGELOG.md).
