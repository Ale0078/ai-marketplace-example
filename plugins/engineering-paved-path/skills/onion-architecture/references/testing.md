# Testing per ring

The onion pays off in tests: the core runs without infrastructure (Palermo, Cockburn).

| Ring | Test style | Tools |
|---|---|---|
| Domain | Pure input → output | The unit test runner only |
| Application service | Construct it with fake ports | Fakes that implement the port, or a small in-memory implementation |
| HTTP | Build the app with overridden dependencies, then inject requests | In Fastify, `app.inject()` |
| Infrastructure (repository) | Real database | A throwaway database, for example with testcontainers |

## Rules
- If a service test needs a database, the service depends on something concrete. Fix the dependency, not the test.
- A new port comes with a new fake in the same change.
- Keep unit and integration tests apart by the project's convention (a file suffix such as `*.it.test.ts`, or a folder),
  so that the unit suite runs without Docker.
- Read the project's testing guide, if it has one, before you write tests.

The `unit-testing` skill has the rules for a single unit test file.
