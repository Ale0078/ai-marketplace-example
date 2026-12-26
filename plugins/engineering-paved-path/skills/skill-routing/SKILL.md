---
name: skill-routing
description: "Maps a file to the engineering-paved-path skills that apply to it, by the file's role and content. Use when planning, implementing or reviewing a change and you need to decide which engineering skills each file needs. Holds no coding rules of its own."
---

# Skill routing

This is the single map from a file to the skills of this plugin. Planner and implementer agents use the same map, so the
plan and the code follow the same rules.

## How to use it

1. Find the role of each file from its content and its place in the project, not from its name alone. The project's
   `CLAUDE.md` wins when it describes the layout.
2. Take **every** skill whose row matches the role **or** the content.
3. Check that the project uses the technology. `package.json` decides: no `drizzle-orm`, no Drizzle skill.
4. Load a skill by its full name, for example `engineering-paved-path:zod`.

## Table

| Skill | Role of the file | Content that also matches |
|---|---|---|
| `frontend-ui-architecture` | Any source file of a React or Next.js app, except generated or vendored code | — |
| `react-best-practices` | React components and hooks | `from 'react'` |
| `next-best-practices` | Files in a Next.js `app/` folder, `next.config.*`, `proxy.*`, `middleware.*` | `from 'next/`, `'use client'`, `'use server'` |
| `react-testing-library` | Component and hook tests | `@testing-library/` |
| `onion-architecture` | Any source file of a backend with routes, services, and repositories, except migrations and generated code | — |
| `fastify-best-practices` | Fastify routes, plugins, and app setup | `from 'fastify'`, `FastifyInstance` |
| `drizzle-orm-patterns` | Drizzle schema, queries, repositories, config | `from 'drizzle-orm` |
| `postgresql-table-design` | Postgres schema and new migrations | `pgTable(`, `CREATE TABLE` |
| `zod` | Shared contracts, validation schemas | `from 'zod'` |
| `unit-testing` | Unit tests that aren't component tests | `from 'vitest'` in a file without `@testing-library/` |
| `security` | New or changed endpoints, auth, uploads, secrets, untrusted input, CI workflows, container config | `process.env`, `fetch(`, `dangerouslySetInnerHTML`, `` sql` ``, `exec(` |
| `typescript-expert` | `tsconfig*.json`, `*.d.ts`, type-level code | conditional or mapped types, heavy generics |
| `mermaid-diagram` | Documents that need a diagram | ` ```mermaid ` |

## Apply it now, or leave it for review

Loading every match costs context, so split the matches in two:

- **Apply:** the skills for the file's own area. Add `security` only when the change adds or changes an endpoint, auth, an
  upload, a secret, or the handling of untrusted input. Add `typescript-expert` only for type-level work.
- **Review only:** `security` and `typescript-expert` when they match but don't meet that condition.

## No skill needed

Docs, lockfiles, generated files, translation files, and migration metadata.

## Other skills in the project

A project can have its own skills. Match them by their description and add them to the list. When a
project skill and a skill from this plugin disagree, the project skill wins.
