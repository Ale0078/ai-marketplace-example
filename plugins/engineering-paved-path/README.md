# Engineering paved path

Engineering skills for TypeScript web apps. Each one tells Claude how your team builds one part of the app: UI, API, database, tests, or security.

## Install

```text
/plugin marketplace add Ale0078/ai-marketplace-example
/plugin install engineering-paved-path@ai-marketplace-example
```

There is nothing to configure. Claude loads a skill when your task matches it, for example when you ask for a new Fastify route. You can also name one yourself:

```text
/engineering-paved-path:react-best-practices
Review src/components/Cart.tsx with engineering-paved-path:security.
```

## Skills

**Frontend**

| Skill | Use it for |
| :- | :- |
| `react-best-practices` | Components, hooks, state, and common mistakes |
| `next-best-practices` | Next.js App Router, checked against the Next.js 16 docs |
| `frontend-ui-architecture` | Where components, hooks, helpers, and data access belong |
| `react-testing-library` | Component and hook tests with Vitest |

**Backend**

| Skill | Use it for |
| :- | :- |
| `onion-architecture` | Layers, ports, and where server code belongs |
| `fastify-best-practices` | Routes, plugins, validation, errors, and deployment |
| `drizzle-orm-patterns` | Schema, queries, relations, transactions, and migrations |
| `postgresql-table-design` | Tables, data types, indexes, and constraints |

**Everywhere**

| Skill | Use it for |
| :- | :- |
| `typescript-expert` | Type-level code, compiler settings, and performance |
| `zod` | Schemas, parsing, and type inference |
| `unit-testing` | Unit tests that give the same result on every run |
| `security` | OWASP Top 10:2025. Its code examples use React, Express, and MongoDB |
| `mermaid-diagram` | Diagrams in Markdown |
| `skill-routing` | Which of these skills apply to which file. Planning agents use it |

## Your project's rules win

The skills describe roles, such as "route" or "repository", and the folder names in them are examples. `onion-architecture`, `unit-testing`, and `skill-routing` tell Claude to follow the rules in your project's `CLAUDE.md` when they differ. Put your own conventions there.

## Used by other plugins

- [`architecture-review`](../architecture-review/README.md) reviews code with `onion-architecture` and `frontend-ui-architecture`.
- [`sdd-engineering`](../sdd-engineering/README.md) plans and writes code with all of these skills.

Both install this plugin for you.

## Evals

Four cases check `unit-testing`. They need npm access and cost tokens:

```bash
claude plugin eval plugins/engineering-paved-path --scaffold --allow-tools Write Edit Bash --no-publish
```

## License

MIT. Some skills come from other projects: see [third-party notices](THIRD-PARTY-NOTICES.md). Releases are in the [changelog](CHANGELOG.md).
