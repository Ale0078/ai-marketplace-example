---
name: onion-architecture
description: "Onion Architecture for TypeScript backends: dependencies point only inward (domain ← ports ← application services ← infrastructure / HTTP). Use when adding, changing or reviewing a backend module, route, service, repository, adapter, port or use case, wiring dependency injection, or deciding where a piece of server code should live. Examples use Fastify, Drizzle and Zod. Not for frontend code (use frontend-ui-architecture)."
metadata:
  tags: architecture, onion, clean-architecture, hexagonal, ports-and-adapters, fastify, drizzle, zod
---

# Onion Architecture

**The rule:** source code dependencies point **only inward**. Inner rings define interfaces; outer rings implement
them. The database, the web framework, and third-party SDKs are *external*. They are never the center.

## First, map the rings to the project

File names below are an example layout. Before you apply a rule, find which files play each role in this project: read
its `CLAUDE.md` or architecture docs, then look at two or three existing modules. A rule follows the **role** of a
file, not its name. If the project has its own documented layering, that wins, and this skill fills the gaps.

## Rings

```mermaid
flowchart LR
  subgraph Outer["Outer: HTTP + infrastructure"]
    R["routes.ts"]
    REPO["repository.ts"]
    AD["adapters/*"]
  end
  subgraph App["Application services"]
    S["service.ts"]
  end
  subgraph Ports["Ports"]
    P["types.ts<br/>(interfaces)"]
  end
  subgraph Core["Domain (center)"]
    D["contracts, pure logic"]
  end
  R --> S --> P --> D
  REPO -. implements .-> P
  AD -. implements .-> P
  C["container.ts<br/>(composition root)"] --> R & S & REPO & AD
```

| Ring | Role (example files) | May import | Must NOT import |
|---|---|---|---|
| Domain | Contracts, pure rules and calculations (`contracts/*`, `helpers.ts`, `constants.ts`) | a schema library such as `zod`, other domain files | everything below |
| Ports | Interfaces for the outside world (`types.ts`, `ports.ts`) | domain | ORM, web framework, SDKs, DB files |
| Application | Use cases (`service.ts`) | domain, ports, shared error classes | ORM, DB files, web framework, adapters, SDKs, `process.env` |
| Infrastructure | Data access and external systems (`repository.ts`, `adapters/**`, `db/**`) | ports, domain, its own library | web framework, application services, routes |
| HTTP entry | Routes and app setup (`routes.ts`, `app.ts`) | application services, request helpers, errors, contracts | ORM, DB files, adapters, SDKs |
| Composition root | The one place that builds concrete classes (`container.ts`) | everything | — |

Full import matrix: [references/layers.md](references/layers.md).

## Hard rules

### Route: a thin HTTP adapter
- MUST: validate input with a schema, resolve the caller (user, tenant), call **one** service method, return its DTO.
- MUST NOT: import the ORM, the DB schema or client, adapters, or an SDK; contain business rules; open transactions;
  build error responses by hand when the app has a global error handler.
- Details: [references/fastify.md](references/fastify.md).

### Service: a use case
- MUST: receive its dependencies as **interfaces** through the constructor or function parameters.
- MUST NOT (new code): take the whole DI container, construct a repository itself, import the ORM, DB files, the web
  framework, adapters or SDKs, or read `process.env` and secrets directly.
- Throws the project's domain errors, never HTTP status codes or a reply object.

### Repository: infrastructure
- The only place in a module that imports the ORM and the DB schema.
- MUST implement a port that the service depends on. The port is declared next to the service, not in the repository
  file.
- MUST map rows to domain or DTO types at the boundary. Row types do not leave infrastructure.
- Opens transactions itself, or behind a unit-of-work port, never in a route. Translates driver errors (unique
  violation, foreign key) into domain errors.
- Details: [references/drizzle.md](references/drizzle.md).

### New external system (API, CLI, library)
1. A port interface.
2. An implementation in an adapter.
3. A fake that implements the same port, for tests.
4. Wiring in the composition root, with a way to override it in tests.
5. Secrets resolved in the composition root, not in the service.

### Domain
- No I/O. The current time and randomness come in as arguments. No imports from outer rings.
- Testable with plain unit tests, without mocks or a database.

### Cross-module
- Use another module only through its service or a facade.
- Never import another module's repository or routes.

### Validation
- Parse at the edge, then pass typed values inward. Services do not validate the same input again.
- Shared contracts hold no DB or HTTP specifics.
- Details: [references/zod.md](references/zod.md).

## Where does this code go?

1. Does it handle HTTP (request, reply, status, headers)? → route.
2. Does it touch the DB, filesystem, network, git, or an SDK? → repository or adapter, behind a port.
3. Does it coordinate several ports to fulfil one user action? → service.
4. Is it a rule or a calculation over data already in memory? → domain.
5. Does it choose *which* implementation to use? → composition root.

## Legacy policy

Existing code may already break these rules. Do **not** start a mass refactor. The rules apply to **new code** and to
**files the task already changes**. When you edit such a file, fix the violation you touch if the fix is small and
stays in that file; otherwise leave a note to the user. Never change behaviour while moving code across rings.

In a review, a violation that the diff did not introduce is legacy, not a finding.

## Testing per ring
- Domain: plain unit tests. Application: unit tests with fakes or in-memory implementations of the ports.
- HTTP: the app with overridden dependencies and injected requests. Infrastructure: integration tests on a real DB.
- Details: [references/testing.md](references/testing.md).

## Pre-finish checklist

Run it for every backend file you added or changed. Adjust the patterns to the project's libraries and file names.

- [ ] No ORM or DB imports in routes and services: `grep -lE "drizzle-orm|db/schema|db/client" <routes, services>` is
      empty for new code.
- [ ] No web framework imports in services, repositories, and domain files: `grep -l "from 'fastify'" <files>` is empty.
- [ ] A new service takes interfaces, not the container, and builds no repository itself.
- [ ] Every new external dependency has a port, an adapter, a fake, and wiring that tests can override.
- [ ] Repositories return DTO or domain types, not rows. Transactions stay in infrastructure.
- [ ] Domain errors are thrown, not turned into HTTP codes in the service.
- [ ] Route schemas validate input. Nothing parses the request body by hand.
- [ ] No import of another module's repository or routes.
- [ ] Domain and service tests run without a database.
- [ ] The project's typecheck passes.

## Related skills
`fastify-best-practices` · `drizzle-orm-patterns` · `zod` · `typescript-expert` · `unit-testing`.
Examples: [examples.md](examples.md) · Sources: [references.md](references.md).
