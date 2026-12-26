# Research tools

A read-only agent, `researcher`, that finds answers in your codebase or on the web and shows the evidence for each one.

## Install

```text
/plugin marketplace add Ale0078/ai-marketplace-example
/plugin install research-tools@ai-marketplace-example
```

## Use it

Ask a concrete question and say where to look:

```text
Use the researcher agent: where do we validate webhook signatures, and since which commit? Repo only.

Use the researcher agent: does Fastify 5 still support callback-style plugins? Official docs only.

Use the researcher agent: does our use of TanStack Query match the current docs? Repo and web.
```

Its full name is `research-tools:researcher`. You can start several at once for independent questions.

## What you get

| Question about | Report |
| :- | :- |
| Your repository | Conclusions with `file:line` or a commit for each one |
| Outside sources | Conclusions with links, source type, and the version they apply to |
| Both | Both reports with one short answer on top |

Every conclusion has a confidence level: high, medium, or low. A separate section lists what the agent **couldn't find**.

If your question is too vague, the agent returns 2–5 questions instead of guessing. Reply "go with defaults" to accept its assumptions.

## Limits

- It has no tools for editing files. It can run shell commands, and its instructions allow only reading ones.
- It uses web search and web pages, so parts of your question can reach outside services. Say "repo only" to prevent that.
- It doesn't write code or plans. For those, see [`sdd-engineering`](../sdd-engineering/README.md), which uses this agent to fill gaps in a spec.

## License

[MIT](LICENSE). Releases are in the [changelog](CHANGELOG.md).
