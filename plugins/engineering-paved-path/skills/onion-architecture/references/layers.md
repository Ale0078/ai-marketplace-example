# Layers and the import matrix

Palermo's tenets (part 4): the app is built around an independent object model; inner layers define interfaces,
outer layers implement them; coupling is toward the center; the core compiles and runs without infrastructure.

## Example mapping

Use this to recognise roles. Your project's names can differ.

| Ring (inner → outer) | Example path | Role |
|---|---|---|
| 1. Domain model | `contracts/*` | Schemas and inferred types: entities and value objects |
| 1. Domain model | `modules/orders/status.ts`, `modules/*/helpers.ts`, `modules/*/constants.ts` | Pure rules and calculations |
| 2. Ports | `modules/orders/types.ts` | Interfaces that a module needs: `OrdersStore`, `PaymentGateway` |
| 2. Ports | `ports/*` | Interfaces that several modules share: `Mailer`, `SecretsProvider` |
| 3. Application | `modules/*/service.ts` | Use cases: orchestrate ports, enforce the workflow, throw domain errors |
| 4. Infrastructure | `modules/*/repository.ts` | Data access |
| 4. Infrastructure | `adapters/**` | API clients, CLI wrappers, file storage |
| 4. Infrastructure | `db/**` | Schema, client, migrations, seeds |
| 4. HTTP entry | `modules/*/routes.ts`, `app.ts`, `server.ts` | Web framework |
| Cross-cutting | `errors.ts`, `config.ts` | Error classes (importable from every ring except domain), config (composition root only) |
| Composition root | `container.ts` | Builds concrete classes and exposes them as interfaces |

## Import matrix (✅ allowed, ❌ forbidden)

| from ↓ / to → | domain | ports | application | infrastructure | HTTP | container |
|---|---|---|---|---|---|---|
| domain | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| ports | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| application | ✅ | ✅ | ✅ (own module) | ❌ | ❌ | ❌ (new code) |
| infrastructure | ✅ | ✅ | ❌ | ✅ (own library) | ❌ | ❌ |
| HTTP | ✅ | ✅ (types) | ✅ | ❌ | ✅ | ✅ (to resolve services) |
| container | ✅ | ✅ | ✅ | ✅ | ❌ | — |

Type-only imports (`import type`) obey the same rules: a row type in a service is still a leak.

A small interface that sits next to its only adapter is acceptable, as long as the service imports the interface and not
the implementation.

## Common violations

| Where | Violation |
|---|---|
| A route | Imports the ORM and queries the DB |
| A service | Takes the whole container and constructs its own repository |
| A service or orchestrator | Imports the DB schema or row types |
| A helper file | Runs a query outside a repository |

Fix only what the current task touches (see "Legacy policy" in `SKILL.md`).
